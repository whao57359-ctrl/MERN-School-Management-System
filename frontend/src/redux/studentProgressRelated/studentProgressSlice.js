import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    progressList: [],
    reportData: null,
    loading: false,
    error: null,
    response: null,
};

const studentProgressSlice = createSlice({
    name: 'studentProgress',
    initialState,
    reducers: {
        requestStart: (state) => { state.loading = true; },
        getProgressListSuccess: (state, action) => {
            state.progressList = action.payload;
            state.loading = false;
        },
        getReportSuccess: (state, action) => {
            state.reportData = action.payload;
            state.loading = false;
        },
        done: (state, action) => {
            state.response = action.payload;
            state.loading = false;
            state.error = null;
        },
        clearSubmitState: (state) => {
            state.response = null;
            state.error = null;
            state.loading = false;
        },
        requestFailed: (state, action) => {
            state.error = action.payload;
            state.loading = false;
        },
        resetState: (state) => {
            state.progressList = [];
            state.reportData = null;
            state.loading = false;
            state.response = null;
            state.error = null;
        },
    },
});

export const {
    requestStart, getProgressListSuccess, getReportSuccess,
    done, clearSubmitState, requestFailed, resetState,
} = studentProgressSlice.actions;

export const studentProgressReducer = studentProgressSlice.reducer;
