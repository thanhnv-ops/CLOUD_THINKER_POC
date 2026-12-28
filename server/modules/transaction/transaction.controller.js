const { transactionService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

const getTransactions = catchAsync(async (req, res) => {
    const result = await transactionService.queryTransactions(req.query);
    res.status(200).json({
        message: "Lấy danh sách giao dịch thành công",
        data: result,
    });
});

const getById = catchAsync(async (req, res) => {
    const transaction = await transactionService.getTransactionById(
        req.params.id
    );
    res.status(200).json({
        message: "Lấy chi tiết giao dịch thành công",
        data: transaction,
    });
});

const createTransaction = catchAsync(async (req, res) => {
    const { transaction, box } = await transactionService.createTransaction(
        req.user,
        req.body,
        req
    );
    res.status(201).json({
        message: "Tạo giao dịch thành công",
        transaction,
        box,
    });
});

const updateTransaction = catchAsync(async (req, res) => {
    const transaction = await transactionService.updateTransactionById(
        req.user,
        req.params.id,
        req.body,
        req
    );
    res.status(200).json({
        message: "Cập nhật giao dịch thành công",
        transaction: transaction,
    });
});

const confirmTransaction = catchAsync(async (req, res) => {
    const transaction = await transactionService.confirmTransaction(
        req.user,
        req.params.id,
        req
    );
    res.status(200).json({
        message: "Xác nhận giao dịch thành công",
        data: transaction,
    });
});

const cancelTransaction = catchAsync(async (req, res) => {
    const transaction = await transactionService.cancelTransaction(
        req.user,
        req.params.id,
        req
    );
    res.status(200).json({
        message: "Hủy giao dịch thành công",
        data: transaction,
    });
});

async function exportTransactionsExcel(req, res) {
    try {
        await transactionService.exportTransactionsToExcelStream(res, req.query);
    } catch (err) {
        console.error(err);
        if (!res.headersSent) {
            res.status(500).json({
                error: "Export transactions failed",
                detail: err.message,
            });
        } else {
            res.end();
        }
    }
}

module.exports = {
    getTransactions,
    getById,
    createTransaction,
    updateTransaction,
    confirmTransaction,
    cancelTransaction,
    exportTransactionsExcel,
};
