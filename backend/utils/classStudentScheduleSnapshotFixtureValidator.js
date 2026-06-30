const REQUIRED_FIELDS = [
  "snapshotId",
  "classId",
  "className",
  "studentId",
  "studentName",
  "classStatus",
  "studentStatus",
  "weekday",
  "effectiveFrom",
  "effectiveTo",
  "startTime",
  "endTime",
];

const ALLOWED_ENUMS = {
  classStatus: ["active", "paused", "closed"],
  studentStatus: ["active", "paused", "withdrawn"],
  weekday: [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
  ],
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const isBlank = (value) =>
  value === undefined || value === null || (typeof value === "string" && value.trim() === "");

const createIssue = (code, message, details = {}) => ({
  code,
  message,
  ...details,
});

const validateRequiredFields = (record, index) => {
  const errors = [];

  REQUIRED_FIELDS.forEach((field) => {
    if (isBlank(record[field])) {
      errors.push(
        createIssue("missing_required_field", `${field} is required`, {
          rowIndex: index,
          field,
          snapshotId: record.snapshotId,
        })
      );
    }
  });

  return errors;
};

const validateEnumField = (record, index, field) => {
  const value = record[field];
  const allowedValues = ALLOWED_ENUMS[field];

  if (isBlank(value) || allowedValues.includes(value)) {
    return [];
  }

  return [
    createIssue("unknown_enum", `${field} has unsupported value`, {
      rowIndex: index,
      field,
      value,
      allowedValues,
      snapshotId: record.snapshotId,
    }),
  ];
};

const validateDateField = (record, index, field) => {
  const value = record[field];

  if (isBlank(value) || DATE_PATTERN.test(value)) {
    return [];
  }

  return [
    createIssue("invalid_date", `${field} must use YYYY-MM-DD`, {
      rowIndex: index,
      field,
      value,
      snapshotId: record.snapshotId,
    }),
  ];
};

const validateTimeField = (record, index, field) => {
  const value = record[field];

  if (isBlank(value) || TIME_PATTERN.test(value)) {
    return [];
  }

  return [
    createIssue("invalid_time", `${field} must use HH:mm`, {
      rowIndex: index,
      field,
      value,
      snapshotId: record.snapshotId,
    }),
  ];
};

const getDuplicateSnapshotIds = (records) => {
  const counts = new Map();

  records.forEach((record) => {
    if (isBlank(record.snapshotId)) return;
    counts.set(record.snapshotId, (counts.get(record.snapshotId) || 0) + 1);
  });

  return Array.from(counts.entries())
    .filter(([, count]) => count > 1)
    .map(([snapshotId, count]) => ({ snapshotId, count }));
};

const validateClassStudentScheduleSnapshotFixture = (records, options = {}) => {
  const source = options.source || "classStudentScheduleSnapshotFixture";
  const errors = [];
  const warnings = [];

  if (!Array.isArray(records)) {
    return {
      ok: false,
      source,
      totalRecords: 0,
      validRecords: 0,
      errors: [
        createIssue("records_not_array", "records must be an array", {
          receivedType: records === null ? "null" : typeof records,
        }),
      ],
      warnings,
      summary: {
        duplicateSnapshotIds: [],
        enumValidation: {
          classStatus: ALLOWED_ENUMS.classStatus,
          studentStatus: ALLOWED_ENUMS.studentStatus,
          weekday: ALLOWED_ENUMS.weekday,
        },
      },
    };
  }

  const duplicateSnapshotIds = getDuplicateSnapshotIds(records);
  const duplicateIdSet = new Set(duplicateSnapshotIds.map((item) => item.snapshotId));
  const rowErrorsByIndex = new Map();

  records.forEach((record, index) => {
    const rowErrors = [];

    if (!record || typeof record !== "object" || Array.isArray(record)) {
      rowErrors.push(
        createIssue("record_not_object", "record must be an object", {
          rowIndex: index,
          receivedType: record === null ? "null" : typeof record,
        })
      );
    } else {
      rowErrors.push(...validateRequiredFields(record, index));
      rowErrors.push(...validateEnumField(record, index, "classStatus"));
      rowErrors.push(...validateEnumField(record, index, "studentStatus"));
      rowErrors.push(...validateEnumField(record, index, "weekday"));
      rowErrors.push(...validateDateField(record, index, "effectiveFrom"));
      rowErrors.push(...validateDateField(record, index, "effectiveTo"));
      rowErrors.push(...validateTimeField(record, index, "startTime"));
      rowErrors.push(...validateTimeField(record, index, "endTime"));

      if (duplicateIdSet.has(record.snapshotId)) {
        rowErrors.push(
          createIssue("duplicate_snapshot_id", "snapshotId must be unique", {
            rowIndex: index,
            field: "snapshotId",
            value: record.snapshotId,
            snapshotId: record.snapshotId,
          })
        );
      }
    }

    if (rowErrors.length > 0) {
      rowErrorsByIndex.set(index, rowErrors);
      errors.push(...rowErrors);
    }
  });

  return {
    ok: errors.length === 0,
    source,
    totalRecords: records.length,
    validRecords: records.length - rowErrorsByIndex.size,
    errors,
    warnings,
    summary: {
      duplicateSnapshotIds,
      enumValidation: {
        classStatus: ALLOWED_ENUMS.classStatus,
        studentStatus: ALLOWED_ENUMS.studentStatus,
        weekday: ALLOWED_ENUMS.weekday,
      },
    },
  };
};

module.exports = {
  validateClassStudentScheduleSnapshotFixture,
  REQUIRED_FIELDS,
  ALLOWED_ENUMS,
};
