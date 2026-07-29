const {
    MinorDataComplianceError,
    confirmDeclarationWithRepository,
    createMongooseRepository,
    getDeclarationOverviewWithRepository,
    handleProcessingRequestWithRepository,
    recordProcessingRequestWithRepository,
    revokeDeclarationWithRepository,
} = require("../services/minorDataComplianceService.js");

const sendFailure = (res, error) => {
    if (error instanceof MinorDataComplianceError) {
        return res.status(error.statusCode).json({ code: error.code, message: error.message });
    }
    return res.status(500).json({
        code: "MINOR_DATA_COMPLIANCE_UNAVAILABLE",
        message: "学生数据声明服务暂不可用。",
    });
};

const createController = ({ repository } = {}) => {
    const getRepository = () => repository || createMongooseRepository();
    return {
        getOverview: async (req, res) => {
            try {
                return res.status(200).json({ data: await getDeclarationOverviewWithRepository(getRepository(), { context: req.workspaceContext }) });
            } catch (error) { return sendFailure(res, error); }
        },
        confirmDeclaration: async (req, res) => {
            try {
                return res.status(201).json({ data: await confirmDeclarationWithRepository(getRepository(), { context: req.workspaceContext, payload: req.body || {} }) });
            } catch (error) { return sendFailure(res, error); }
        },
        changeDeclaration: async (req, res) => {
            try {
                const action = String(req.body?.action || "").trim();
                if (action === "CONFIRM") {
                    const { action: _action, ...payload } = req.body || {};
                    return res.status(201).json({ data: await confirmDeclarationWithRepository(getRepository(), { context: req.workspaceContext, payload }) });
                }
                if (action === "REVOKE") {
                    const keys = Object.keys(req.body || {});
                    if (keys.some((key) => !["action", "declarationId"].includes(key))) {
                        throw new MinorDataComplianceError("MINOR_DATA_PAYLOAD_FIELD_FORBIDDEN", "撤回声明不得提交额外字段。", 400);
                    }
                    return res.status(200).json({ data: await revokeDeclarationWithRepository(getRepository(), {
                        context: req.workspaceContext,
                        declarationId: req.body?.declarationId,
                    }) });
                }
                throw new MinorDataComplianceError("MINOR_DATA_DECLARATION_ACTION_INVALID", "声明操作无效。", 400);
            } catch (error) { return sendFailure(res, error); }
        },
        revokeDeclaration: async (req, res) => {
            try {
                return res.status(200).json({ data: await revokeDeclarationWithRepository(getRepository(), { context: req.workspaceContext, declarationId: req.params.declarationId }) });
            } catch (error) { return sendFailure(res, error); }
        },
        recordProcessingRequest: async (req, res) => {
            try {
                return res.status(201).json({ data: await recordProcessingRequestWithRepository(getRepository(), { context: req.workspaceContext, payload: req.body || {} }) });
            } catch (error) { return sendFailure(res, error); }
        },
        handleProcessingRequest: async (req, res) => {
            try {
                return res.status(200).json({ data: await handleProcessingRequestWithRepository(getRepository(), { context: req.workspaceContext, requestId: req.params.requestId, payload: req.body || {} }) });
            } catch (error) { return sendFailure(res, error); }
        },
    };
};

const controller = createController();
module.exports = { ...controller, createMinorDataComplianceController: createController, sendMinorDataComplianceFailure: sendFailure };
