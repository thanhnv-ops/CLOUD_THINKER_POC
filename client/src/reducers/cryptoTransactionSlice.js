import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { fetchCryptoTransactionById, fetchCryptoTransactions } from "../services/cryptoTransactionService";

// Action async để fetch cryptoTransactions
export const getCryptoTransactions = createAsyncThunk("cryptoTransactions/getCryptoTransactions", async (filters, { rejectWithValue }) => {
    try {
        const response = await fetchCryptoTransactions(filters);
        return response.data;
    } catch (error) {
        if (error.response?.status === 401 || error.response?.status === 403) {
            window.location.href = "/login";
        }
        return rejectWithValue(error.message);
    }
});

export const searchCryptoTransactions = createAsyncThunk("cryptoTransactions/searchCryptoTransactions", async (search, { rejectWithValue }) => {
    try {
        const response = await fetchCryptoTransactions(search);
        return response.data;
    } catch (error) {
        if (error.response?.status === 401 || error.response?.status === 403) {
            window.location.href = "/login";
        }
        return rejectWithValue(error.message);
    }
});

export const searchCryptoTransactionsNoload = createAsyncThunk(
    "cryptoTransactions/searchCryptoTransactionsNoload",
    async (search, { rejectWithValue }) => {
        try {
            const response = await fetchCryptoTransactions(search);
            return response.data;
        } catch (error) {
            if (error.response?.status === 401 || error.response?.status === 403) {
                window.location.href = "/login";
            }
            return rejectWithValue(error.message);
        }
    }
);

export const findCryptoTransactionsByStatus = createAsyncThunk(
    "cryptoTransactions/findCryptoTransactionsByStatus",
    async (search, { rejectWithValue }) => {
        try {
            const response = await fetchCryptoTransactions(search);
            return response.data;
        } catch (error) {
            if (error.response?.status === 401 || error.response?.status === 403) {
                window.location.href = "/login";
            }
            return rejectWithValue(error.message);
        }
    }
);

export const getCryptoTransactionsNoLoad = createAsyncThunk(
    "cryptoTransactions/getCryptoTransactionsNoLoad",
    async (filters, { rejectWithValue }) => {
        try {
            const response = await fetchCryptoTransactions(filters);
            return response.data;
        } catch (error) {
            if (error.response?.status === 401 || error.response?.status === 403) {
                window.location.href = "/login";
            }
            return rejectWithValue(error.message);
        }
    }
);

export const getCryptoTransactionById = createAsyncThunk("cryptoTransactions/getCryptoTransactionById", async (id, { rejectWithValue }) => {
    try {
        return await fetchCryptoTransactionById(id);
    } catch (error) {
        return rejectWithValue(error.message);
    }
});

const initialState = {
    cryptoTransactions: {
        docs: [],
    },
    cryptoTransaction: {
        _id: "",
        amount: 0,
        cryptoId: null,
        bonus: 0,
        boxId: "",
        fee: "",
        messengerId: "",
        totalAmount: "",
        typeFee: "",
        createdAt: "",
        updatedAt: "",
        status: null,
    },
    loading: false,
    error: null,
    filters: {
        staffId: [],
        status: [],
        cryptoId: [],
        minAmount: "",
        maxAmount: "",
        startDate: "",
        endDate: "",
        search: "",
        page: 1,
        limit: 10,
    },
};

const cryptoTransactionsSlice = createSlice({
    name: "cryptoTransactions",
    initialState,
    reducers: {
        setFilters: (state, action) => {
            state.filters = { ...state.filters, ...action.payload };
        },
        resetFilters: state => {
            state.filters = { ...initialState.filters };
        },
        setCryptoTransaction: (state, action) => {
            state.cryptoTransaction = action.payload;
        },
    },
    extraReducers: builder => {
        builder
            .addCase(getCryptoTransactionById.pending, state => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getCryptoTransactionById.fulfilled, (state, action) => {
                state.loading = false;
                state.cryptoTransaction = action.payload.data;
            })
            .addCase(getCryptoTransactionById.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(getCryptoTransactions.pending, state => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getCryptoTransactions.fulfilled, (state, action) => {
                state.loading = false;
                state.cryptoTransactions = action.payload;
            })
            .addCase(getCryptoTransactions.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(searchCryptoTransactions.pending, state => {
                state.loading = true;
                state.error = null;
            })
            .addCase(searchCryptoTransactions.fulfilled, (state, action) => {
                state.loading = false;
                state.cryptoTransactions = action.payload;
            })
            .addCase(searchCryptoTransactions.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(searchCryptoTransactionsNoload.pending, state => {
                state.error = null;
            })
            .addCase(searchCryptoTransactionsNoload.fulfilled, (state, action) => {
                state.cryptoTransactions = action.payload;
            })
            .addCase(searchCryptoTransactionsNoload.rejected, (state, action) => {
                state.error = action.payload;
            })
            .addCase(getCryptoTransactionsNoLoad.pending, state => {
                state.error = null;
            })
            .addCase(getCryptoTransactionsNoLoad.fulfilled, (state, action) => {
                state.cryptoTransactions = action.payload;
            })
            .addCase(getCryptoTransactionsNoLoad.rejected, (state, action) => {
                state.error = action.payload;
            })
            .addCase(findCryptoTransactionsByStatus.pending, state => {
                state.loading = true;
                state.error = null;
            })
            .addCase(findCryptoTransactionsByStatus.fulfilled, (state, action) => {
                state.loading = false;
                state.cryptoTransactions = action.payload;
            })
            .addCase(findCryptoTransactionsByStatus.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            });
    },
});

export const { setFilters, resetFilters, setCryptoTransaction } = cryptoTransactionsSlice.actions;
export default cryptoTransactionsSlice.reducer;
