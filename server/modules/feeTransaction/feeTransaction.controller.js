const { feeTransactionService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

const getFees = catchAsync(async (req, res) => {
    const fees = await feeTransactionService.queryFees();
    res.status(200).json({
        message: "Lấy danh sách phí thành công",
        data: fees,
    });
});

const getFee = catchAsync(async (req, res) => {
    const fee = await feeTransactionService.getFeeById(req.params.id);
    res.status(200).json({
        message: "Lấy thông tin phí thành công",
        data: fee,
    });
});

const createFee = catchAsync(async (req, res) => {
    const newFee = await feeTransactionService.createFee(req.body);
    res.status(201).json({ message: "Tạo mức phí thành công", data: newFee });
});

const updateFee = catchAsync(async (req, res) => {
    const updatedFee = await feeTransactionService.updateFeeById(
        req.params.id,
        req.body
    );
    res.status(200).json({
        message: "Cập nhật mức phí thành công",
        data: updatedFee,
    });
});

const deleteFee = catchAsync(async (req, res) => {
    const deletedFee = await feeTransactionService.deleteFeeById(req.params.id);
    res.status(200).json({
        message: "Xóa mức phí thành công",
        data: deletedFee,
    });
});

module.exports = {
    getFees,
    getFee,
    createFee,
    updateFee,
    deleteFee,
};
