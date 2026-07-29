const {
    AiDraftTraceError,
    TASK_TYPES,
    createAiDraftTraceWithRepository,
    createMongooseRepository,
    confirmAiDraftTraceWithRepository,
    updateAiDraftTraceWithRepository,
} = require("../services/aiDraftTraceService.js");

const sendFailure = (res, error) => {
    if (error instanceof AiDraftTraceError || error?.statusCode) {
        return res.status(error.statusCode || 403).send({ code: error.code || "AI_DRAFT_TRACE_REJECTED", message: error.message });
    }
    return res.status(500).send({ code: "AI_DRAFT_TRACE_UNAVAILABLE", message: "内部草稿追溯服务暂不可用。" });
};

const createController = ({ repository } = {}) => {
    const getRepository = () => repository || createMongooseRepository();
    return {
    createClassGroupDraft: async (req, res) => {
        try {
            const data = await createAiDraftTraceWithRepository(getRepository(), {
                context: req.workspaceContext,
                taskType: TASK_TYPES.CLASS_GROUP_MESSAGE,
                payload: req.body,
            });
            return res.send({ data });
        } catch (error) { return sendFailure(res, error); }
    },
    createIndividualParentDraft: async (req, res) => {
        try {
            const data = await createAiDraftTraceWithRepository(getRepository(), {
                context: req.workspaceContext,
                taskType: TASK_TYPES.INDIVIDUAL_PARENT_FEEDBACK,
                payload: req.body,
            });
            return res.send({ data });
        } catch (error) { return sendFailure(res, error); }
    },
    updateDraft: async (req, res) => {
        try {
            const data = await updateAiDraftTraceWithRepository(getRepository(), {
                context: req.workspaceContext,
                traceId: req.params.traceId,
                teacherEditedDraft: req.body?.teacherEditedDraft,
            });
            return res.send({ data });
        } catch (error) { return sendFailure(res, error); }
    },
    confirmDraft: async (req, res) => {
        try {
            const data = await confirmAiDraftTraceWithRepository(getRepository(), {
                context: req.workspaceContext,
                traceId: req.params.traceId,
            });
            return res.send({ data });
        } catch (error) { return sendFailure(res, error); }
    },
    };
};

const controllers = createController();
module.exports = { ...controllers, createAiDraftTraceController: createController };
