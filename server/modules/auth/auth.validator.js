const { body } = require("express-validator");

const loginValidator = [body("email").isEmail().withMessage("Email không hợp lệ"), body("password").notEmpty().withMessage("Chưa nhập mật khẩu")];

const changePasswordValidator = [
    body("oldPassword").notEmpty().withMessage("Chưa nhập mật khẩu cũ"),
    body("newPassword").isLength({ min: 8 }).withMessage("Mật khẩu mới phải có ít nhất 8 ký tự"),
];

module.exports = {
    loginValidator,
    changePasswordValidator,
};
