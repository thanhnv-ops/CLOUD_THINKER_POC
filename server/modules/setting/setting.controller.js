const { settingService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

const getSettings = catchAsync(async (req, res) => {
    const setting = await settingService.getSettings(true); // true = get full details
    res.status(200).json({ message: "Lấy cài đặt thành công", data: setting });
});

const getPublicSettings = catchAsync(async (req, res) => {
    const setting = await settingService.getSettings(false); // false = get public details
    res.status(200).json({ message: "Lấy cài đặt thành công", data: setting });
});

const updateSettings = catchAsync(async (req, res) => {
    const setting = await settingService.updateSettings(req.body);
    res.status(200).json({
        message: "Cập nhật cài đặt thành công",
        data: setting,
    });
});

const toggleFeeSetting = catchAsync(async (req, res) => {
    const setting = await settingService.toggleFee(req.body.amount);
    res.status(200).json({
        message: "Thay đổi cài đặt phí thành công",
        data: setting,
    });
});

const toggleCryptoFeeSetting = catchAsync(async (req, res) => {
    const setting = await settingService.toggleCryptoFee(req.body.amount);
    res.status(200).json({
        message: "Thay đổi cài đặt phí crypto thành công",
        data: setting,
    });
});

const addGDTGAccount = catchAsync(async (req, res) => {
    const customer = await settingService.addGdtgAccount(req.body.id);
    res.status(200).json({
        message: "Thêm tài khoản GDTG thành công",
        data: customer,
    });
});

const removeGDTGAccount = catchAsync(async (req, res) => {
    const customer = await settingService.removeGdtgAccount(req.body.id);
    res.status(200).json({
        message: "Xóa tài khoản GDTG thành công",
        data: customer,
    });
});

const editGDTGAccount = catchAsync(async (req, res) => {
    const customer = await settingService.editGdtgAccount(
        req.params.id,
        req.body
    );
    res.status(200).json({
        message: "Chỉnh sửa tài khoản GDTG thành công",
        data: customer,
    });
});

module.exports = {
    getSettings,
    getPublicSettings,
    updateSettings,
    toggleFeeSetting,
    toggleCryptoFeeSetting,
    addGDTGAccount,
    removeGDTGAccount,
    editGDTGAccount,
};
