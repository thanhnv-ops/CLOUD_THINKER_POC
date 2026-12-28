const { handoverService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

const getHandoverByStaff = catchAsync(async (req, res) => {
    const handovers = await handoverService.getPendingHandoversForStaff(
        req.user.id
    );
    res.status(200).json({
        message: "Lấy danh sách bàn giao thành công",
        data: handovers,
    });
});

const createHandover = catchAsync(async (req, res) => {
    const handover = await handoverService.createHandover(req.user, req.body);
    res.status(201).json({
        message: "Tạo bàn giao thành công",
        data: handover,
    });
});

const confirmHandover = catchAsync(async (req, res) => {
    const handover = await handoverService.confirmHandover(
        req.user,
        req.params.id
    );
    res.status(200).json({
        message: "Xác nhận bàn giao thành công",
        data: handover,
    });
});

const updateHandover = catchAsync(async (req, res) => {
    const handover = await handoverService.updateHandover(
        req.user,
        req.params.id,
        req.body
    );
    res.status(200).json({
        message: "Cập nhật bàn giao thành công",
        data: handover,
    });
});

const cancelHandover = catchAsync(async (req, res) => {
    const handover = await handoverService.cancelHandover(
        req.user,
        req.params.id
    );
    res.status(200).json({
        message: "Hủy bàn giao thành công",
        data: handover,
    });
});

const rollbackHandover = catchAsync(async (req, res) => {
    const handover = await handoverService.rollbackHandover(
        req.user,
        req.params.id
    );
    res.status(200).json({
        message: "Hoàn tác bàn giao thành công",
        data: handover,
    });
});

module.exports = {
    getHandoverByStaff,
    createHandover,
    confirmHandover,
    updateHandover,
    cancelHandover,
    rollbackHandover,
};
