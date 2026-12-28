const { body, param } = require("express-validator");
const { Staff } = require("../index.model");

// Validator cho việc tạo mới nhân viên
const createStaffValidator = [
    body("name_staff")
        .trim()
        .notEmpty()
        .withMessage("Tên nhân viên là bắt buộc."),

    body("email")
        .isEmail()
        .withMessage("Email không hợp lệ.")
        .normalizeEmail()
        .custom(async (value) => {
            // Kiểm tra xem email đã tồn tại trong DB chưa
            const staff = await Staff.findOne({ email: value });
            if (staff) {
                return Promise.reject("Email đã được sử dụng.");
            }
        }),

    body("password")
        .isLength({ min: 8 })
        .withMessage("Mật khẩu phải có ít nhất 8 ký tự."),

    body("cf_password")
        .notEmpty()
        .withMessage("Xác nhận mật khẩu là bắt buộc.")
        .custom((value, { req }) => {
            if (value !== req.body.password) {
                throw new Error("Mật khẩu xác nhận không khớp.");
            }
            return true;
        }),

    body("phone_staff").notEmpty().withMessage("Số điện thoại là bắt buộc."),

    body("permission_bank")
        .optional({ checkFalsy: true }) // Trường này không bắt buộc
        .isArray()
        .withMessage("permission_bank phải là một mảng."),
];

// Validator cho việc cập nhật thông tin nhân viên (thực hiện bởi admin)
const updateStaffValidator = [
    // Kiểm tra ID từ URL phải là một MongoID hợp lệ
    param("id").isMongoId().withMessage("ID nhân viên không hợp lệ."),

    body("name_staff")
        .optional({ checkFalsy: true })
        .trim()
        .notEmpty()
        .withMessage("Tên nhân viên không được để trống."),

    body("email")
        .optional({ checkFalsy: true })
        .isEmail()
        .withMessage("Email không hợp lệ.")
        .normalizeEmail()
        .custom(async (value, { req }) => {
            // Email có thể được thay đổi, nhưng không được trùng với email của người khác
            const staff = await Staff.findOne({
                email: value,
                _id: { $ne: req.params.id },
            });
            if (staff) {
                return Promise.reject("Email đã được sử dụng.");
            }
        }),

    // Mật khẩu là tùy chọn khi cập nhật
    body("password")
        .optional({ checkFalsy: true })
        .isLength({ min: 8 })
        .withMessage("Mật khẩu phải có ít nhất 8 ký tự."),

    body("cf_password")
        .if(body("password").notEmpty()) // Chỉ chạy validation này nếu 'password' được cung cấp
        .notEmpty()
        .withMessage("Xác nhận mật khẩu là bắt buộc khi đổi mật khẩu.")
        .custom((value, { req }) => {
            if (value !== req.body.password) {
                throw new Error("Mật khẩu xác nhận không khớp.");
            }
            return true;
        }),

    body("phone_staff")
        .optional({ checkFalsy: true })
        .notEmpty()
        .withMessage("Số điện thoại không được để trống."),

    body("permission_bank")
        .optional({ checkFalsy: true })
        .isArray()
        .withMessage("permission_bank phải là một mảng."),
];

// Validator cho việc người dùng tự cập nhật hồ sơ của mình
const updateProfileValidator = [
    body("name_staff").optional({ checkFalsy: true }).trim().notEmpty(),
    body("phone_staff").optional({ checkFalsy: true }).notEmpty(),
    body("address_staff").optional({ checkFalsy: true }).notEmpty(),
    body("birthday_staff").optional({ checkFalsy: true }).notEmpty(),
    body("gender_staff")
        .optional({ checkFalsy: true })
        .isInt({ min: 0, max: 1 }),
    body("cccd_staff").optional({ checkFalsy: true }).notEmpty(),
    body("uid_facebook").optional({ checkFalsy: true }).isString(),
    body("bankId").optional({ checkFalsy: true }).isMongoId(),
    body("stk").optional({ checkFalsy: true }).isString(),
];

module.exports = {
    createStaffValidator,
    updateStaffValidator,
    updateProfileValidator,
};
