const assert = require("assert");
const {
    AI_PROVIDER_DISABLED_CODE,
    EXTERNAL_OUTPUT_DISABLED_CODE,
    assertAiProviderDisabled,
    assertExternalOutputDisabled,
} = require("../security/externalOutputPolicy.js");
const { createExternalOutputController } = require("../controllers/externalOutput-controller.js");
const { createParentFeedbackDraftController } = require("../controllers/parentFeedbackDraft-controller.js");

const ids = Object.freeze({
    account: "64a000000000000000000001",
    membership: "64a000000000000000000002",
    workspace: "64a000000000000000000003",
    school: "64a000000000000000000004",
    teacher: "64a000000000000000000005",
});
const context = Object.freeze({
    account: { id: ids.account, status: "ACTIVE" },
    verification: { status: "APPROVED" },
    membership: { id: ids.membership, role: "OWNER", status: "ACTIVE" },
    workspace: { id: ids.workspace, type: "INDEPENDENT_TEACHER", status: "ACTIVE" },
    legacy: { schoolId: ids.school, teacherId: ids.teacher },
});
const createRepository = () => {
    const events = [];
    return {
        events,
        createAuditEvent: async (event) => { events.push(event); return event; },
    };
};
const response = () => ({
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    send(body) { this.body = body; return this; },
});

(async () => {
    assert.throws(
        () => assertExternalOutputDisabled(),
        (error) => error.code === EXTERNAL_OUTPUT_DISABLED_CODE && error.statusCode === 403,
    );
    assert.throws(
        () => assertAiProviderDisabled(),
        (error) => error.code === AI_PROVIDER_DISABLED_CODE && error.statusCode === 503,
    );

    const outputRepository = createRepository();
    const outputController = createExternalOutputController({ repository: outputRepository });
    const outputResponse = response();
    await outputController.rejectTeacherExternalOutput({ workspaceContext: context, body: { channel: "parent_wechat_copy" } }, outputResponse);
    assert.equal(outputResponse.statusCode, 403);
    assert.equal(outputResponse.body.code, EXTERNAL_OUTPUT_DISABLED_CODE);
    assert.equal(outputRepository.events.length, 1);
    assert.equal(outputRepository.events[0].reasonCode, "LEGACY_REFERENCE_REQUIRED");

    const legacyRepository = createRepository();
    const legacyController = createParentFeedbackDraftController({ repository: legacyRepository });
    const legacyResponse = response();
    await legacyController.generateTeacherParentFeedbackDraft({
        workspaceContext: context,
        body: { studentName: "synthetic-only" },
    }, legacyResponse);
    assert.equal(legacyResponse.statusCode, 503);
    assert.equal(legacyResponse.body.code, AI_PROVIDER_DISABLED_CODE);
    assert.equal(legacyResponse.body.draftText, "");
    assert.equal(legacyResponse.body.deprecation.code, "PARENT_FEEDBACK_DRAFT_DEPRECATED");
    assert.equal(legacyResponse.body.compatibilityTrace.externalOutputPolicy, "EXTERNAL_OUTPUT_DISABLED");
    assert.equal(legacyResponse.body.compatibilityTrace.safeAdapter.directUseApproved, false);
    assert.equal(legacyRepository.events.length, 1);
    assert.equal(legacyRepository.events[0].reasonCode, "AI_EXTERNAL_OUTPUT_LEGACY_INPUT_UNPARSABLE");
    console.log("External output and real AI provider default-off behavior checks passed.");
})().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
