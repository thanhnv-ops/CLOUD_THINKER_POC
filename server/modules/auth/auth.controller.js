const catchAsync = require("../../utils/catchAsync");
const { authService } = require("../index.service");

const login = catchAsync(async (req, res) => {
    const { email, password } = req.body;
    const accessToken = await authService.login(email, password, req);
    res.json({
        message: "Đăng nhập thành công",
        token: accessToken,
    });
});

// Đổi tên hàm cho rõ nghĩa
const getMyProfile = catchAsync(async (req, res) => {
    // req.user.id được inject từ middleware xác thực token
    const result = await authService.getUserProfile(req.user.id);
    res.json({
        message: "Lấy thông tin thành công",
        ...result,
    });
});

const changePassword = catchAsync(async (req, res) => {
    const { oldPassword, newPassword } = req.body;
    await authService.changePassword(req.user.id, oldPassword, newPassword);
    res.status(200).json({ message: "Đổi mật khẩu thành công." });
});

module.exports = {
    login,
    getMyProfile,
    changePassword,
};
