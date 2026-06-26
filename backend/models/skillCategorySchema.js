const mongoose = require("mongoose");

const skillCategorySchema = new mongoose.Schema({
    skillName: {
        type: String,
        required: true,
        enum: ['体能', '软开', '协调', '动作', '表现力'],
    },
    description: {
        type: String,
        default: '',
    },
    school: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'admin',
        required: true,
    },
    teacher: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'teacher',
    },
}, { timestamps: true });

module.exports = mongoose.model("skillCategory", skillCategorySchema);
