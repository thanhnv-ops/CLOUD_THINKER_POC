import { getSocket, closeSocket } from "../services/socketService";

// Import tất cả các actions cần thiết từ Redux slices
import { authSuccess, logout } from "../reducers/userSlice";
import { getTransactionsNoLoad } from "../reducers/transactionsSlice";
import { getBoxByIdNoLoad, getBoxTransactionsNoLoad, getNoteBoxTransactions } from "../reducers/boxSlice";
import {
    getBoxByIdNoLoad as getCryptoBoxByIdNoLoad,
    getBoxTransactionsNoLoad as getCryptoBoxTransactionsNoLoad,
    getNoteBoxTransactions as getCryptoNoteBoxTransactions,
} from "../reducers/cryptoBoxTransactionSlice";
import { getHandoverByStaff, getWorkdayByDateNoLoad } from "../reducers/workdaySlice";
import { getShiftByIdNoLoad } from "../reducers/shiftSlice";
import { getQuickAnswers } from "../reducers/quickAnswerSlice";
import { getBillByIdNoLoad, getBillsNoLoad } from "../reducers/billsSlice";
import { getCryptoTransactionsNoLoad } from "../reducers/cryptoTransactionSlice";
import { getCryptoBillByIdNoLoad, getCryptoBillsNoLoad } from "../reducers/cryptoBillSlice";

const socketMiddleware = () => {
    let socket = null;

    // Middleware có dạng: store => next => action
    return store => next => action => {
        // --- 1. Khởi tạo socket khi đăng nhập thành công ---
        if (authSuccess.match(action)) {
            // Sử dụng action creator của Redux Toolkit để khớp action type
            if (socket) {
                closeSocket();
            }

            const token = localStorage.getItem("token");
            if (!token) {
                return next(action); // Cho action đi tiếp và không làm gì cả
            }

            socket = getSocket({ token: `Bearer ${token}` });

            socket.on("connect", () => {});
            socket.on("connect_error", error => {
                console.error("Socket connection error:", error);
            });

            // --- Định nghĩa các hàm helper để tái sử dụng ---
            const refreshTransactionData = () => {
                const state = store.getState();
                if (state.transactions.transactions?.docs.length > 0) {
                    store.dispatch(getTransactionsNoLoad(state.transactions.filters));
                }
                if (state.box.box?._id) {
                    store.dispatch(getBoxByIdNoLoad(state.box.box._id));
                }
                if (state.box.boxes?.docs.length > 0) {
                    store.dispatch(getBoxTransactionsNoLoad(state.box.filter));
                }
            };

            const refreshCryptoTransactionData = () => {
                const state = store.getState();
                if (state.cryptoTransaction.cryptoTransactions?.docs.length > 0) {
                    store.dispatch(getCryptoTransactionsNoLoad(state.cryptoTransaction.filters));
                }
                if (state.cryptoBox.box?._id) {
                    store.dispatch(getCryptoBoxByIdNoLoad(state.cryptoBox.box._id));
                }
                if (state.cryptoBox.boxes?.docs.length > 0) {
                    store.dispatch(getCryptoBoxTransactionsNoLoad(state.cryptoBox.filter));
                }
            };

            const refreshWorkdayData = () => {
                const state = store.getState();
                if (state.workday.workday) {
                    store.dispatch(getWorkdayByDateNoLoad({ date: state.workday.workday.date }));
                }
                if (state.shift.shift) {
                    store.dispatch(getShiftByIdNoLoad(state.shift.shift._id));
                }
                if (state.workday.handovers?.length > 0) {
                    store.dispatch(getHandoverByStaff());
                }
            };

            const refreshQuickAnswerData = () => {
                const state = store.getState();
                if (state.quickAnswer.quickAnswers?.length > 0) {
                    store.dispatch(getQuickAnswers());
                }
            };

            // --- Đăng ký các sự kiện Socket ---

            // Nhóm Transaction
            socket.on("create_transaction", refreshTransactionData);
            socket.on("update_transaction", refreshTransactionData);
            socket.on("confirm_transaction", refreshTransactionData);
            socket.on("cancel_transaction", refreshTransactionData);

            socket.on("create_crypto_transaction", refreshCryptoTransactionData);
            socket.on("update_crypto_transaction", refreshCryptoTransactionData);
            socket.on("confirm_crypto_transaction", refreshCryptoTransactionData);
            socket.on("cancel_crypto_transaction", refreshCryptoTransactionData);

            // Nhóm Box & Note
            socket.on("undo_box", data => {
                const { box, bills, transactions } = store.getState();
                if (data.box?._id === box.box?._id) store.dispatch(getBoxByIdNoLoad(box.box._id));
                if (transactions.transactions?.docs.length > 0) store.dispatch(getTransactionsNoLoad(transactions.filters));
                if (bills.bills?.docs.length > 0) store.dispatch(getBillsNoLoad(bills.filters));
                if (box.boxes?.docs.length > 0) store.dispatch(getBoxTransactionsNoLoad(box.filter));
            });

            socket.on("add_note", data => {
                const { box } = store.getState();
                if (data.box?._id === box.box?._id) store.dispatch(getBoxByIdNoLoad(box.box._id));
                store.dispatch(getNoteBoxTransactions({}));
                if (box.boxes?.docs.length > 0) store.dispatch(getBoxTransactionsNoLoad(box.filter));
            });

            socket.on("delete_note", data => {
                const { box } = store.getState();
                if (data.box?._id === box.box?._id) store.dispatch(getBoxByIdNoLoad(box.box._id));
                store.dispatch(getNoteBoxTransactions({}));
                if (box.boxes?.docs.length > 0) store.dispatch(getBoxTransactionsNoLoad(box.filter));
            });

            socket.on("update_box", data => {
                const { box, bills, transactions } = store.getState();
                if (data.box?._id === box.box?._id) store.dispatch(getBoxByIdNoLoad(box.box._id));
                if (transactions.transactions?.docs.length > 0) store.dispatch(getTransactionsNoLoad(transactions.filters));
                if (bills.bills?.docs.length > 0) store.dispatch(getBillsNoLoad(bills.filters));
                if (box.boxes?.docs.length > 0) store.dispatch(getBoxTransactionsNoLoad(box.filter));
            });

            socket.on("switch_box", data => {
                const { box } = store.getState();
                if (data.box?._id === box.box?._id) store.dispatch(getBoxByIdNoLoad(box.box._id));
                if (box.boxes?.docs.length > 0) store.dispatch(getBoxTransactionsNoLoad(box.filter));
            });

            socket.on("undo_crypto_box", data => {
                const { cryptoBox, cryptoBill, cryptoTransaction } = store.getState();
                if (data.box?._id === cryptoBox.box?._id) store.dispatch(getCryptoBoxByIdNoLoad(cryptoBox.box._id));
                if (cryptoTransaction.cryptoTransactions?.docs.length > 0) store.dispatch(getCryptoTransactionsNoLoad(cryptoTransaction.filters));
                if (cryptoBill.cryptoBills?.docs.length > 0) store.dispatch(getCryptoBillsNoLoad(cryptoBill.filters));
                if (cryptoBox.boxes?.docs.length > 0) store.dispatch(getCryptoBoxTransactionsNoLoad(cryptoBox.filter));
            });

            socket.on("add_crypto_note", data => {
                const { cryptoBox } = store.getState();
                if (data.box?._id === cryptoBox.box?._id) store.dispatch(getCryptoBoxByIdNoLoad(cryptoBox.box._id));
                store.dispatch(getCryptoNoteBoxTransactions({}));
                if (cryptoBox.boxes?.docs.length > 0) store.dispatch(getCryptoBoxTransactionsNoLoad(cryptoBox.filter));
            });

            socket.on("delete_crypto_note", data => {
                const { cryptoBox } = store.getState();
                if (data.box?._id === cryptoBox.box?._id) store.dispatch(getCryptoBoxByIdNoLoad(cryptoBox.box._id));
                store.dispatch(getCryptoNoteBoxTransactions({}));
                if (cryptoBox.boxes?.docs.length > 0) store.dispatch(getCryptoBoxTransactionsNoLoad(cryptoBox.filter));
            });

            socket.on("update_crypto_box", data => {
                const { cryptoBox, cryptoBill, cryptoTransaction } = store.getState();
                if (data.box?._id === cryptoBox.box?._id) store.dispatch(getCryptoBoxByIdNoLoad(cryptoBox.box._id));
                if (cryptoTransaction.cryptoTransactions?.docs.length > 0) store.dispatch(getCryptoTransactionsNoLoad(cryptoTransaction.filters));
                if (cryptoBill.cryptoBills?.docs.length > 0) store.dispatch(getCryptoBillsNoLoad(cryptoBill.filters));
                if (cryptoBox.boxes?.docs.length > 0) store.dispatch(getCryptoBoxTransactionsNoLoad(cryptoBox.filter));
            });

            socket.on("switch_crypto_box", data => {
                const { cryptoBox } = store.getState();
                if (data.box?._id === cryptoBox.box?._id) store.dispatch(getCryptoBoxByIdNoLoad(cryptoBox.box._id));
                if (cryptoBox.boxes?.docs.length > 0) store.dispatch(getCryptoBoxTransactionsNoLoad(cryptoBox.filter));
            });

            // Nhóm Bill
            socket.on("create_bill", data => {
                const { box, bills, transactions } = store.getState();
                if (data.box?._id === box.box._id) store.dispatch(getBoxByIdNoLoad(box.box._id));
                if (bills.bill && (bills.bill?._id === data.buyerBill?._id || bills.bill?._id === data.sellerBill?._id)) {
                    store.dispatch(getBillByIdNoLoad(bills.bill._id));
                }
                if (bills.bills?.docs.length > 0) store.dispatch(getBillsNoLoad(bills.filters));
                if (transactions.transactions?.docs.length > 0) store.dispatch(getTransactionsNoLoad(transactions.filters));
            });

            socket.on("confirm_bill", data => {
                const { box, bills } = store.getState();
                if (data.box?._id === box.box._id) store.dispatch(getBoxByIdNoLoad(box.box._id));
                if (bills.bill?._id === data.bill?._id) store.dispatch(getBillByIdNoLoad(bills.bill._id));
                refreshTransactionData();
                refreshWorkdayData();
                if (bills.bills?.docs.length > 0) store.dispatch(getBillsNoLoad(bills.filters));
            });

            socket.on("cancel_bill", data => {
                const { box, bills, transactions } = store.getState();
                if (data.box?._id === box.box._id) store.dispatch(getBoxByIdNoLoad(box.box._id));
                if (bills.bill?._id === data.bill?._id) store.dispatch(getBillByIdNoLoad(bills.bill._id));
                if (bills.bills?.docs.length > 0) store.dispatch(getBillsNoLoad(bills.filters));
                if (transactions.transactions?.docs.length > 0) store.dispatch(getTransactionsNoLoad(transactions.filters));
            });

            socket.on("switch_bill", data => {
                const { box, bills } = store.getState();
                if (data.bill?.boxId === box.box._id) store.dispatch(getBoxByIdNoLoad(box.box._id));
                if (bills.bill?._id === data.bill?._id) store.dispatch(getBillByIdNoLoad(bills.bill._id));
                if (bills.bills?.docs.length > 0) store.dispatch(getBillsNoLoad(bills.filters));
            });

            // Nhóm Crypto Bill
            socket.on("create_crypto_bill", data => {
                const { cryptoBox, cryptoBill, cryptoTransaction } = store.getState();
                if (data.box?._id === cryptoBox.box?._id) store.dispatch(getCryptoBoxByIdNoLoad(cryptoBox.box._id));
                if (
                    cryptoBill.cryptoBill &&
                    (cryptoBill.cryptoBill?._id === data.buyerCryptoBill?._id || cryptoBill.cryptoBill?._id === data.sellerCryptoBill?._id)
                ) {
                    store.dispatch(getCryptoBillByIdNoLoad(cryptoBill.cryptoBill._id));
                }
                if (cryptoBill.cryptoBills?.docs.length > 0) store.dispatch(getCryptoBillsNoLoad(cryptoBill.filters));
                if (cryptoTransaction.cryptoTransactions?.docs.length > 0) store.dispatch(getCryptoTransactionsNoLoad(cryptoTransaction.filters));
            });

            socket.on("confirm_crypto_bill", data => {
                const { cryptoBox, cryptoBill } = store.getState();
                if (data.box?._id === cryptoBox.box?._id) store.dispatch(getCryptoBoxByIdNoLoad(cryptoBox.box._id));
                if (
                    cryptoBill.cryptoBill &&
                    (cryptoBill.cryptoBill?._id === data.buyerCryptoBill?._id || cryptoBill.cryptoBill?._id === data.sellerCryptoBill?._id)
                ) {
                    store.dispatch(getCryptoBillByIdNoLoad(cryptoBill.cryptoBill._id));
                }
                refreshCryptoTransactionData();
                if (cryptoBill.cryptoBills?.docs.length > 0) store.dispatch(getCryptoBillsNoLoad(cryptoBill.filters));
            });

            socket.on("cancel_crypto_bill", data => {
                const { cryptoBox, cryptoBill, cryptoTransaction } = store.getState();
                if (data.box?._id === cryptoBox.box?._id) store.dispatch(getCryptoBoxByIdNoLoad(cryptoBox.box._id));
                if (
                    cryptoBill.cryptoBill &&
                    (cryptoBill.cryptoBill?._id === data.buyerCryptoBill?._id || cryptoBill.cryptoBill?._id === data.sellerCryptoBill?._id)
                ) {
                    store.dispatch(getCryptoBillByIdNoLoad(cryptoBill.cryptoBill._id));
                }
                if (cryptoBill.cryptoBills?.docs.length > 0) store.dispatch(getCryptoBillsNoLoad(cryptoBill.filters));
                if (cryptoTransaction.cryptoTransactions?.docs.length > 0) store.dispatch(getCryptoTransactionsNoLoad(cryptoTransaction.filters));
            });

            socket.on("switch_crypto_bill", data => {
                const { cryptoBox, cryptoBill } = store.getState();
                if (data.box?._id === cryptoBox.box?._id) store.dispatch(getCryptoBoxByIdNoLoad(cryptoBox.box._id));
                if (
                    cryptoBill.cryptoBill &&
                    (cryptoBill.cryptoBill?._id === data.buyerCryptoBill?._id || cryptoBill.cryptoBill?._id === data.sellerCryptoBill?._id)
                ) {
                    store.dispatch(getCryptoBillByIdNoLoad(cryptoBill.cryptoBill._id));
                }
                refreshCryptoTransactionData();
                if (cryptoBill.cryptoBills?.docs.length > 0) store.dispatch(getCryptoBillsNoLoad(cryptoBill.filters));
            });

            // Nhóm Workday & Handover
            socket.on("workday", refreshWorkdayData);
            socket.on("create-handover", () => {
                refreshWorkdayData();
            });

            // Nhóm khác
            socket.on("quick_answer", async () => {
                refreshQuickAnswerData();
            });
        }

        // --- 2. Đóng socket khi người dùng logout ---
        if (logout.match(action)) {
            if (socket) {
                closeSocket();
                socket = null;
            }
        }

        // Cho action đi tiếp đến các middleware khác và reducer
        return next(action);
    };
};

export default socketMiddleware();
