const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    rollNum: {
        type: Number,
        required: function () {
            return !this.danceClass;
        }
    },
    password: {
        type: String,
        required: function () {
            return !this.danceClass;
        }
    },
    sclassName: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'sclass',
        required: function () {
            return !this.danceClass;
        },
    },
    danceClass: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'danceClass'
    },
    gender: {
        type: String,
        default: '',
    },
    age: {
        type: String,
        default: '',
    },
    grade: {
        type: String,
        default: '',
    },
    guardianName: {
        type: String,
        default: '',
    },
    status: {
        type: String,
        enum: ['active', 'paused'],
        default: 'active',
    },
    school: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'admin',
        required: true,
    },
    role: {
        type: String,
        default: "Student"
    },
    examResult: [
        {
            subName: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'subject',
            },
            marksObtained: {
                type: Number,
                default: 0
            }
        }
    ],
    attendance: [{
        date: {
            type: Date,
            required: true
        },
        status: {
            type: String,
            enum: ['Present', 'Absent'],
            required: true
        },
        subName: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'subject',
            required: true
        }
    }]
});

module.exports = mongoose.model("student", studentSchema);
