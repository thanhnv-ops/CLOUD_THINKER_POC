import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
    fetchCryptoBoxTransactionById,
    fetchCryptoBoxTransactions,
    fetchNoteCryptoBoxTransaction,
    undoBoxService,
    updateBoxService,
} from "../services/cryptoBoxTransactionService";

export const getBoxTransactions = createAsyncThunk("boxs/getBoxTransactions", async (payload, { rejectWithValue }) => {
    try {
        const response = await fetchCryptoBoxTransactions(payload);
        return response.data;
    } catch (error) {
        if (error.response?.status === 401 || error.response?.status === 403) {
            window.location.href = "/login";
        }
        return rejectWithValue(error.message);
    }
});

export const getBoxTransactionsNoLoad = createAsyncThunk("boxs/getBoxTransactionsNoLoad", async (payload, { rejectWithValue }) => {
    try {
        const response = await fetchCryptoBoxTransactions(payload);
        return response.data;
    } catch (error) {
        if (error.response?.status === 401 || error.response?.status === 403) {
            window.location.href = "/login";
        }
        return rejectWithValue(error.message);
    }
});

export const getBoxById = createAsyncThunk("boxs/getBoxById", async (id, { rejectWithValue }) => {
    try {
        return await fetchCryptoBoxTransactionById(id);
    } catch (error) {
        return rejectWithValue(error.message);
    }
});

export const getBoxByIdNoLoad = createAsyncThunk("boxs/getBoxByIdNoLoad", async (id, { rejectWithValue }) => {
    try {
        return await fetchCryptoBoxTransactionById(id);
    } catch (error) {
        return rejectWithValue(error.message);
    }
});

export const getNoteBoxTransactions = createAsyncThunk("boxs/getNoteBoxTransactions", async (payload, { rejectWithValue }) => {
    try {
        const response = await fetchNoteCryptoBoxTransaction(payload);
        return response.data;
    } catch (error) {
        if (error.response?.status === 401 || error.response?.status === 403) {
            window.location.href = "/login";
        }
        return rejectWithValue(error.message);
    }
});

export const undoBox = createAsyncThunk("boxs/undoBox", async (id, { rejectWithValue }) => {
    try {
        const response = await undoBoxService(id);
        return response.data;
    } catch (error) {
        return rejectWithValue(error);
    }
});

export const updateBox = createAsyncThunk("boxs/updateBox", async ({ id, data }, { rejectWithValue }) => {
    try {
        const response = await updateBoxService(id, data);
        return response.data;
    } catch (error) {
        return rejectWithValue(error.message);
    }
});

const initialState = {
    box: {
        _id: "",
        name: "",
        messengerId: "",
        createdAt: "",
        amount: 0,
        notes: [],
        buyerCustomer: null,
        sellerCustomer: null,
        transactions: [],
        bills: [],
    },
    boxes: {
        docs: [],
    },
    noteBoxes: [],
    sender: [],
    loading: false,
    error: null,
    filter: {
        tags: [],
        messengerId: "",
        status: [],
        minAmount: "",
        maxAmount: "",
        startDate: "",
        endDate: "",
        page: 1,
        limit: 10,
    },
};

const boxSlice = createSlice({
    name: "cryptoCryptoBoxTransaction",
    initialState,
    reducers: {
        addNote: (state, action) => {
            state.box.notes.push(action.payload);
        },
        deleteNote: (state, action) => {
            const index = state.box.notes.indexOf(action.payload);
            if (index !== -1) {
                state.box.notes.splice(index, 1);
            }
        },
        setFilters: (state, action) => {
            state.filter = { ...state.filter, ...action.payload };
        },
        resetFilters: state => {
            state.filter = { ...initialState.filter };
        },
    },
    extraReducers: builder => {
        builder
            .addCase(getBoxById.pending, state => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getBoxById.fulfilled, (state, action) => {
                state.loading = false;
                state.sender = action.payload.sender;
                state.box = action.payload.data;
            })
            .addCase(getBoxById.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(getBoxByIdNoLoad.pending, state => {
                state.error = null;
            })
            .addCase(getBoxByIdNoLoad.fulfilled, (state, action) => {
                state.sender = action.payload.sender;
                state.box = action.payload.data;
            })
            .addCase(getBoxByIdNoLoad.rejected, (state, action) => {
                state.error = action.payload;
            })
            .addCase(getNoteBoxTransactions.pending, state => {
                state.error = null;
            })
            .addCase(getNoteBoxTransactions.fulfilled, (state, action) => {
                state.noteBoxes = action.payload;
            })
            .addCase(getNoteBoxTransactions.rejected, (state, action) => {
                state.error = action.payload;
            })
            .addCase(undoBox.pending, state => {
                state.loading = true;
                state.error = null;
            })
            .addCase(undoBox.fulfilled, (state, action) => {
                state.loading = false;
            })
            .addCase(undoBox.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(updateBox.pending, state => {
                state.loading = true;
                state.error = null;
            })
            .addCase(updateBox.fulfilled, (state, action) => {
                state.loading = false;
            })
            .addCase(updateBox.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(getBoxTransactions.pending, state => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getBoxTransactions.fulfilled, (state, action) => {
                state.loading = false;
                state.boxes = action.payload;
            })
            .addCase(getBoxTransactions.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(getBoxTransactionsNoLoad.pending, state => {
                state.error = null;
            })
            .addCase(getBoxTransactionsNoLoad.fulfilled, (state, action) => {
                state.boxes = action.payload;
            })
            .addCase(getBoxTransactionsNoLoad.rejected, (state, action) => {
                state.error = action.payload;
            });
    },
});

export const { addNote, deleteNote, setFilters, resetFilters } = boxSlice.actions;
export default boxSlice.reducer;
