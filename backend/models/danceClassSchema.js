const mongoose = require("mongoose");

const danceClassSchema = new mongoose.Schema({
    danceClassName: {
        type: String,
        required: true,
    },
    danceStyle: {
        type: String,
        required: true,
        enum: ['拉丁舞', '芭蕾', '街舞', '中国舞', '爵士舞', '其他'],
    },
    level: {
        type: String,
        required: true,
        enum: ['初级', '中级', '高级'],
    },
    scheduleDays: [{
        type: String,
        enum: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
    }],
    weeklyScheduleSlots: [{
        dayOfWeek: {
            type: String,
            enum: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
        },
        startTime: {
            type: String,
            default: '',
        },
        endTime: {
            type: String,
            default: '',
        },
    }],
    startTime: {
        type: String,
        default: '',
    },
    endTime: {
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

module.exports = mongoose.model("danceClass", danceClassSchema);
