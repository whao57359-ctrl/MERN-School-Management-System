const https = require('https');

const MAX_INPUT_LENGTH = 220;
const MIN_DRAFT_LENGTH = 80;
const MAX_DRAFT_LENGTH = 140;
const REQUEST_TIMEOUT_MS = Number(process.env.AI_PARENT_FEEDBACK_TIMEOUT_MS || 12000);
const EXTERNAL_OUTPUT_POLICY = Object.freeze({
    EXTERNAL_AUTO_SEND: false,
    TEACHER_CONFIRMATION_REQUIRED: true,
    FEATURE_FLAG_DEFAULT: false,
    PROVIDER_FAILURE_FAIL_CLOSED: true,
});

const getExternalOutputPolicy = (env = process.env) => ({
    ...EXTERNAL_OUTPUT_POLICY,
    PARENT_FEEDBACK_AI_ENABLED: env.PARENT_FEEDBACK_AI_ENABLED === 'true',
});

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

const clampDraftLength = (value) => {
    if (!value) return '';
    const sentences = value.match(/[^。！？!?.!?]+[。！？!?]*/g) || [];
    if (sentences.length === 0) {
        return value.slice(0, MAX_DRAFT_LENGTH);
    }

    const picked = [];
    let totalLength = 0;
    for (const sentence of sentences) {
        const trimmedSentence = sentence.trim();
        if (!trimmedSentence) continue;
        const nextLength = totalLength + trimmedSentence.length;
        if (nextLength > MAX_DRAFT_LENGTH && picked.length > 0) {
            break;
        }
        picked.push(trimmedSentence);
        totalLength = nextLength;
    }

    const result = picked.join('');
    return result || value.slice(0, MAX_DRAFT_LENGTH);
};

const sanitizeDraftText = (value) => {
    if (typeof value !== 'string') return '';
    const normalized = value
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
    const finalText = clampDraftLength(normalized);
    if (finalText.length < MIN_DRAFT_LENGTH) {
        return finalText;
    }
    return finalText.slice(0, MAX_DRAFT_LENGTH);
};

const hasUnsafeOutput = (text) => (
    !text
    || /五维观察|数据不足|系统|模型|AI|ai/.test(text)
    || /(?:体能|软开|乐感|表现|专注|协调|动作|表现力|软开度|专注度)\d+分/.test(text)
);

const buildFallbackDraft = (input = {}) => {
    const studentName = cleanText(input.studentName, '孩子') || '孩子';
    const trainingItems = normalizeList(input.trainingContent);
    const trainingSummary = trainingItems.length
        ? `今天课堂里把重点动作做得比上次更稳，${studentName}也更愿意跟着老师的节奏去做。`
        : '今天课堂里重点练习比较集中，状态更配合。';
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
        : trainingSummary;
    const homeNote = parentSupport
        ? `家里轻轻配合一下：${parentSupport}。`
        : nextGoal
            ? `后面先把${nextGoal}练稳一点。`
            : '';

    return sanitizeDraftText([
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
    generationAngle: cleanText(input.generationAngle),
});

const buildMessages = (payload) => ([
    {
        role: 'system',
        content: [
            '你就是少儿拉丁舞老师本人，正在课后顺手给家长发一条微信短消息。',
            '你不是客服，不是系统，不是报告生成器。',
            '只输出一段可直接复制到微信的中文短消息，控制在2到4句话，约80到140个中文字符。',
            '请尽量保持句子在自然口吻下完整，重复点击生成文案时应避免重复相同句式。',
            '不要标题、编号、分段标题，也不要写成报告。',
            '不要写“家长您好”“您好”“谢谢您”“辛苦了”等客服式开头或结尾。',
            '不要复述完整上课时间，不要写“今天周六下午几点到几点”。',
            '不要把所有字段都塞进去，只选2-3个最自然的点。',
            '不要把 trainingContent/selected items 逐项罗列为“今天练了A、B、C”这类清单。',
            '把点选内容转成一句观察/变化/建议语言，而不是逐项复述。',
            '先说一个具体课堂内容或状态，再给一个很轻的小目标或家里配合建议。',
            '不要使用“整体完成得不错”“这个变化特别好”这类模板评价。',
            '不要出现五维观察、任何xx分、系统、AI、模型、数据不足。',
            '不要编造输入里没有的事实，不要夸大，不要承诺下节课一定做到什么。',
            '不要输出解释，只输出文案正文。',
        ].join('\n'),
    },
    {
        role: 'user',
        content: JSON.stringify({
            ...payload,
            generationGuidance: payload.generationAngle || '按自然老师口吻生成一条不重复的家长文案。',
        }, null, 2),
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
    const policy = getExternalOutputPolicy();
    const apiKey = process.env.DEEPSEEK_API_KEY || process.env.AI_API_KEY;
    const provider = process.env.AI_PROVIDER || 'deepseek';
    const model = process.env.AI_MODEL || 'deepseek-v4-flash';
    const baseUrl = process.env.AI_BASE_URL || 'https://api.deepseek.com/v1/chat/completions';

    if (!policy.PARENT_FEEDBACK_AI_ENABLED) {
        return {
            draftText: fallback,
            source: 'fallback',
            teacherConfirmationRequired: true,
            warnings: ['External AI draft feature is disabled; local fallback draft returned.'],
        };
    }

    if (!apiKey) {
        return {
            draftText: fallback,
            source: 'fallback',
            teacherConfirmationRequired: true,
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
                teacherConfirmationRequired: true,
                warnings: ['AI output was empty or failed safety checks; fallback draft returned.'],
            };
        }
        return { draftText, source: 'ai', teacherConfirmationRequired: true, warnings };
    } catch (err) {
        return {
            draftText: fallback,
            source: 'fallback',
            teacherConfirmationRequired: true,
            warnings: ['AI provider request failed; fallback draft returned.'],
        };
    }
};

module.exports = {
    EXTERNAL_OUTPUT_POLICY,
    generateParentFeedbackDraft,
    buildFallbackDraft,
    getExternalOutputPolicy,
};
