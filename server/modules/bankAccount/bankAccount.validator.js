// src/modules/bankAccounts/bankAccount.validator.js
const { body, param } = require("express-validator");

const createBankAccountValidator = [
    body("bankId")
        .notEmpty()
        .withMessage("Bank ID là bắt buộc.")
        .isMongoId()
        .withMessage("Bank ID không hợp lệ."),
    body("bankAccount").notEmpty().withMessage("Số tài khoản là bắt buộc."),
    body("bankAccountName")
        .notEmpty()
        .withMessage("Tên chủ tài khoản là bắt buộc."),
];

const updateBankAccountValidator = [
    param("id").isMongoId().withMessage("ID tài khoản không hợp lệ."),
    body("bankId")
        .notEmpty()
        .withMessage("Bank ID là bắt buộc.")
        .isMongoId()
        .withMessage("Bank ID không hợp lệ."),
    body("bankAccount").notEmpty().withMessage("Số tài khoản là bắt buộc."),
    body("bankAccountName")
        .notEmpty()
        .withMessage("Tên chủ tài khoản là bắt buộc."),
];

module.exports = {
    createBankAccountValidator,
    updateBankAccountValidator,
};
