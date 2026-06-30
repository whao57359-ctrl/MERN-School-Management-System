const fs = require("fs");
const path = require("path");

const {
  validateClassStudentScheduleSnapshotFixture,
} = require("../utils/classStudentScheduleSnapshotFixtureValidator");

const fixturePath = path.join(
  __dirname,
  "..",
  "fixtures",
  "classStudentScheduleSnapshot.sample.json"
);

const source = path.relative(path.join(__dirname, "..", ".."), fixturePath);

const createInvalidJsonResult = (error) => ({
  ok: false,
  source,
  totalRecords: 0,
  validRecords: 0,
  errors: [
    {
      code: "invalid_json",
      message: "Fixture JSON could not be parsed",
      detail: error.message,
    },
  ],
  warnings: [],
  summary: {
    duplicateSnapshotIds: [],
    enumValidation: {},
  },
});

const createMissingFixtureResult = (error) => ({
  ok: false,
  source,
  totalRecords: 0,
  validRecords: 0,
  errors: [
    {
      code: "fixture_missing",
      message: "Fixture file could not be read",
      detail: error.message,
    },
  ],
  warnings: [],
  summary: {
    duplicateSnapshotIds: [],
    enumValidation: {},
  },
});

let result;

try {
  const fixtureText = fs.readFileSync(fixturePath, "utf8");
  let records;

  try {
    records = JSON.parse(fixtureText);
  } catch (error) {
    result = createInvalidJsonResult(error);
  }

  if (!result) {
    result = validateClassStudentScheduleSnapshotFixture(records, { source });
  }
} catch (error) {
  result = createMissingFixtureResult(error);
}

console.log(JSON.stringify(result, null, 2));

if (!result.ok) {
  process.exitCode = 1;
}
