const {
    FirstUseOnboardingError,
    createFirstUseClassWithRepository,
    createFirstUseInvitationWithRepository,
    createMongooseRepository,
    enterExternalOutputGateWithRepository,
    getFirstUseStateWithRepository,
    listFirstUseInvitationsWithRepository,
    linkConfirmedTraceWithRepository,
    linkFirstClassroomFactWithRepository,
    reissueFirstUseInvitationWithRepository,
    revokeFirstUseInvitationWithRepository,
} = require("../services/firstUseOnboardingService.js");

const sendFailure = (res, error) => {
    if (error instanceof FirstUseOnboardingError || error?.statusCode) {
        return res.status(error.statusCode || 403).json({
            code: error.code || "FIRST_USE_REJECTED",
            message: error.message,
        });
    }
    return res.status(500).json({
        code: "FIRST_USE_UNAVAILABLE",
        message: "首次使用服务暂不可用。",
    });
};

const createController = ({ repository } = {}) => {
    const getRepository = () => repository || createMongooseRepository();
    return {
        getState: async (req, res) => {
            try {
                return res.status(200).json({ data: await getFirstUseStateWithRepository(getRepository(), { context: req.workspaceContext }) });
            } catch (error) { return sendFailure(res, error); }
        },
        createInvitation: async (req, res) => {
            try {
                return res.status(201).json({ data: await createFirstUseInvitationWithRepository(getRepository(), {
                    context: req.workspaceContext,
                    payload: req.body || {},
                }) });
            } catch (error) { return sendFailure(res, error); }
        },
        listInvitations: async (req, res) => {
            try {
                return res.status(200).json({ data: await listFirstUseInvitationsWithRepository(getRepository(), {
                    context: req.workspaceContext,
                }) });
            } catch (error) { return sendFailure(res, error); }
        },
        revokeInvitation: async (req, res) => {
            try {
                return res.status(200).json({ data: await revokeFirstUseInvitationWithRepository(getRepository(), {
                    context: req.workspaceContext,
                    inviteReference: req.params?.inviteReference,
                }) });
            } catch (error) { return sendFailure(res, error); }
        },
        reissueInvitation: async (req, res) => {
            try {
                return res.status(201).json({ data: await reissueFirstUseInvitationWithRepository(getRepository(), {
                    context: req.workspaceContext,
                    inviteReference: req.params?.inviteReference,
                }) });
            } catch (error) { return sendFailure(res, error); }
        },
        createClass: async (req, res) => {
            try {
                return res.status(201).json({ data: await createFirstUseClassWithRepository(getRepository(), {
                    context: req.workspaceContext,
                    payload: req.body || {},
                }) });
            } catch (error) { return sendFailure(res, error); }
        },
        linkClassroomFact: async (req, res) => {
            try {
                return res.status(200).json({ data: await linkFirstClassroomFactWithRepository(getRepository(), {
                    context: req.workspaceContext,
                    classLessonRecordId: req.body?.classLessonRecordId,
                }) });
            } catch (error) { return sendFailure(res, error); }
        },
        linkConfirmedTrace: async (req, res) => {
            try {
                return res.status(200).json({ data: await linkConfirmedTraceWithRepository(getRepository(), {
                    context: req.workspaceContext,
                    traceId: req.params?.traceId,
                }) });
            } catch (error) { return sendFailure(res, error); }
        },
        enterExternalOutputGate: async (req, res) => {
            try {
                return res.status(200).json({ data: await enterExternalOutputGateWithRepository(getRepository(), {
                    context: req.workspaceContext,
                    traceId: req.params?.traceId,
                }) });
            } catch (error) { return sendFailure(res, error); }
        },
    };
};

const controller = createController();
module.exports = { ...controller, createFirstUseOnboardingController: createController, sendFirstUseOnboardingFailure: sendFailure };
