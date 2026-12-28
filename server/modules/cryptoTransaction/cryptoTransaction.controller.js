const { cryptoTransactionService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

const getCryptoTransactions = catchAsync(async (req, res) => {
    const result = await cryptoTransactionService.queryCryptoTransactions(
        req.query
    );
    res.status(200).json({
        message: "Lấy danh sách giao dịch thành công",
        data: result,
    });
});

const getById = catchAsync(async (req, res) => {
    const cryptoTransaction =
        await cryptoTransactionService.getCryptoTransactionById(req.params.id);
    res.status(200).json({
        message: "Lấy chi tiết giao dịch thành công",
        data: cryptoTransaction,
    });
});

const createCryptoTransaction = catchAsync(async (req, res) => {
    const { cryptoTransaction, box } =
        await cryptoTransactionService.createCryptoTransaction(
            req.user,
            req.body,
            req
        );
    res.status(201).json({
        message: "Tạo giao dịch thành công",
        cryptoTransaction,
        box,
    });
});

const updateCryptoTransaction = catchAsync(async (req, res) => {
    const cryptoTransaction =
        await cryptoTransactionService.updateCryptoTransactionById(
            req.user,
            req.params.id,
            req.body,
            req
        );
    res.status(200).json({
        message: "Cập nhật giao dịch thành công",
        data: cryptoTransaction,
    });
});

const confirmCryptoTransaction = catchAsync(async (req, res) => {
    const cryptoTransaction =
        await cryptoTransactionService.confirmCryptoTransaction(
            req.user,
            req.params.id,
            req
        );
    res.status(200).json({
        message: "Xác nhận giao dịch thành công",
        data: cryptoTransaction,
    });
});

const cancelCryptoTransaction = catchAsync(async (req, res) => {
    const cryptoTransaction =
        await cryptoTransactionService.cancelCryptoTransaction(
            req.user,
            req.params.id,
            req
        );
    res.status(200).json({
        message: "Hủy giao dịch thành công",
        data: cryptoTransaction,
    });
});

async function exportCryptoExcel(req, res) {
    try {
        await cryptoTransactionService.exportCryptoToExcelStream(res, req.query);
    } catch (err) {
        console.error(err);
        if (!res.headersSent) {
            res.status(500).json({
                error: "Export crypto transactions failed",
                detail: err.message,
            });
        } else {
            res.end();
        }
    }
}

module.exports = {
    getCryptoTransactions,
    getById,
    createCryptoTransaction,
    updateCryptoTransaction,
    confirmCryptoTransaction,
    cancelCryptoTransaction,
    exportCryptoExcel,
};
