import axios from 'axios';
import {
    requestStart, getProgressListSuccess, getReportSuccess,
    done, requestFailed, resetState,
} from './studentProgressSlice';

const API = process.env.REACT_APP_BASE_URL || 'http://localhost:5001';

export const getProgressByStudent = (studentId) => async (dispatch) => {
    dispatch(requestStart());
    try {
        const result = await axios.get(`${API}/Progress/Student/${studentId}`);
        if (result.data.message) {
            dispatch(requestFailed('暂无训练记录'));
        } else {
            dispatch(getProgressListSuccess(result.data));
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

export const createProgress = (data) => async (dispatch) => {
    dispatch(requestStart());
    try {
        const result = await axios.post(`${API}/ProgressCreate`, data);
        dispatch(done(result.data));
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const resetProgress = () => (dispatch) => { dispatch(resetState()); };
