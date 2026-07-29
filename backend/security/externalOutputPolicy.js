const EXTERNAL_OUTPUT_POLICY = 'EXTERNAL_OUTPUT_DISABLED';
const EXTERNAL_OUTPUT_DISABLED_CODE = 'EXTERNAL_OUTPUT_DISABLED';
const AI_PROVIDER_DISABLED_CODE = 'AI_PROVIDER_DISABLED';

const getExternalOutputPolicy = () => EXTERNAL_OUTPUT_POLICY;

const assertExternalOutputDisabled = () => {
    const error = new Error('当前安全基线禁止复制或导出；草稿仍可在页面内预览。');
    error.code = EXTERNAL_OUTPUT_DISABLED_CODE;
    error.statusCode = 403;
    throw error;
};

const assertAiProviderDisabled = () => {
    const error = new Error('当前安全基线未启用真实 AI；已保留本地规则草稿入口。');
    error.code = AI_PROVIDER_DISABLED_CODE;
    error.statusCode = 503;
    throw error;
};

module.exports = {
    AI_PROVIDER_DISABLED_CODE,
    EXTERNAL_OUTPUT_DISABLED_CODE,
    EXTERNAL_OUTPUT_POLICY,
    assertAiProviderDisabled,
    assertExternalOutputDisabled,
    getExternalOutputPolicy,
};
