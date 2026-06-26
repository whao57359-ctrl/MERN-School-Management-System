import axios from 'axios';
import {
    requestStart, getActionsSuccess, getActionsByCategorySuccess,
    done, requestFailed, resetState,
} from './danceActionSlice';

const API = process.env.REACT_APP_BASE_URL || 'http://localhost:5001';

export const getAllDanceActions = (id) => async (dispatch) => {
    dispatch(requestStart());
    try {
        const result = await axios.get(`${API}/DanceActionList/${id}`);
        if (result.data.message) {
            dispatch(requestFailed('暂无动作'));
        } else {
            dispatch(getActionsSuccess(result.data));
        }
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const getActionsByCategory = (schoolId, categoryId) => async (dispatch) => {
    dispatch(requestStart());
    try {
        const result = await axios.get(`${API}/DanceActions/${schoolId}/${categoryId}`);
        if (result.data.message) {
            dispatch(requestFailed('暂无动作'));
        } else {
            dispatch(getActionsByCategorySuccess(result.data));
        }
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const createDanceAction = (data) => async (dispatch) => {
    dispatch(requestStart());
    try {
        const result = await axios.post(`${API}/DanceActionCreate`, data);
        dispatch(done(result.data));
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const deleteDanceAction = (id) => async (dispatch, getState) => {
    dispatch(requestStart());
    try {
        const adminID = getState().user.currentUser?._id;
        const result = await axios.delete(`${API}/DanceAction/${id}`, { params: { adminID } });
        dispatch(done(result.data));
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const resetActions = () => (dispatch) => { dispatch(resetState()); };
