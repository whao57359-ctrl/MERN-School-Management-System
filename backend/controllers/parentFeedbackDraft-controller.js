const { generateParentFeedbackDraft } = require('../services/parentFeedbackDraftService.js');

const pickAllowedInput = (body = {}) => ({
    studentName: body.studentName,
    className: body.className,
    courseTime: body.courseTime,
    attendanceStatus: body.attendanceStatus,
    trainingContent: body.trainingContent,
    observedChange: body.observedChange,
    completion: body.completion,
    expressionBehavior: body.expressionBehavior,
    nextGoal: body.nextGoal,
    parentSupport: body.parentSupport,
    generationAngle: body.generationAngle,
});

const generateTeacherParentFeedbackDraft = async (req, res) => {
    try {
        const result = await generateParentFeedbackDraft(pickAllowedInput(req.body));
        res.send(result);
    } catch (err) {
        res.status(500).send({
            draftText: '',
            source: 'fallback',
            warnings: ['Parent feedback draft generation failed.'],
        });
    }
};

module.exports = {
    generateTeacherParentFeedbackDraft,
};
