import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { fetchQuickAnswers } from "../services/quickAnswer.service";

export const getQuickAnswers = createAsyncThunk("quickAnswer/getQuickAnswerById", async (id, { rejectWithValue }) => {
    try {
        const response = await fetchQuickAnswers(id);
        return response.quickAnswers;
    } catch (error) {
        if (error.response?.status === 404) {
            return null;
        }
        if (error.response?.status === 401 || error.response?.status === 403) {
            window.location.href = "/login";
        }
        return rejectWithValue(error.message);
    }
});
const initialState = {
    quickAnswers: [],
    loading: false,
    error: null,
};

const quickAnswerSlice = createSlice({
    name: "quickAnswer",
    initialState,
    extraReducers: builder => {
        builder
            .addCase(getQuickAnswers.pending, state => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getQuickAnswers.fulfilled, (state, action) => {
                state.loading = false;
                state.quickAnswers = action.payload;
            })
            .addCase(getQuickAnswers.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            });
    },
});

export default quickAnswerSlice.reducer;
