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
    school: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'admin',
        required: true,
    },
}, { timestamps: true });

module.exports = mongoose.model("danceClass", danceClassSchema);
