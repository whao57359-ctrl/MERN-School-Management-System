import { configureStore } from '@reduxjs/toolkit';
import { userReducer } from './userRelated/userSlice';
import { studentReducer } from './studentRelated/studentSlice';
import { noticeReducer } from './noticeRelated/noticeSlice';
import { sclassReducer } from './sclassRelated/sclassSlice';
import { teacherReducer } from './teacherRelated/teacherSlice';
import { complainReducer } from './complainRelated/complainSlice';
import { danceClassReducer } from './danceClassRelated/danceClassSlice';
import { skillCategoryReducer } from './skillCategoryRelated/skillCategorySlice';
import { danceActionReducer } from './danceActionRelated/danceActionSlice';
import { parentReducer } from './parentRelated/parentSlice';
import { studentProgressReducer } from './studentProgressRelated/studentProgressSlice';

const store = configureStore({
    reducer: {
        user: userReducer,
        student: studentReducer,
        teacher: teacherReducer,
        notice: noticeReducer,
        complain: complainReducer,
        sclass: sclassReducer,
        danceClass: danceClassReducer,
        skillCategory: skillCategoryReducer,
        danceAction: danceActionReducer,
        parent: parentReducer,
        studentProgress: studentProgressReducer
    },
});

export default store;
