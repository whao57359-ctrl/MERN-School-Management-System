import axios from 'axios';
import API from '../../config/api';
import {
    requestStart, getProgressListSuccess, getReportSuccess,
    done, requestFailed, resetState,
} from './studentProgressSlice';


export const getProgressByStudent = (studentId) => async (dispatch, getState) => {
    dispatch(requestStart());
    try {
        const token = getState().user.currentUser?.token;
        if (!token) {
            throw new Error('登录状态已失效，请重新登录');
        }
        const result = await axios.get(`${API}/Teacher/StudentProgress`, {
            headers: { Authorization: `Bearer ${token}` },
            params: { studentId, page: 1, limit: 200 },
        });
        const records = Array.isArray(result.data?.records) ? result.data.records : [];
        if (result.data.message) {
            dispatch(requestFailed('暂无训练记录'));
        } else {
            dispatch(getProgressListSuccess(records));
        }
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const getProgressReport = (studentId, parentId) => async (dispatch) => {
    dispatch(requestStart());
    try {
        const result = await axios.get(`${API}/Progress/Report/${studentId}/${parentId}`);
        if (result.data.message) {
            dispatch(requestFailed(result.data.message));
        } else {
            dispatch(getReportSuccess(result.data));
        }
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const createProgress = (data) => async (dispatch, getState) => {
    dispatch(requestStart());
    try {
        const token = getState().user.currentUser?.token;
        if (!token) {
            throw new Error('登录状态已失效，请重新登录');
        }
        const progressData = { ...data };
        ['teacher', 'teacherId', 'adminID', 'userId', 'school']
            .forEach((field) => delete progressData[field]);
        const result = await axios.post(`${API}/Teacher/StudentProgress`, progressData, {
            headers: { Authorization: `Bearer ${token}` },
        });
        dispatch(done(result.data));
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const resetProgress = () => (dispatch) => { dispatch(resetState()); };
