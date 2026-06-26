import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    skillCategoriesList: [],
    skillCategoryDetails: [],
    loading: false,
    error: null,
    response: null,
};

const skillCategorySlice = createSlice({
    name: 'skillCategory',
    initialState,
    reducers: {
        requestStart: (state) => { state.loading = true; },
        getSkillCategoriesSuccess: (state, action) => {
            state.skillCategoriesList = action.payload;
            state.loading = false;
        },
        getSkillCategoryDetailsSuccess: (state, action) => {
            state.skillCategoryDetails = action.payload;
            state.loading = false;
        },
        done: (state, action) => {
            state.response = action.payload;
            state.loading = false;
            state.error = null;
        },
        getDeleteSuccess: (state) => {
            state.skillCategoriesList = [];
            state.loading = false;
        },
        requestFailed: (state, action) => {
            state.error = action.payload;
            state.loading = false;
        },
        resetState: (state) => {
            state.skillCategoriesList = [];
            state.skillCategoryDetails = [];
            state.loading = false;
            state.response = null;
            state.error = null;
        },
    },
});

export const {
    requestStart, getSkillCategoriesSuccess, getSkillCategoryDetailsSuccess,
    done, getDeleteSuccess, requestFailed, resetState,
} = skillCategorySlice.actions;

export const skillCategoryReducer = skillCategorySlice.reducer;
