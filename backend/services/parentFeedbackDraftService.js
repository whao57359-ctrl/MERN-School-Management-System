const https = require('https');

const MAX_INPUT_LENGTH = 220;
const MAX_OUTPUT_LENGTH = 700;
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
        .replace(/(同时[，、\s]*){2,}/g, '同时，')
        .replace(/(并且[，、\s]*){2,}/g, '并且，')
        .replace(/(另外[，、\s]*){2,}/g, '另外，')
        .replace(/([。！？])\1+/g, '$1')
        .replace(/\n{3,}/g, '\n\n')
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

    return sanitizeDraftText([
        `今天这节课，${studentName}主要练习了${trainingItems}。`,
        observation || completion
            ? `课堂上能看到孩子${observation || completion}，整体状态比较稳定。`
            : '课堂状态整体稳定，能跟着老师完成主要练习。',
        nextGoal
            ? `后面可以先把小目标放在${nextGoal}上，不用一次追求太多。`
            : '后面可以继续按老师安排练习，先把当前重点动作练熟。',
        parentSupport
            ? `家里可以简单配合：${parentSupport}。`
            : '',
    ].filter(Boolean).join('\n'));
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
            '你是少儿拉丁舞老师的家长沟通文案助手。',
            '只生成一段适合老师复制到微信发给家长的中文文案。',
            '语气自然、简洁、像老师本人说话。',
            '不要编号，不要写成报告，不要出现五维观察、任何xx分、系统、AI、模型、数据不足。',
            '不要夸大，不要承诺下节课一定做什么，不要重复。',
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
        temperature: 0.7,
        max_tokens: 420,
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
