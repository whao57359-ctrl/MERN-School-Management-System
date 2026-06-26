import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    actionsList: [],
    actionsByCategory: [],
    loading: false,
    error: null,
    response: null,
};

const danceActionSlice = createSlice({
    name: 'danceAction',
    initialState,
    reducers: {
        requestStart: (state) => { state.loading = true; },
        getActionsSuccess: (state, action) => {
            state.actionsList = action.payload;
            state.loading = false;
        },
        getActionsByCategorySuccess: (state, action) => {
            state.actionsByCategory = action.payload;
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
        resetState: (state) => {
            state.actionsList = [];
            state.actionsByCategory = [];
            state.loading = false;
            state.response = null;
            state.error = null;
        },
    },
});

export const {
    requestStart, getActionsSuccess, getActionsByCategorySuccess,
    done, requestFailed, resetState,
} = danceActionSlice.actions;

export const danceActionReducer = danceActionSlice.reducer;
