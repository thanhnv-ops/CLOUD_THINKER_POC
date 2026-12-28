// src/modules/workdays/workday.validator.js
const { body, query } = require("express-validator");

const getWorkdaysValidator = [
    query("page")
        .optional({ checkFalsy: true })
        .isInt({ min: 1 })
        .withMessage("Page phải là số nguyên dương."),
    query("limit")
        .optional({ checkFalsy: true })
        .isInt({ min: 1, max: 100 })
        .withMessage("Limit phải trong khoảng 1-100."),
    query("status")
        .optional({ checkFalsy: true })
        .isIn(["active", "complete", "lock"])
        .withMessage("Trạng thái không hợp lệ."),
];

const getWorkdayByDateValidator = [
    query("date")
        .notEmpty()
        .withMessage("Ngày là bắt buộc.")
        .matches(/^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[012])\/\d{4}$/)
        .withMessage("Định dạng ngày phải là DD/MM/YYYY."),
];

const startWorkdayValidator = [
    body("staffId")
        .notEmpty()
        .withMessage("ID nhân viên là bắt buộc.")
        .isMongoId()
        .withMessage("ID nhân viên không hợp lệ."),
    body("amount")
        .optional({ checkFalsy: true })
        .isNumeric()
        .withMessage("Số tiền phải là số."),
    body("stkId")
        .if(
            body("amount")
                .exists({ checkFalsy: false })
                .isNumeric({ min: 0.01 })
        )
        .notEmpty()
        .withMessage("STK ID là bắt buộc khi có bàn giao tiền.")
        .isMongoId()
        .withMessage("STK ID không hợp lệ."),
];

const endWorkdayValidator = [
    body("amount")
        .notEmpty()
        .withMessage("Số tiền bàn giao là bắt buộc.")
        .isNumeric()
        .withMessage("Số tiền phải là số."),
    // stkId chỉ bắt buộc nếu số tiền bàn giao lớn hơn 0
    body("stkId")
        .if(body("amount").isFloat({ min: 0.01 }))
        .optional({ checkFalsy: true })
        .isMongoId()
        .withMessage("STK ID không hợp lệ."),
];

module.exports = {
    getWorkdaysValidator,
    getWorkdayByDateValidator,
    startWorkdayValidator,
    endWorkdayValidator,
};
