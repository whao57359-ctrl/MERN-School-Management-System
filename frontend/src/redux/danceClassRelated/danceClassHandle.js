import axios from 'axios';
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

const API = process.env.REACT_APP_BASE_URL || 'http://localhost:5001';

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

export const getAllDanceClassesAcrossSchools = () => async (dispatch) => {
    dispatch(requestStart());
    try {
        const result = await axios.get(`${API}/DanceClassListAll`);
        if (result.data.message) {
            dispatch(getDeleteSuccess());
        } else {
            dispatch(getDanceClassesSuccess(result.data));
        }
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const getTeacherDanceClasses = (teacherId) => async (dispatch) => {
    dispatch(requestStart());
    try {
        const result = await axios.get(`${API}/Teacher/DanceClasses/${teacherId}`);
        if (result.data.message) {
            dispatch(getDanceClassesSuccess([]));
        } else {
            dispatch(getDanceClassesSuccess(result.data));
        }
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const getDanceClassStudents = (id) => async (dispatch) => {
    dispatch(requestStart());
    try {
        const result = await axios.get(`${API}/DanceClass/Students/${id}`);
        if (result.data.message) {
            dispatch(getDeleteSuccess());
        } else {
            dispatch(getDanceClassStudentsSuccess(result.data));
        }
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const getDanceClassDetails = (id) => async (dispatch) => {
    dispatch(requestStart());
    try {
        const result = await axios.get(`${API}/DanceClass/${id}`);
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
        const teacherId = getState().user.currentUser?._id;
        const result = await axios.post(`${API}/Teacher/DanceClass/Students/${id}`, { ...data, teacherId });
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
