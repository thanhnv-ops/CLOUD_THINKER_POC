import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { confirmCryptoBillService, fetchCryptoBillById, fetchCryptoBills, switchCryptoBillService } from "../services/cryptoBillService";

// Action async để fetch cryptoBills
export const getCryptoBills = createAsyncThunk("cryptoBills/getCryptoBills", async (filters, { rejectWithValue }) => {
    try {
        const response = await fetchCryptoBills(filters);
        return response.data;
    } catch (error) {
        if (error.response?.status === 401 || error.response?.status === 403) {
            window.location.href = "/login";
        }
        return rejectWithValue(error.message);
    }
});

export const searchCryptoBills = createAsyncThunk("cryptoBills/searchCryptoBills", async (search, { rejectWithValue }) => {
    try {
        const response = await fetchCryptoBills(search);
        return response.data;
    } catch (error) {
        if (error.response?.status === 401 || error.response?.status === 403) {
            window.location.href = "/login";
        }
        return rejectWithValue(error.message);
    }
});

export const searchCryptoBillsNoload = createAsyncThunk("cryptoBills/searchCryptoBillsNoload", async (search, { rejectWithValue }) => {
    try {
        const response = await fetchCryptoBills(search);
        return response.data;
    } catch (error) {
        if (error.response?.status === 401 || error.response?.status === 403) {
            window.location.href = "/login";
        }
        return rejectWithValue(error.message);
    }
});

export const getCryptoBillsNoLoad = createAsyncThunk("cryptoBills/getCryptoBillsNoLoad", async (filters, { rejectWithValue }) => {
    try {
        const response = await fetchCryptoBills(filters);
        return response.data;
    } catch (error) {
        if (error.response?.status === 401 || error.response?.status === 403) {
            window.location.href = "/login";
        }
        return rejectWithValue(error.message);
    }
});

export const getCryptoBillById = createAsyncThunk("transactions/getCryptoBillById", async (id, { rejectWithValue }) => {
    try {
        return await fetchCryptoBillById(id);
    } catch (error) {
        return rejectWithValue(error.message);
    }
});

export const getCryptoBillByIdNoLoad = createAsyncThunk("transactions/getCryptoBillByIdNoLoad", async (id, { rejectWithValue }) => {
    try {
        return await fetchCryptoBillById(id);
    } catch (error) {
        return rejectWithValue(error.message);
    }
});

export const switchCryptoBill = createAsyncThunk("cryptoBills/switchCryptoBill", async (id, { rejectWithValue }) => {
    try {
        const response = await switchCryptoBillService(id);
        return response.data;
    } catch (error) {
        return rejectWithValue(error.message);
    }
});

export const confirmCryptoBill = createAsyncThunk("cryptoBills/confirmCryptoBill", async (id, { rejectWithValue }) => {
    try {
        const response = await confirmCryptoBillService(id);
        return response.data;
    } catch (error) {
        return rejectWithValue(error.message);
    }
});

const initialState = {
    cryptoBills: {
        docs: [],
    },
    cryptoBill: null,
    loading: false,
    error: null,
    filters: {
        staffId: [],
        status: [],
        bankCode: [],
        minAmount: "",
        maxAmount: "",
        startDate: "",
        endDate: "",
        content: "",
        search: "",
        page: 1,
        limit: 10,
    },
};

const cryptoBillsSlice = createSlice({
    name: "cryptoBills",
    initialState,
    reducers: {
        setFilters: (state, action) => {
            state.filters = { ...state.filters, ...action.payload };
        },
        resetFilters: state => {
            state.filters = { ...initialState.filters };
        },
    },
    extraReducers: builder => {
        builder
            .addCase(getCryptoBillById.pending, state => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getCryptoBillById.fulfilled, (state, action) => {
                state.loading = false;
                state.cryptoBill = action.payload.data;
            })
            .addCase(getCryptoBillById.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(getCryptoBillByIdNoLoad.pending, state => {
                state.error = null;
            })
            .addCase(getCryptoBillByIdNoLoad.fulfilled, (state, action) => {
                state.cryptoBill = action.payload.data;
            })
            .addCase(getCryptoBillByIdNoLoad.rejected, (state, action) => {
                state.error = action.payload;
            })
            .addCase(getCryptoBills.pending, state => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getCryptoBills.fulfilled, (state, action) => {
                state.loading = false;
                state.cryptoBills = action.payload;
            })
            .addCase(getCryptoBills.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(searchCryptoBills.pending, state => {
                state.loading = true;
                state.error = null;
            })
            .addCase(searchCryptoBills.fulfilled, (state, action) => {
                state.loading = false;
                state.cryptoBills = action.payload;
            })
            .addCase(searchCryptoBills.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(searchCryptoBillsNoload.pending, state => {
                state.error = null;
            })
            .addCase(searchCryptoBillsNoload.fulfilled, (state, action) => {
                state.cryptoBills = action.payload;
            })
            .addCase(searchCryptoBillsNoload.rejected, (state, action) => {
                state.error = action.payload;
            })
            .addCase(switchCryptoBill.pending, state => {
                state.loading = true;
                state.error = null;
            })
            .addCase(switchCryptoBill.fulfilled, (state, action) => {
                state.loading = false;
            })
            .addCase(switchCryptoBill.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(getCryptoBillsNoLoad.pending, state => {
                state.error = null;
            })
            .addCase(getCryptoBillsNoLoad.fulfilled, (state, action) => {
                state.cryptoBills = action.payload;
            })
            .addCase(getCryptoBillsNoLoad.rejected, (state, action) => {
                state.error = action.payload;
            });
    },
});

export const { setFilters, resetFilters } = cryptoBillsSlice.actions;
export default cryptoBillsSlice.reducer;
