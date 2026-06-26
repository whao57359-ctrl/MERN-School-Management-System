const mongoose = require("mongoose");

const parentSchema = new mongoose.Schema({
    name: {
        type: String,

    },
    phone: {
        type: String,

    },
    email: {
        type: String,
        default: '',
    },
    password: {
        type: String,

    },
    role: {
        type: String,
        default: "Parent",
    },
    children: [{
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'student',

        },
        relationship: {
            type: String,
            enum: ['father', 'mother', 'guardian'],

        },
    }],
    school: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'admin',

    },
}, { timestamps: true });

module.exports = mongoose.model("parent", parentSchema);
