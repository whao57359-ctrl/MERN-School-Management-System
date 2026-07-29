const assert = require('assert');
const fs = require('fs');
const path = require('path');
const https = require('https');

const repoRoot = path.resolve(__dirname, '..', '..');
const read = (relativePath) => fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');

const routeSource = read('backend/routes/route.js');
assert(
    /router\.patch\('\/Teacher\/StudentProgress\/:id',\s*authenticateToken,\s*requireRole\("Teacher"\),\s*minorDataGate\("PROGRESS_PARAM"\),\s*updateTeacherStudentProgress\)/.test(routeSource),
    'saved evaluation PATCH must require a bearer token, Teacher role and minor-data gate',
);
assert(
    /router\.patch\('\/Progress\/:id\/Makeup',\s*authenticateToken,\s*requireRole\("Teacher"\),\s*minorDataGate\("PROGRESS_PARAM"\),\s*updateMakeupStatus\)/.test(routeSource),
    'makeup PATCH must require a bearer token, Teacher role and minor-data gate',
);

const {
    TRANSITION_PUBLIC_API_STATUSES,
    findTransitionPublicApiPolicy,
} = require('../security/transitionPublicApiPolicy.js');
assert.equal(
    findTransitionPublicApiPolicy('PATCH', '/Teacher/StudentProgress/64a000000000000000000001')?.status,
    TRANSITION_PUBLIC_API_STATUSES.SECURED_CORE,
);
assert.equal(
    findTransitionPublicApiPolicy('PATCH', '/Progress/64a000000000000000000001/Makeup')?.status,
    TRANSITION_PUBLIC_API_STATUSES.SECURED_CORE,
);

const originalRequest = https.request;
let providerCalls = 0;
https.request = () => {
    providerCalls += 1;
    throw new Error('provider must not be called while the V1 feature flag is disabled');
};

const originalEnv = {
    PARENT_FEEDBACK_AI_ENABLED: process.env.PARENT_FEEDBACK_AI_ENABLED,
    AI_API_KEY: process.env.AI_API_KEY,
};
delete process.env.PARENT_FEEDBACK_AI_ENABLED;
process.env.AI_API_KEY = 'synthetic-disabled-feature-key';

const {
    EXTERNAL_OUTPUT_POLICY,
    generateParentFeedbackDraft,
    getExternalOutputPolicy,
} = require('../services/parentFeedbackDraftService.js');

const main = async () => {
    assert.deepEqual(EXTERNAL_OUTPUT_POLICY, {
        EXTERNAL_AUTO_SEND: false,
        TEACHER_CONFIRMATION_REQUIRED: true,
        FEATURE_FLAG_DEFAULT: false,
        PROVIDER_FAILURE_FAIL_CLOSED: true,
    });
    assert.equal(getExternalOutputPolicy().PARENT_FEEDBACK_AI_ENABLED, false);

    const result = await generateParentFeedbackDraft({
        studentName: '合成学生',
        attendanceStatus: 'present',
        observedChange: '重心更稳定',
        nextGoal: '继续练习后退锁步',
    });
    assert.equal(providerCalls, 0, 'an API key alone must never enable the external provider');
    assert.equal(result.source, 'fallback');
    assert.equal(result.teacherConfirmationRequired, true);
    assert(result.draftText, 'disabled provider returns a stable local draft');

    const runtimeConfig = require('../../miniprogram-webview-shell/utils/runtime-config.js');
    assert.deepEqual(runtimeConfig.getV1RuntimePolicy(), {
        EXTERNAL_AUTO_SEND: false,
        TEACHER_CONFIRMATION_REQUIRED: true,
        FEATURE_FLAG_DEFAULT: false,
        PROVIDER_FAILURE_FAIL_CLOSED: true,
        PARENT_FEEDBACK_AI_ENABLED: false,
        PRIVATE_LESSONS_ENABLED: false,
    });

    const appConfig = JSON.parse(read('miniprogram-webview-shell/app.json'));
    assert.deepEqual(appConfig.pages, [
        'pages/webview/index',
        'pages/classes/index',
        'pages/growth/index',
        'pages/profile/index',
        'pages/class-detail/index',
        'pages/student-review-list/index',
        'pages/training-record/index',
    ]);

    const registeredSurface = appConfig.pages
        .flatMap((page) => ['.js', '.wxml'].map((extension) => `${page}${extension}`))
        .filter((relativePath) => fs.existsSync(path.join(repoRoot, 'miniprogram-webview-shell', relativePath)))
        .map((relativePath) => read(`miniprogram-webview-shell/${relativePath}`))
        .join('\n');
    assert(!registeredSurface.includes('/pages/private-lessons/index'), 'private lesson entry must not be reachable in V1');
    assert(!registeredSurface.includes('bindtap="goFeedback"'), 'unfinished feedback entry must be hidden in V1');

    const trainingWxml = read('miniprogram-webview-shell/pages/training-record/index.wxml');
    assert(trainingWxml.includes('!savedRecordId || !readBackVerified'));
    assert(trainingWxml.includes('老师确认内部草稿'));
    assert(trainingWxml.includes('外部输出保持关闭'));

    console.log(JSON.stringify({
        pass: true,
        patchContracts: 2,
        externalProviderCalls: providerCalls,
        registeredPages: appConfig.pages.length,
    }));
};

main()
    .catch((error) => {
        console.error(`V1 release contract checks failed: ${error.message}`);
        process.exitCode = 1;
    })
    .finally(() => {
        https.request = originalRequest;
        if (originalEnv.PARENT_FEEDBACK_AI_ENABLED === undefined) delete process.env.PARENT_FEEDBACK_AI_ENABLED;
        else process.env.PARENT_FEEDBACK_AI_ENABLED = originalEnv.PARENT_FEEDBACK_AI_ENABLED;
        if (originalEnv.AI_API_KEY === undefined) delete process.env.AI_API_KEY;
        else process.env.AI_API_KEY = originalEnv.AI_API_KEY;
    });
