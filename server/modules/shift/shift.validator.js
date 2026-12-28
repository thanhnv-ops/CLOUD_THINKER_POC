const { body, param } = require("express-validator");

const shiftIdParamValidator = [
    param("id").isMongoId().withMessage("ID của ca làm việc không hợp lệ."),
];

const startShiftValidator = [
    body("staffId")
        .notEmpty()
        .withMessage("ID nhân viên mới là bắt buộc.")
        .isMongoId()
        .withMessage("staffId không hợp lệ."),
    body("amount")
        .notEmpty()
        .withMessage("Số tiền bàn giao là bắt buộc.")
        .isNumeric()
        .withMessage("Số tiền phải là số."),
    body("stkId")
        .notEmpty()
        .withMessage("Tài khoản ngân hàng (stkId) là bắt buộc.")
        .isMongoId()
        .withMessage("stkId không hợp lệ."),
];

const addAdditionalValidator = [
    body("amount")
        .notEmpty()
        .withMessage("Số tiền là bắt buộc.")
        .isNumeric({ min: 0.01 })
        .withMessage("Số tiền phải lớn hơn 0."),
    body("costType")
        .notEmpty()
        .isIn(["positive", "negative"])
        .withMessage("Loại chi phí không hợp lệ."),
    body("note").trim().notEmpty().withMessage("Ghi chú là bắt buộc."),
];

const deleteAdditionalValidator = [
    body("additionalId")
        .notEmpty()
        .isMongoId()
        .withMessage("ID của chi phí phát sinh không hợp lệ."),
];

module.exports = {
    shiftIdParamValidator,
    startShiftValidator,
    addAdditionalValidator,
    deleteAdditionalValidator,
};
