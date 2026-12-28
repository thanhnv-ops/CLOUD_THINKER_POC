const staffService = require("./staff.service");
const catchAsync = require("../../utils/catchAsync");
const ApiError = require("../../utils/ApiError");
const { Staff } = require("../index.model");

const createAccount = catchAsync(async (req, res) => {
    const newStaff = await staffService.createStaff(req.body);
    res.status(201).json({
        message: "Tạo nhân viên thành công!",
        data: newStaff,
    });
});

const getStaffs = catchAsync(async (req, res) => {
    const staffs = await staffService.queryStaffs(req.query);
    res.status(200).json({
        message: "Lấy danh sách nhân viên thành công",
        data: staffs,
    });
});

const getById = catchAsync(async (req, res) => {
    const staff = await staffService.getStaffById(req.params.id);
    res.status(200).json({
        message: "Lấy thông tin nhân viên thành công",
        data: staff,
    });
});

const updateAccount = catchAsync(async (req, res) => {
    const updatedStaff = await staffService.updateStaffById(
        req.params.id,
        req.body
    );
    res.status(200).json({
        message: "Cập nhật nhân viên thành công!",
        data: updatedStaff,
    });
});

const toggleAccountStatus = catchAsync(async (req, res) => {
    const staff = await staffService.toggleStaffStatus(req.params.id);
    res.status(200).json({
        message: `Đã đổi trạng thái tài khoản thành ${staff.status}`,
        data: staff,
    });
});

const uploadAvatar = catchAsync(async (req, res) => {
    if (!req.file) throw new ApiError(400, "Chưa tải tệp lên");
    const staff = await staffService.updateStaffAvatar(req.user.id, req.file);
    res.status(200).json({
        message: "Cập nhật avatar thành công",
        data: staff,
    });
});

const updateProfile = catchAsync(async (req, res) => {
    const staff = await staffService.updateStaffProfile(req.user.id, req.body);
    res.status(200).json({ message: "Cập nhật hồ sơ thành công", data: staff });
});

const addStk = catchAsync(async (req, res) => {
    const { bankId, stk } = req.body;
    const newStk = await staffService.addStkToStaff(req.user.id, bankId, stk);
    res.status(200).json({ message: "Thêm STK thành công", data: newStk });
});

const removeStk = catchAsync(async (req, res) => {
    const { stkId } = req.params;
    await staffService.removeStkFromStaff(req.user.id, stkId);
    res.status(200).json({ message: "Xóa STK thành công" });
});

// getAllStaffs có thể được gộp vào getStaffs
const getAllStaffs = catchAsync(async (req, res) => {
    const staffs = await Staff.find(); // Hoặc gọi service
    res.status(200).json({
        message: "Lấy tất cả nhân viên thành công",
        data: staffs,
    });
});

module.exports = {
    createAccount,
    getStaffs,
    getById,
    getAllStaffs,
    updateAccount,
    toggleAccountStatus,
    uploadAvatar,
    updateProfile,
    addStk,
    removeStk,
};
