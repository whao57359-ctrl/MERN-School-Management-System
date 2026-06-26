import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    parentsList: [],
    loading: false,
    error: null,
    response: null,
    currentParent: null,
    selectedStudentId: null,
};

const parentSlice = createSlice({
    name: 'parent',
    initialState,
    reducers: {
        requestStart: (state) => { state.loading = true; },
        getParentsSuccess: (state, action) => {
            state.parentsList = action.payload;
            state.loading = false;
        },
        authSuccess: (state, action) => {
            state.currentParent = action.payload;
            state.loading = false;
        },
        done: (state, action) => {
            state.response = action.payload;
            state.loading = false;
            state.error = null;
        },
        requestFailed: (state, action) => {
            state.error = action.payload;
            state.loading = false;
        },
        setSelectedStudentId: (state, action) => {
            state.selectedStudentId = action.payload;
        },
        resetState: (state) => {
            state.parentsList = [];
            state.currentParent = null;
            state.loading = false;
            state.response = null;
            state.error = null;
        },
    },
});

export const {
    requestStart, getParentsSuccess, authSuccess,
    done, requestFailed, resetState,
    setSelectedStudentId,
} = parentSlice.actions;

export const parentReducer = parentSlice.reducer;
