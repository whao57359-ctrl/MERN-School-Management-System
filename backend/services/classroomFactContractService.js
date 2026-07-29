const CLASSROOM_FACT_CONTRACT_VERSION = "classroom-fact-v1";
const LEGACY_CLASSROOM_FACT_CONTRACT_VERSION = "legacy-v0";
const CLASSROOM_FACT_SCOPES = Object.freeze({
    CLASS: "CLASS",
    PERSONAL: "PERSONAL",
});

const CLASS_FACT_FIELDS = Object.freeze([
    "danceTypes",
    "actions",
    "trainingFocus",
    "musicSpeed",
    "fitnessItems",
    "classObservationText",
]);

const PERSONAL_INPUT_FORBIDDEN_FIELDS = Object.freeze([
    ...CLASS_FACT_FIELDS.filter((field) => field !== "actions"),
    "classGroupCopy",
    "generatedText",
    "inheritedLessonContent",
    "classroomFactContract",
]);

const normalizeText = (value) => (typeof value === "string" ? value.trim() : "");
const normalizeIdentity = (value) => (
    value === null || value === undefined ? "" : String(value).trim()
);
const normalizeLimitedText = (value, maxLength) => normalizeText(value).slice(0, maxLength);

const normalizeTextList = (value, limit = 20, itemMaxLength = 120) => {
    if (!Array.isArray(value)) return [];
    return [...new Set(value.map((item) => normalizeLimitedText(item, itemMaxLength)).filter(Boolean))].slice(0, limit);
};

const normalizeActions = (value, isObjectIdValid = () => false) => {
    if (!Array.isArray(value)) return [];
    const seen = new Set();
    return value.reduce((items, rawAction) => {
        if (!rawAction || typeof rawAction !== "object") return items;
        const name = normalizeLimitedText(rawAction.name, 120);
        if (!name) return items;
        const rawActionId = normalizeText(rawAction.actionId || rawAction.id);
        const actionId = isObjectIdValid(rawActionId) ? rawActionId : null;
        const identity = actionId || name.toLowerCase();
        if (seen.has(identity) || items.length >= 30) return items;
        seen.add(identity);
        items.push({
            actionId,
            name,
            danceType: normalizeLimitedText(rawAction.danceType, 80),
            category: normalizeLimitedText(rawAction.category, 80),
        });
        return items;
    }, []);
};

const normalizeSnapshotActions = (value) => (
    Array.isArray(value)
        ? value.map((action = {}) => ({
            actionId: action.actionId || null,
            name: normalizeText(action.name),
            danceType: normalizeText(action.danceType),
            category: normalizeText(action.category),
        })).filter((action) => action.name).slice(0, 30)
        : []
);

const factContractError = (message, code) => {
    const error = new Error(message);
    error.code = code;
    error.statusCode = 400;
    return error;
};

const provenanceError = () => {
    const error = factContractError(
        "课堂事实来源链不完整或不一致，已拒绝继续使用该记录",
        "CLASSROOM_FACT_PROVENANCE_INVALID"
    );
    error.statusCode = 409;
    return error;
};

const hasValue = (value) => value !== null && value !== undefined && value !== "";
const isConfirmedAt = (value) => {
    if (!hasValue(value)) return false;
    const timestamp = value instanceof Date ? value.getTime() : Date.parse(value);
    return Number.isFinite(timestamp);
};

const buildClassroomFactContract = ({
    scope,
    confirmedAt = new Date(),
    sourceClassLessonRecordId = null,
    inheritedClassFactVersion = "",
} = {}) => ({
    version: CLASSROOM_FACT_CONTRACT_VERSION,
    scope,
    source: "teacher_confirmed",
    confirmedAt,
    sourceClassLessonRecordId,
    inheritedClassFactVersion,
});

const normalizeStoredClassroomFactContract = (rawContract = {}, {
    scope,
    sourceClassLessonRecordId = null,
} = {}) => {
    const source = rawContract && typeof rawContract === "object" ? rawContract : {};
    const version = normalizeText(source.version);
    const declaredScope = normalizeText(source.scope);
    const declaredSource = normalizeText(source.source);
    const declaredSourceClassLessonRecordId = normalizeIdentity(source.sourceClassLessonRecordId);
    const expectedSourceClassLessonRecordId = normalizeIdentity(sourceClassLessonRecordId);
    const declaredInheritedClassFactVersion = normalizeText(source.inheritedClassFactVersion);
    const hasProvenance = Boolean(
        version || declaredScope || declaredSource || hasValue(source.confirmedAt)
    );

    if (version === CLASSROOM_FACT_CONTRACT_VERSION) {
        if (declaredScope !== scope
            || declaredSource !== "teacher_confirmed"
            || !isConfirmedAt(source.confirmedAt)) {
            throw provenanceError();
        }
        if (scope === CLASSROOM_FACT_SCOPES.PERSONAL
            && (!declaredSourceClassLessonRecordId
                || !expectedSourceClassLessonRecordId
                || declaredSourceClassLessonRecordId !== expectedSourceClassLessonRecordId
                || !declaredInheritedClassFactVersion)) {
            throw provenanceError();
        }
        return {
            version,
            scope,
            source: declaredSource,
            confirmedAt: source.confirmedAt,
            sourceClassLessonRecordId: scope === CLASSROOM_FACT_SCOPES.PERSONAL
                ? declaredSourceClassLessonRecordId
                : null,
            inheritedClassFactVersion: scope === CLASSROOM_FACT_SCOPES.PERSONAL
                ? declaredInheritedClassFactVersion
                : "",
        };
    }

    if (hasProvenance && (
        (version && version !== LEGACY_CLASSROOM_FACT_CONTRACT_VERSION)
        || (declaredScope && declaredScope !== scope)
        || (declaredSource && declaredSource !== "legacy_unversioned")
        || hasValue(source.confirmedAt)
    )) {
        throw provenanceError();
    }

    return {
        version: LEGACY_CLASSROOM_FACT_CONTRACT_VERSION,
        scope,
        source: "legacy_unversioned",
        confirmedAt: null,
        sourceClassLessonRecordId: scope === CLASSROOM_FACT_SCOPES.PERSONAL
            ? sourceClassLessonRecordId || null
            : null,
        inheritedClassFactVersion: "",
    };
};

const normalizePersonalFactContract = ({
    classroomFactContract,
    classLessonRecordId,
    inheritedLessonContent,
} = {}) => {
    const topLevelClassLessonRecordId = normalizeIdentity(classLessonRecordId);
    const inheritedClassLessonRecordId = normalizeIdentity(
        inheritedLessonContent?.classLessonRecordId
    );
    const inheritedClassContract = normalizeStoredClassroomFactContract(
        inheritedLessonContent?.sourceClassroomFactContract,
        { scope: CLASSROOM_FACT_SCOPES.CLASS }
    );
    const personalContract = normalizeStoredClassroomFactContract(classroomFactContract, {
        scope: CLASSROOM_FACT_SCOPES.PERSONAL,
        sourceClassLessonRecordId: topLevelClassLessonRecordId,
    });

    if (personalContract.version === CLASSROOM_FACT_CONTRACT_VERSION
        && (!topLevelClassLessonRecordId
            || !inheritedClassLessonRecordId
            || topLevelClassLessonRecordId !== inheritedClassLessonRecordId
            || personalContract.sourceClassLessonRecordId !== topLevelClassLessonRecordId
            || !personalContract.inheritedClassFactVersion
            || personalContract.inheritedClassFactVersion !== inheritedClassContract.version)) {
        throw provenanceError();
    }

    return personalContract;
};

const buildClassFactInput = (body = {}, { isObjectIdValid, confirmedAt } = {}) => {
    const facts = {
        danceTypes: normalizeTextList(body.danceTypes, 20, 80),
        actions: normalizeActions(body.actions, isObjectIdValid),
        trainingFocus: normalizeLimitedText(body.trainingFocus, 500),
        musicSpeed: normalizeLimitedText(body.musicSpeed, 120),
        fitnessItems: normalizeTextList(body.fitnessItems, 20, 120),
        classObservationText: normalizeLimitedText(body.classObservationText, 1000),
    };
    const hasFact = Boolean(
        facts.danceTypes.length
        || facts.actions.length
        || facts.trainingFocus
        || facts.musicSpeed
        || facts.fitnessItems.length
        || facts.classObservationText
    );
    if (!hasFact) {
        throw factContractError("请至少确认一项本节班级事实；班级群文案不能代替课堂事实", "CLASSROOM_FACT_REQUIRED");
    }
    return {
        facts,
        classroomFactContract: buildClassroomFactContract({
            scope: CLASSROOM_FACT_SCOPES.CLASS,
            confirmedAt,
        }),
    };
};

const assertPersonalFactInput = (body = {}) => {
    const forbiddenField = PERSONAL_INPUT_FORBIDDEN_FIELDS.find((field) => (
        Object.prototype.hasOwnProperty.call(body, field)
    ));
    if (forbiddenField) {
        throw factContractError("个人评价不能提交或覆盖班级继承事实", "PERSONAL_FACT_SCOPE_CONFLICT");
    }
};

const buildPersonalFactContract = ({
    classLessonRecordId,
    classroomFactContract,
    confirmedAt,
} = {}) => {
    if (!classLessonRecordId) {
        throw factContractError("个人评价必须绑定已确认的班级课堂事实", "CLASSROOM_FACT_CONTEXT_REQUIRED");
    }
    const classContract = normalizeStoredClassroomFactContract(classroomFactContract, {
        scope: CLASSROOM_FACT_SCOPES.CLASS,
    });
    return buildClassroomFactContract({
        scope: CLASSROOM_FACT_SCOPES.PERSONAL,
        confirmedAt,
        sourceClassLessonRecordId: classLessonRecordId,
        inheritedClassFactVersion: classContract.version,
    });
};

const buildVisibleInheritedLessonContent = (classRecord = {}) => ({
    source: "classLessonRecord",
    classLessonRecordId: classRecord._id,
    lessonDate: normalizeText(classRecord.reportDate),
    danceTypes: normalizeTextList(classRecord.danceTypes),
    actions: normalizeSnapshotActions(classRecord.actions),
    trainingFocus: normalizeText(classRecord.trainingFocus),
    musicSpeed: normalizeText(classRecord.musicSpeed),
    fitnessItems: normalizeTextList(classRecord.fitnessItems),
    classObservationText: normalizeText(classRecord.classObservationText),
    sourceClassroomFactContract: normalizeStoredClassroomFactContract(classRecord.classroomFactContract, {
        scope: CLASSROOM_FACT_SCOPES.CLASS,
    }),
});

module.exports = {
    CLASSROOM_FACT_CONTRACT_VERSION,
    LEGACY_CLASSROOM_FACT_CONTRACT_VERSION,
    CLASSROOM_FACT_SCOPES,
    CLASS_FACT_FIELDS,
    PERSONAL_INPUT_FORBIDDEN_FIELDS,
    normalizeText,
    normalizeIdentity,
    normalizeLimitedText,
    normalizeTextList,
    normalizeActions,
    normalizeSnapshotActions,
    normalizeStoredClassroomFactContract,
    normalizePersonalFactContract,
    provenanceError,
    buildClassFactInput,
    assertPersonalFactInput,
    buildPersonalFactContract,
    buildVisibleInheritedLessonContent,
};
