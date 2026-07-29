const mongoose = require("mongoose");

const WORKSPACE_TYPES = Object.freeze([
    "INDEPENDENT_TEACHER",
    "ORGANIZATION",
]);
const WORKSPACE_STATUSES = Object.freeze([
    "ACTIVE",
    "SUSPENDED",
]);

const workspaceSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 80,
    },
    type: {
        type: String,
        enum: WORKSPACE_TYPES,
        required: true,
    },
    status: {
        type: String,
        enum: WORKSPACE_STATUSES,
        required: true,
        default: "ACTIVE",
    },
    lifecycleVersion: {
        type: Number,
        required: true,
        default: 0,
        min: 0,
    },
}, { timestamps: true });

module.exports = mongoose.model("Workspace", workspaceSchema);
module.exports.WORKSPACE_TYPES = WORKSPACE_TYPES;
module.exports.WORKSPACE_STATUSES = WORKSPACE_STATUSES;
