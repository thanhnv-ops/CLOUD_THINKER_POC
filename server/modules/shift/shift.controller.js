const { shiftService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

const getShiftById = catchAsync(async (req, res) => {
    const shiftData = await shiftService.getShiftDetailById(req.params.id);
    res.status(200).json({
        message: "Lấy thông tin ca làm việc thành công",
        data: shiftData,
    });
});

const startShift = catchAsync(async (req, res) => {
    const { newShift, handover } = await shiftService.startNewShift(
        req.user,
        req.params.id,
        req.body
    );
    res.status(201).json({
        message: "Bắt đầu ca mới thành công",
        data: newShift,
        handover,
    });
});

const addAdditional = catchAsync(async (req, res) => {
    const shift = await shiftService.addAdditionalCost(
        req.user,
        req.params.id,
        req.body
    );
    res.status(201).json({
        message: "Thêm chi phí phát sinh thành công",
        data: shift,
    });
});

const deleteAdditional = catchAsync(async (req, res) => {
    const shift = await shiftService.deleteAdditionalCost(
        req.user,
        req.params.id,
        req.body
    );
    res.status(200).json({
        message: "Xóa chi phí phát sinh thành công",
        data: shift,
    });
});

const cancelShift = catchAsync(async (req, res) => {
    await shiftService.cancelShift(req.user, req.params.id);
    res.status(200).json({ message: "Hủy ca làm việc thành công" });
});

module.exports = {
    getShiftById,
    startShift,
    addAdditional,
    deleteAdditional,
    cancelShift,
};
