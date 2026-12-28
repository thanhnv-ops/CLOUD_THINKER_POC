// src/modules/transactions/transaction.validator.js
const { body, param, query } = require("express-validator");

/**
 * Validator cho việc lấy danh sách các Giao dịch (GET /)
 */
const queryCryptoTransactionsValidator = [
    query("page")
        .optional({ checkFalsy: true })
        .isInt({ min: 1 })
        .withMessage("Page phải là số nguyên dương."),
    query("limit")
        .optional({ checkFalsy: true })
        .isInt({ min: 1, max: 200 })
        .withMessage("Limit phải trong khoảng 1-200."),

    // Chuẩn hóa các filter có thể là mảng hoặc giá trị đơn
    query("staffId")
        .optional({ checkFalsy: true })
        .customSanitizer((value) => (Array.isArray(value) ? value : [value])),
    query("status")
        .optional({ checkFalsy: true })
        .customSanitizer((value) => (Array.isArray(value) ? value : [value])),
    query("cryptoId")
        .optional({ checkFalsy: true })
        .customSanitizer((value) => (Array.isArray(value) ? value : [value])),

    // Kiểm tra các giá trị trong mảng
    query("staffId.*")
        .optional({ checkFalsy: true })
        .isMongoId()
        .withMessage("Mỗi staffId phải là một MongoID hợp lệ."),
    query("status.*")
        .optional({ checkFalsy: true })
        .isInt()
        .withMessage("Mỗi status phải là một số nguyên."),
    query("cryptoId.*")
        .optional({ checkFalsy: true })
        .isMongoId()
        .withMessage("Mỗi cryptoId phải là một MongoID hợp lệ."),

    query("minAmount")
        .optional({ checkFalsy: true })
        .isFloat({ min: 0 })
        .withMessage("minAmount phải là số."),
    query("maxAmount")
        .optional({ checkFalsy: true })
        .isFloat({ min: 0 })
        .withMessage("maxAmount phải là số."),
    query("startDate")
        .optional({ checkFalsy: true })
        .isISO8601()
        .toDate()
        .withMessage("startDate không hợp lệ (định dạng YYYY-MM-DD)."),
    query("endDate")
        .optional({ checkFalsy: true })
        .isISO8601()
        .toDate()
        .withMessage("endDate không hợp lệ (định dạng YYYY-MM-DD)."),

    query("hasNotes")
        .optional({ checkFalsy: true })
        .isBoolean()
        .withMessage("hasNotes phải là true hoặc false."),
    query("isLocked")
        .optional({ checkFalsy: true })
        .isBoolean()
        .withMessage("isLocked phải là true hoặc false."),
    query("isMissing")
        .optional({ checkFalsy: true })
        .isBoolean()
        .withMessage("isMissing phải là true hoặc false."),
];

/**
 * Validator cho việc tạo mới một Giao dịch (POST /)
 */
const createCryptoTransactionValidator = [
    body("cryptoId")
        .notEmpty()
        .withMessage("cryptoId là bắt buộc.")
        .isMongoId()
        .withMessage("cryptoId không hợp lệ."),
    body("typeBox").trim().notEmpty().withMessage("Loại box là bắt buộc."),
    body("messengerId").notEmpty().withMessage("Messenger ID là bắt buộc."),
    body("typeFee")
        .notEmpty()
        .withMessage("Loại phí là bắt buộc.")
        .isIn(["buyer", "seller", "split", "free"])
        .withMessage("Loại phí không hợp lệ."),
    body("amount")
        .optional({ checkFalsy: true }) // Cho phép giá trị 0
        .isFloat({ min: 0 })
        .withMessage("Số tiền phải là số."),
    body("fee")
        .optional({ checkFalsy: true })
        .isFloat({ min: 0 })
        .withMessage("Phí phải là số."),
    body("bonus")
        .optional({ checkFalsy: true })
        .isFloat({ min: 0 })
        .withMessage("Bonus phải là số."),
    body().custom((value, { req }) => {
        const { amount = 0, bonus = 0 } = req.body;
        if (Number(amount) <= 0 && Number(bonus) <= 0) {
            throw new Error(
                "Số tiền (amount) hoặc thưởng (bonus) phải lớn hơn 0."
            );
        }
        return true;
    }),
    body("isEncrypted").optional({ checkFalsy: true }).isBoolean(),
];

/**
 * Validator cho việc cập nhật một Giao dịch (PATCH /:id)
 */
const updateCryptoTransactionValidator = [
    param("id").isMongoId().withMessage("ID giao dịch không hợp lệ."),

    body("cryptoId")
        .notEmpty()
        .withMessage("cryptoId là bắt buộc.")
        .isMongoId()
        .withMessage("cryptoId không hợp lệ."),
    body("typeBox").trim().notEmpty().withMessage("Loại box là bắt buộc."),
    body("messengerId").notEmpty().withMessage("Messenger ID là bắt buộc."),
    body("typeFee")
        .notEmpty()
        .withMessage("Loại phí là bắt buộc.")
        .isIn(["buyer", "seller", "split", "free"])
        .withMessage("Loại phí không hợp lệ."),
    body("amount")
        .notEmpty()
        .withMessage("Số tiền (amount) là bắt buộc.")
        .isFloat({ min: 0 })
        .withMessage("Số tiền phải là số."),
    body("bonus")
        .notEmpty()
        .withMessage("Bonus là bắt buộc.")
        .isFloat({ min: 0 })
        .withMessage("Bonus phải là số."),
    body("fee")
        .optional({ checkFalsy: true })
        .isFloat({ min: 0 })
        .withMessage("Phí phải là số."), // Fee vẫn có thể là 0
];

/**
 * Validator cho các route chỉ yêu cầu :id của Giao dịch trong URL param
 */
const cryptoTransactionIdParamValidator = [
    param("id").isMongoId().withMessage("ID giao dịch không hợp lệ."),
];

module.exports = {
    queryCryptoTransactionsValidator,
    createCryptoTransactionValidator,
    updateCryptoTransactionValidator,
    cryptoTransactionIdParamValidator,
};
