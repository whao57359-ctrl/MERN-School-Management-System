const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const MONGO_URL = process.env.MONGO_URL;
const TEACHER_QUERY = process.env.TEACHER_QUERY;
const NEW_PASSWORD = process.env.NEW_TEACHER_PASSWORD || '';
const CONFIRMED = process.env.CONFIRM_RESET_TEACHER_PASSWORD;

const isLocalhostMongo = (url) => {
    try {
        const hostPart = new URL(url).hostname;
        return hostPart === '127.0.0.1' || hostPart === 'localhost';
    } catch {
        return false;
    }
};

const main = async () => {
    if (CONFIRMED !== '1') {
        console.error('FAIL: CONFIRM_RESET_TEACHER_PASSWORD must be "1" to proceed.');
        process.exit(1);
    }

    if (!MONGO_URL) {
        console.error('FAIL: MONGO_URL is required.');
        process.exit(1);
    }

    if (!isLocalhostMongo(MONGO_URL)) {
        console.error('FAIL: MONGO_URL must be localhost (127.0.0.1 or localhost). Refusing remote MongoDB.');
        process.exit(1);
    }

    if (!TEACHER_QUERY || !TEACHER_QUERY.trim()) {
        console.error('FAIL: TEACHER_QUERY is required.');
        process.exit(1);
    }

    if (!NEW_PASSWORD || NEW_PASSWORD.length < 6) {
        console.error('FAIL: NEW_TEACHER_PASSWORD must be at least 6 characters.');
        process.exit(1);
    }

    console.log(`Connecting to ${MONGO_URL} ...`);
    await mongoose.connect(MONGO_URL);

    const Teacher = require('../models/teacherSchema.js');

    const query = { email: TEACHER_QUERY.trim() };
    const teachers = await Teacher.find(query);

    if (teachers.length === 0) {
        await mongoose.disconnect();
        console.error(`FAIL: No teacher found matching email "${TEACHER_QUERY}".`);
        process.exit(1);
    }

    if (teachers.length > 1) {
        await mongoose.disconnect();
        console.error(`FAIL: ${teachers.length} teachers match "${TEACHER_QUERY}". Query must be unique.`);
        teachers.forEach((t) => console.error(`  _id=${t._id} name="${t.name}" email="${t.email}"`));
        process.exit(1);
    }

    const teacher = teachers[0];
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(NEW_PASSWORD, salt);

    teacher.password = hashedPassword;
    await teacher.save();

    const isMatch = await bcrypt.compare(NEW_PASSWORD, teacher.password);
    if (!isMatch) {
        await mongoose.disconnect();
        console.error('FAIL: Password verification after save failed. Hash mismatch.');
        process.exit(1);
    }

    await mongoose.disconnect();

    console.log('OK: Teacher password reset successful.');
    console.log(`  _id:   ${teacher._id}`);
    console.log(`  name:  ${teacher.name}`);
    console.log(`  email: ${teacher.email}`);
    console.log(`  login field: email="${teacher.email}"`);
};

main().catch((err) => {
    console.error('FAIL:', err.message);
    process.exit(1);
});
