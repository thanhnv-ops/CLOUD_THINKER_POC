import { getHandoversByStaffService } from "../services/handoverService";
import { fetchWorkdayByDate } from "../services/workdayService";
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

export const getWorkdayByDate = createAsyncThunk("workday/getWorkdayByDate", async (date, { rejectWithValue }) => {
    try {
        const response = await fetchWorkdayByDate(date);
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

export const getWorkdayByDateNoLoad = createAsyncThunk("workday/getWorkdayByDateNoLoad", async (date, { rejectWithValue }) => {
    try {
        const response = await fetchWorkdayByDate(date);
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

export const getHandoverByStaff = createAsyncThunk("workday/getHandoverByStaff", async (_, { rejectWithValue }) => {
    try {
        const response = await getHandoversByStaffService();
        return response.data;
    } catch (error) {
        if (error.response?.status === 401 || error.response?.status === 403) {
            window.location.href = "/login";
            return;
        }
        return rejectWithValue(error.message);
    }
});

const initialState = {
    workdays: [],
    workday: null,
    loading: false,
    error: null,
    filters: {
        status: "",
        page: 1,
        limit: 10,
    },
    handovers: [],
    status: false,
    modal: false,
};

const workdaySlice = createSlice({
    name: "workday",
    initialState,
    reducers: {
        setStatus: state => {
            state.status = !state.status;
        },
        toggleModal: state => {
            state.modal = !state.modal;
        },
    },
    extraReducers: builder => {
        builder
            .addCase(getWorkdayByDate.pending, state => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getWorkdayByDate.fulfilled, (state, action) => {
                state.loading = false;
                state.workday = action.payload;
            })
            .addCase(getWorkdayByDate.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(getWorkdayByDateNoLoad.pending, state => {
                state.error = null;
            })
            .addCase(getWorkdayByDateNoLoad.fulfilled, (state, action) => {
                state.workday = action.payload;
            })
            .addCase(getWorkdayByDateNoLoad.rejected, (state, action) => {
                state.error = action.payload;
            })
            .addCase(getHandoverByStaff.pending, state => {
                state.error = null;
            })
            .addCase(getHandoverByStaff.fulfilled, (state, action) => {
                state.handovers = action.payload;
                if (state.handovers.length > 0) {
                    state.modal = true;
                }
            })
            .addCase(getHandoverByStaff.rejected, (state, action) => {
                state.error = action.payload;
            });
    },
});

export const { setStatus, toggleModal } = workdaySlice.actions;

export default workdaySlice.reducer;
