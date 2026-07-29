const mongoose = require("mongoose");

const workspaceLegacySchoolMappingSchema = new mongoose.Schema({
    workspace: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Workspace",
        required: true,
        immutable: true,
    },
    legacySchool: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "admin",
        required: true,
        immutable: true,
    },
}, { timestamps: true });

workspaceLegacySchoolMappingSchema.index(
    { workspace: 1 },
    { unique: true, name: "uniq_mapping_workspace" }
);
workspaceLegacySchoolMappingSchema.index(
    { legacySchool: 1 },
    { unique: true, name: "uniq_mapping_legacy_school" }
);

module.exports = mongoose.model(
    "WorkspaceLegacySchoolMapping",
    workspaceLegacySchoolMappingSchema
);
