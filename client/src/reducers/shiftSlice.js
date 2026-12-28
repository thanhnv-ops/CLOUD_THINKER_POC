import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { fetchShiftById } from "../services/shiftService";

export const getShiftById = createAsyncThunk("shift/getShiftById", async (id, { rejectWithValue }) => {
    try {
        const response = await fetchShiftById(id);
        return response.data;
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

export const getShiftByIdNoLoad = createAsyncThunk("shift/getShiftByIdNoLoad", async (id, { rejectWithValue }) => {
    try {
        const response = await fetchShiftById(id);
        return response.data;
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
    shifts: [],
    shift: null,
    loading: false,
    error: null,
    filters: {
        status: "",
        page: 1,
        limit: 10,
    },
};

const shiftSlice = createSlice({
    name: "shift",
    initialState,
    reducers: {
        setShift: (state, action) => {
            state.shift = action.payload;
        },
    },
    extraReducers: builder => {
        builder
            .addCase(getShiftById.pending, state => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getShiftById.fulfilled, (state, action) => {
                state.loading = false;
                state.shift = action.payload;
            })
            .addCase(getShiftById.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(getShiftByIdNoLoad.pending, state => {
                state.error = null;
            })
            .addCase(getShiftByIdNoLoad.fulfilled, (state, action) => {
                state.shift = action.payload;
            })
            .addCase(getShiftByIdNoLoad.rejected, (state, action) => {
                state.error = action.payload;
            });
    },
});

export const { setShift } = shiftSlice.actions;

export default shiftSlice.reducer;
