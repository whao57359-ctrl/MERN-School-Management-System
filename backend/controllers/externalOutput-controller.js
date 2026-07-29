const {
    EXTERNAL_OUTPUT_DISABLED_CODE,
    getExternalOutputPolicy,
} = require('../security/externalOutputPolicy.js');
const {
    createMongooseRepository,
    rejectExternalOutputWithRepository,
} = require('../services/aiExternalOutputTechnicalPreparationService.js');

const createController = ({ repository } = {}) => {
    const getRepository = () => repository || createMongooseRepository();
    return {
        rejectTeacherExternalOutput: async (req, res) => {
            try {
                await rejectExternalOutputWithRepository(getRepository(), {
                    context: req.workspaceContext,
                    payload: req.body,
                });
                return res.status(500).json({ code: 'EXTERNAL_OUTPUT_POLICY_BYPASSED' });
            } catch (_error) {
                return res.status(403).json({
                    code: EXTERNAL_OUTPUT_DISABLED_CODE,
                    policy: getExternalOutputPolicy(),
                    message: '当前技术准备安全基线禁止复制、导出、发送或调用外部 AI。',
                });
            }
        },
    };
};

const controllers = createController();

module.exports = {
    ...controllers,
    createExternalOutputController: createController,
};
