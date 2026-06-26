import axios from 'axios';
import {
    requestStart, getSkillCategoriesSuccess, getSkillCategoryDetailsSuccess,
    done, getDeleteSuccess, requestFailed, resetState,
} from './skillCategorySlice';

const API = process.env.REACT_APP_BASE_URL || 'http://localhost:5001';

export const getAllSkillCategories = (id) => async (dispatch) => {
    dispatch(requestStart());
    try {
        const result = await axios.get(`${API}/SkillCategoryList/${id}`);
        if (result.data.message) {
            dispatch(getDeleteSuccess());
        } else {
            dispatch(getSkillCategoriesSuccess(result.data));
        }
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const getSkillCategoryDetails = (id) => async (dispatch) => {
    dispatch(requestStart());
    try {
        const result = await axios.get(`${API}/SkillCategory/${id}`);
        dispatch(getSkillCategoryDetailsSuccess(result.data));
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const createSkillCategory = (data) => async (dispatch) => {
    dispatch(requestStart());
    try {
        const result = await axios.post(`${API}/SkillCategoryCreate`, data);
        dispatch(done(result.data));
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const deleteSkillCategory = (id) => async (dispatch, getState) => {
    dispatch(requestStart());
    try {
        const adminID = getState().user.currentUser?._id;
        const result = await axios.delete(`${API}/SkillCategory/${id}`, { params: { adminID } });
        dispatch(done(result.data));
    } catch (error) {
        dispatch(requestFailed(error.message));
    }
};

export const resetSkillCategories = () => (dispatch) => { dispatch(resetState()); };
