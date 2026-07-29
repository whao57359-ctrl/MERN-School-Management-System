const {
    AI_PROVIDER_DISABLED_CODE,
} = require('../security/externalOutputPolicy.js');
const { buildLegacyCompatibilityRejection } = require('../services/aiDraftTraceService.js');
const {
    buildTechnicalPreparationTrace,
    createMongooseRepository,
    rejectExternalOutputWithRepository,
} = require('../services/aiExternalOutputTechnicalPreparationService.js');

const createController = ({ repository } = {}) => {
    const getRepository = () => repository || createMongooseRepository();
    return {
        generateTeacherParentFeedbackDraft: async (req, res) => {
            try {
                await rejectExternalOutputWithRepository(getRepository(), {
                    context: req.workspaceContext,
                    payload: req.body,
                    legacy: true,
                });
                return res.status(500).send({ code: 'AI_PROVIDER_POLICY_BYPASSED' });
            } catch (err) {
                return res.status(503).send({
                    ...buildLegacyCompatibilityRejection(),
                    compatibilityTrace: {
                        ...buildLegacyCompatibilityRejection().compatibilityTrace,
                        safeAdapter: buildTechnicalPreparationTrace(err),
                    },
                    draftText: '',
                    code: AI_PROVIDER_DISABLED_CODE,
                    message: '当前技术准备安全基线未启用真实 AI；旧接口只保留安全适配拒绝。',
                });
            }
        },
    };
};

const controllers = createController();

module.exports = {
    ...controllers,
    createParentFeedbackDraftController: createController,
};
