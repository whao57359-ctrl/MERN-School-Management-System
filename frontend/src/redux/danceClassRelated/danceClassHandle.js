import axios from 'axios';
import API from '../../config/api';
import { adminGet } from '../../config/adminApi';
import {
    requestStart,
    getDanceClassesSuccess,
    getDanceClassStudentsSuccess,
    getDanceClassDetailsSuccess,
    done,
    getDeleteSuccess,
    requestFailed,
    resetState,
} from './danceClassSlice';


const getTeacherIdentityPayload = (teacher) => {
    if (!teacher) return { teacherId: "" };
    if (typeof teacher !== "object") return { teacherId: teacher };
    return {
        teacherId: teacher._id || teacher.id || "",
    };
};

export const getAllDanceClasses = (id) => async (dispatch) => {
    dispatch(requestStart());
    try {
        const result = await axios.get(`${API}/DanceClassList/${id}`);
        if (result.data.message) {
            dispatch(getDeleteSuccess());
        } else {
            dispatch(getDanceClassesSuccess(result.data));
        }
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const getAllDanceClassesAcrossSchools = () => async (dispatch, getState) => {
    dispatch(requestStart());
    try {
        const token = getState().user.currentUser?.token;
        const result = await adminGet('/DanceClassListAll', token);
        if (result.data.message) {
            dispatch(getDeleteSuccess());
        } else {
            dispatch(getDanceClassesSuccess(result.data));
        }
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const getTeacherDanceClasses = (teacher) => async (dispatch) => {
    dispatch(requestStart());
    try {
        const teacherIdentity = getTeacherIdentityPayload(teacher);
        const teacherKey = teacherIdentity.teacherId;
        if (!teacherKey || !teacher?.token) {
            throw new Error('登录状态已失效，请重新登录');
        }
        const result = await axios.get(`${API}/Teacher/DanceClasses/${encodeURIComponent(teacherKey)}`, {
            headers: { Authorization: `Bearer ${teacher.token}` },
        });
        if (result.data.message) {
            dispatch(getDanceClassesSuccess([]));
            return [];
        } else {
            dispatch(getDanceClassesSuccess(result.data));
            return result.data;
        }
    } catch (error) {
        dispatch(requestFailed(error.message));
        return [];
    }
};

export const getDanceClassStudents = (id) => async (dispatch, getState) => {
    dispatch(requestStart());
    try {
        const token = getState().user.currentUser?.token;
        if (!token) {
            throw new Error('登录状态已失效，请重新登录');
        }
        const result = await axios.get(
            `${API}/DanceClass/Students/${id}`,
            { headers: { Authorization: `Bearer ${token}` } }
        );
        if (result.data.message) {
            dispatch(getDanceClassStudentsSuccess([]));
        } else {
            dispatch(getDanceClassStudentsSuccess(result.data));
        }
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const getDanceClassDetails = (id) => async (dispatch, getState) => {
    dispatch(requestStart());
    try {
        const token = getState().user.currentUser?.token;
        const result = await adminGet(`/DanceClass/${encodeURIComponent(id)}`, token);
        dispatch(getDanceClassDetailsSuccess(result.data));
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const createDanceClassStudent = (id, data) => async (dispatch, getState) => {
    dispatch(requestStart());
    try {
        const adminID = getState().user.currentUser?._id;
        const result = await axios.post(`${API}/DanceClass/Students/${id}`, { ...data, adminID });
        dispatch(done(result.data));
        return result.data;
    } catch (error) {
        const message = error.response?.data?.message || error.message;
        dispatch(requestFailed(message));
        throw new Error(message);
    }
};

export const createTeacherDanceClassStudent = (id, data) => async (dispatch, getState) => {
    dispatch(requestStart());
    try {
        const token = getState().user.currentUser?.token;
        if (!token) {
            throw new Error('登录状态已失效，请重新登录');
        }
        const studentData = { ...data };
        ['teacher', 'teacherId', 'teacherEmail', 'teacherName', 'adminID', 'userId']
            .forEach((field) => delete studentData[field]);
        const result = await axios.post(
            `${API}/Teacher/DanceClass/Students/${id}`,
            studentData,
            { headers: { Authorization: `Bearer ${token}` } }
        );
        dispatch(done(result.data));
        return result.data;
    } catch (error) {
        const message = error.response?.data?.message || error.message;
        dispatch(requestFailed(message));
        throw new Error(message);
    }
};

export const updateDanceClassBasicInfo = (id, data) => async (dispatch, getState) => {
    dispatch(requestStart());
    try {
        const adminID = getState().user.currentUser?._id;
        const result = await axios.put(`${API}/DanceClass/${id}/basic`, { ...data, adminID });
        dispatch(getDanceClassDetailsSuccess(result.data));
        dispatch(done(result.data));
        return result.data;
    } catch (error) {
        const message = error.response?.data?.message || error.message;
        dispatch(requestFailed(message));
        throw new Error(message);
    }
};

export const createDanceClass = (data) => async (dispatch) => {
    dispatch(requestStart());
    try {
        const result = await axios.post(`${API}/DanceClassCreate`, data);
        dispatch(done(result.data));
        return result.data;
    } catch (error) {
        const message = error.response?.data?.message || error.message;
        dispatch(requestFailed(message));
        throw new Error(message);
    }
};

export const updateDanceClassSchedule = (id, data) => async (dispatch, getState) => {
    dispatch(requestStart());
    try {
        const adminID = getState().user.currentUser?._id;
        const result = await axios.put(`${API}/DanceClass/${id}/schedule`, { ...data, adminID });
        dispatch(done(result.data));
        return result.data;
    } catch (error) {
        const message = error.response?.data?.message || error.message;
        dispatch(requestFailed(message));
        throw new Error(message);
    }
};

export const deleteDanceClass = (id) => async (dispatch, getState) => {
    dispatch(requestStart());
    try {
        const adminID = getState().user.currentUser?._id;
        const result = await axios.delete(`${API}/DanceClass/${id}`, { params: { adminID } });
        dispatch(done(result.data));
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const resetDanceClasses = () => (dispatch) => {
    dispatch(resetState());
};
