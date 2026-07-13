import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    danceClassesList: [],
    danceClassStudents: [],
    danceClassDetails: [],
    loading: false,
    error: null,
    response: null,
    getresponse: null,
};

const danceClassSlice = createSlice({
    name: 'danceClass',
    initialState,
    reducers: {
        requestStart: (state) => {
            state.loading = true;
        },
        getDanceClassesSuccess: (state, action) => {
            state.danceClassesList = action.payload;
            state.loading = false;
            state.error = null;
        },
        getDanceClassStudentsSuccess: (state, action) => {
            state.danceClassStudents = action.payload;
            state.loading = false;
            state.error = null;
        },
        getDanceClassDetailsSuccess: (state, action) => {
            state.danceClassDetails = action.payload;
            state.loading = false;
        },
        done: (state, action) => {
            state.response = action.payload;
            state.loading = false;
            state.error = null;
        },
        getDeleteSuccess: (state) => {
            state.danceClassesList = [];
            state.danceClassStudents = [];
            state.loading = false;
        },
        requestFailed: (state, action) => {
            state.error = action.payload;
            state.loading = false;
        },
        resetState: (state) => {
            state.danceClassesList = [];
            state.danceClassStudents = [];
            state.danceClassDetails = [];
            state.loading = false;
            state.response = null;
            state.error = null;
        },
    },
});

export const {
    requestStart,
    getDanceClassesSuccess,
    getDanceClassStudentsSuccess,
    getDanceClassDetailsSuccess,
    done,
    getDeleteSuccess,
    requestFailed,
    resetState,
} = danceClassSlice.actions;

export const danceClassReducer = danceClassSlice.reducer;
