const mongoose = require("mongoose");

const danceActionSchema = new mongoose.Schema({
    actionName: {
        type: String,
        required: true,
    },
    icon: {
        type: String,
        default: '💃',
    },
    description: {
        type: String,
        default: '',
    },
    skillCategory: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'skillCategory',
        required: true,
    },
    difficulty: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
    },
    school: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'admin',
        required: true,
    },
}, { timestamps: true });

module.exports = mongoose.model("danceAction", danceActionSchema);
