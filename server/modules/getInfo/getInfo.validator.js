const { body, param } = require("express-validator");

const checkTransactionValidator = [
    param("code")
        .trim()
        .notEmpty()
        .withMessage("Mã giao dịch (code) là bắt buộc."),
];

const getTransactionsByBoxValidator = [
    param("id")
        .trim()
        .notEmpty()
        .withMessage("ID của box (messengerId) là bắt buộc."),
];

const genQrValidator = [
    body("bankCode")
        .notEmpty()
        .withMessage("Mã ngân hàng (bankCode) là bắt buộc."),
    body("amount")
        .notEmpty()
        .withMessage("Số tiền là bắt buộc.")
        .isNumeric()
        .withMessage("Số tiền phải là số."),
    body("content")
        .optional({ checkFalsy: true })
        .withMessage("Nội dung là bắt buộc."),
    body("checkCode")
        .optional({ checkFalsy: true })
        .withMessage("Mã kiểm tra (checkCode) là bắt buộc."),
    body("mode").optional({ checkFalsy: true }),
];

const checkUidValidator = [
    body("link")
        .notEmpty()
        .withMessage("Link Facebook là bắt buộc.")
        .isURL()
        .withMessage("Link không hợp lệ."),
];

module.exports = {
    checkTransactionValidator,
    getTransactionsByBoxValidator,
    genQrValidator,
    checkUidValidator,
};
