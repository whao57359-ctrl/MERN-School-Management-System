import axios from 'axios';
import {
    requestStart, getParentsSuccess, authSuccess,
    done, requestFailed, resetState,
} from './parentSlice';
import { authSuccess as userAuthSuccess } from '../userRelated/userSlice';

const API = process.env.REACT_APP_BASE_URL || 'http://localhost:5001';

export const parentLogin = (data) => async (dispatch) => {
    dispatch(requestStart());
    try {
        const result = await axios.post(`${API}/ParentLogin`, data);
        if (result.data.message === '密码错误' || result.data.message === '未找到该手机号') {
            dispatch(requestFailed(result.data.message));
        } else {
            dispatch(authSuccess(result.data));
            dispatch(userAuthSuccess(result.data));
        }
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const parentRegister = (data) => async (dispatch) => {
    dispatch(requestStart());
    try {
        const result = await axios.post(`${API}/ParentReg`, data);
        dispatch(done(result.data));
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const getAllParents = (id) => async (dispatch) => {
    dispatch(requestStart());
    try {
        const result = await axios.get(`${API}/Parents/${id}`);
        if (result.data.message) {
            dispatch(requestFailed('暂无家长'));
        } else {
            dispatch(getParentsSuccess(result.data));
        }
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const bindChild = (parentId, data) => async (dispatch, getState) => {
    dispatch(requestStart());
    try {
        const adminID = getState().user.currentUser?._id;
        const result = await axios.put(`${API}/ParentBind/${parentId}`, { ...data, adminID });
        dispatch(done(result.data));
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const unbindChild = (parentId, studentId) => async (dispatch, getState) => {
    dispatch(requestStart());
    const adminID = getState().user.currentUser?._id;
    if (!adminID) { dispatch(requestFailed('未提供管理员身份')); return; }
    try {
        const result = await axios.delete(`${API}/ParentUnbind/${parentId}/${studentId}`, { params: { adminID } });
        dispatch(done(result.data));
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const resetParents = () => (dispatch) => { dispatch(resetState()); };
