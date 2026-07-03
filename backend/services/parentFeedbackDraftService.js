const https = require('https');

const MAX_INPUT_LENGTH = 220;
const MAX_OUTPUT_LENGTH = 260;
const REQUEST_TIMEOUT_MS = Number(process.env.AI_PARENT_FEEDBACK_TIMEOUT_MS || 12000);

const cleanText = (value, fallback = '') => {
    if (typeof value !== 'string') return fallback;
    return value.trim().slice(0, MAX_INPUT_LENGTH);
};

const normalizeList = (value) => {
    if (Array.isArray(value)) {
        return value.map((item) => cleanText(String(item || ''))).filter(Boolean).slice(0, 12);
    }
    const text = cleanText(value);
    return text ? [text] : [];
};

const sanitizeDraftText = (value) => {
    if (typeof value !== 'string') return '';
    return value
        .replace(/五维观察/g, '')
        .replace(/(?:体能|软开|乐感|表现|专注|协调|动作|表现力|软开度|专注度)\d+分/g, '')
        .replace(/\b(?:AI|ai|模型|系统|数据不足)\b/g, '')
        .replace(/(?:家长您好|您好|谢谢您|辛苦了)/g, '')
        .replace(/(?:整体完成得不错|这个变化特别好)/g, '')
        .replace(/今天周[一二三四五六日天](?:上午|下午|晚上)?/g, '今天')
        .replace(/(同时[，、\s]*){2,}/g, '同时，')
        .replace(/(并且[，、\s]*){2,}/g, '并且，')
        .replace(/(另外[，、\s]*){2,}/g, '另外，')
        .replace(/\n+/g, ' ')
        .replace(/\s{2,}/g, ' ')
        .replace(/([。！？])\1+/g, '$1')
        .trim()
        .slice(0, MAX_OUTPUT_LENGTH);
};

const hasUnsafeOutput = (text) => (
    !text
    || /五维观察|数据不足|系统|模型|AI|ai/.test(text)
    || /(?:体能|软开|乐感|表现|专注|协调|动作|表现力|软开度|专注度)\d+分/.test(text)
);

const buildFallbackDraft = (input = {}) => {
    const studentName = cleanText(input.studentName, '孩子') || '孩子';
    const trainingItems = normalizeList(input.trainingContent).join('、') || '本节练习内容';
    const completion = cleanText(input.completion);
    const observation = cleanText(input.observedChange);
    const nextGoal = cleanText(input.nextGoal);
    const parentSupport = cleanText(input.parentSupport);

    if (input.attendanceStatus === 'leave') {
        return '本次孩子请假未参与课堂训练，回课后老师会继续结合课堂状态安排练习。';
    }
    if (input.attendanceStatus === 'absent') {
        return '本次孩子未到课，建议下次正常上课后再结合课堂表现记录成长反馈。';
    }

    const classroomNote = observation || completion
        ? `课堂上能看到${studentName}${observation || completion}。`
        : `${studentName}今天能跟着完成主要练习。`;
    const homeNote = parentSupport
        ? `家里轻轻配合一下：${parentSupport}。`
        : nextGoal
            ? `后面先把${nextGoal}练稳一点。`
            : '';

    return sanitizeDraftText([
        `今天主要练了${trainingItems}。`,
        classroomNote,
        homeNote,
    ].filter(Boolean).join(''));
};

const buildPromptPayload = (input = {}) => ({
    studentName: cleanText(input.studentName, '孩子') || '孩子',
    className: cleanText(input.className),
    courseTime: cleanText(input.courseTime),
    attendanceStatus: cleanText(input.attendanceStatus || 'present'),
    trainingContent: normalizeList(input.trainingContent),
    observedChange: normalizeList(input.observedChange),
    completion: cleanText(input.completion),
    expressionBehavior: normalizeList(input.expressionBehavior),
    nextGoal: cleanText(input.nextGoal),
    parentSupport: cleanText(input.parentSupport),
});

const buildMessages = (payload) => ([
    {
        role: 'system',
        content: [
            '你就是少儿拉丁舞老师本人，正在课后顺手给家长发一条微信短消息。',
            '你不是客服，不是系统，不是报告生成器。',
            '只输出一段可直接复制到微信的中文短消息，控制在80-160个中文字符。',
            '不要标题、编号、分段标题，也不要写成报告。',
            '不要写“家长您好”“您好”“谢谢您”“辛苦了”等客服式开头或结尾。',
            '不要复述完整上课时间，不要写“今天周六下午几点到几点”。',
            '不要把所有字段都塞进去，只选2-3个最自然的点。',
            '先说一个具体课堂内容或状态，再给一个很轻的小目标或家里配合建议。',
            '不要使用“整体完成得不错”“这个变化特别好”这类模板评价。',
            '不要出现五维观察、任何xx分、系统、AI、模型、数据不足。',
            '不要编造输入里没有的事实，不要夸大，不要承诺下节课一定做到什么。',
            '不要输出解释，只输出文案正文。',
        ].join('\n'),
    },
    {
        role: 'user',
        content: JSON.stringify(payload, null, 2),
    },
]);

const requestOpenAICompatibleChat = ({ apiKey, baseUrl, model, messages }) => new Promise((resolve, reject) => {
    const endpoint = new URL(baseUrl);
    const body = JSON.stringify({
        model,
        messages,
        temperature: 0.45,
        max_tokens: 240,
    });

    const req = https.request({
        method: 'POST',
        hostname: endpoint.hostname,
        path: `${endpoint.pathname}${endpoint.search}`,
        protocol: endpoint.protocol,
        port: endpoint.port || undefined,
        headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(body),
        },
        timeout: REQUEST_TIMEOUT_MS,
    }, (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
            if (res.statusCode < 200 || res.statusCode >= 300) {
                reject(new Error(`AI provider status ${res.statusCode}`));
                return;
            }
            try {
                const parsed = JSON.parse(raw);
                resolve(parsed?.choices?.[0]?.message?.content || '');
            } catch (err) {
                reject(err);
            }
        });
    });

    req.on('timeout', () => {
        req.destroy(new Error('AI provider timeout'));
    });
    req.on('error', reject);
    req.write(body);
    req.end();
});

const generateParentFeedbackDraft = async (input = {}) => {
    const warnings = [];
    const fallback = buildFallbackDraft(input);
    const apiKey = process.env.DEEPSEEK_API_KEY || process.env.AI_API_KEY;
    const provider = process.env.AI_PROVIDER || 'deepseek';
    const model = process.env.AI_MODEL || 'deepseek-v4-flash';
    const baseUrl = process.env.AI_BASE_URL || 'https://api.deepseek.com/v1/chat/completions';

    if (!apiKey) {
        return {
            draftText: fallback,
            source: 'fallback',
            warnings: ['AI key is not configured; fallback draft returned.'],
        };
    }

    try {
        const payload = buildPromptPayload(input);
        const rawText = await requestOpenAICompatibleChat({
            apiKey,
            baseUrl,
            model,
            messages: buildMessages(payload),
            provider,
        });
        const draftText = sanitizeDraftText(rawText);
        if (hasUnsafeOutput(draftText)) {
            return {
                draftText: fallback,
                source: 'fallback',
                warnings: ['AI output was empty or failed safety checks; fallback draft returned.'],
            };
        }
        return { draftText, source: 'ai', warnings };
    } catch (err) {
        return {
            draftText: fallback,
            source: 'fallback',
            warnings: ['AI provider request failed; fallback draft returned.'],
        };
    }
};

module.exports = {
    generateParentFeedbackDraft,
    buildFallbackDraft,
};
