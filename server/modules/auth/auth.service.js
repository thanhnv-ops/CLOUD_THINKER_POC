// src/services/auth.service.js
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { getPermissions } = require("../../utils/permission");
const ApiError = require("../../utils/ApiError");
const { saveUserLogToQueue } = require("../../utils/logQueue");
const { Staff } = require("../index.model");

const BCRYPT_SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || "10", 10);

/**
 * Đăng nhập người dùng
 * @param {string} email
 * @param {string} password
 * @param {object} req - Đối tượng request gốc để ghi log
 * @returns {Promise<string>} accessToken
 */
const login = async (email, password, req) => {
    const user = await Staff.findOne({ email, status: "active" });
    if (!user) {
        throw new ApiError(401, "Email hoặc mật khẩu không đúng!");
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
        throw new ApiError(401, "Email hoặc mật khẩu không đúng!");
    }

    const accessToken = jwt.sign(
        { id: user._id, is_admin: user.is_admin, name_staff: user.name_staff },
        process.env.ACCESS_TOKEN_SECRET,
        {
            expiresIn: process.env.ACCESS_TOKEN_EXPIRATION || "24h",
        }
    );

    await saveUserLogToQueue(
        user._id,
        user._id,
        "LOGIN",
        `**${user.name_staff}** đã đăng nhập vào hệ thống`,
        req,
        ""
    );

    return accessToken;
};

/**
 * Lấy thông tin chi tiết của người dùng đã xác thực
 * @param {string} userId
 * @returns {Promise<object>} User profile and permissions
 */
const getUserProfile = async (userId) => {
    // Tách các tùy chọn query ra để dễ đọc và tái sử dụng
    const userSelectFields =
        "name_staff email uid_facebook avatar is_admin permission_bank roles phone_staff cccd_staff address_staff birthday_staff gender_staff bankaccount stks";
    const bankSelectFields =
        "bankName bankCode bankAccount bankAccountName binBank name";
    const stkSelectFields = "bankId stk";

    const user = await Staff.findById(userId)
        .select(userSelectFields)
        .populate([
            {
                path: "permission_bank",
                select: "bankName bankCode bankAccount bankAccountName binBank",
            },
            { path: "bankaccount", select: "bankId stk" },
            {
                path: "stks",
                select: stkSelectFields,
                populate: { path: "bankId", select: bankSelectFields },
            },
        ])
        .lean(); // Sử dụng .lean() để tăng tốc độ query khi không cần save

    if (!user) {
        throw new ApiError(404, "Không tìm thấy người dùng");
    }

    // Sửa lỗi tiềm ẩn: Thêm await nếu getPermissions là async
    const permissions = await getPermissions(user._id);

    return { user, permissions };
};

/**
 * Thay đổi mật khẩu người dùng
 * @param {string} userId
 * @param {string} oldPassword
 * @param {string} newPassword
 * @returns {Promise<void>}
 */
const changePassword = async (userId, oldPassword, newPassword) => {
    // Thêm validation cho độ mạnh mật khẩu mới
    if (newPassword.length < 8) {
        throw new ApiError(400, "Mật khẩu mới phải có ít nhất 8 ký tự.");
    }

    const user = await Staff.findById(userId);
    if (!user) {
        throw new ApiError(404, "Người dùng không tồn tại.");
    }

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
        throw new ApiError(400, "Mật khẩu cũ không đúng.");
    }

    user.password = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
    await user.save();
};

module.exports = {
    login,
    getUserProfile,
    changePassword,
};
