const { query } = require("express-validator");

const dateQueryValidator = [
    query("day")
        .optional({ checkFalsy: true })
        .isInt({ min: 1, max: 31 })
        .withMessage("Ngày không hợp lệ."),
    query("month")
        .optional({ checkFalsy: true })
        .isInt({ min: 1, max: 12 })
        .withMessage("Tháng không hợp lệ."),
    query("year")
        .optional({ checkFalsy: true })
        .isInt({ min: 2020, max: 2099 })
        .withMessage("Năm không hợp lệ."),
];

const staffDateQueryValidator = [
    ...dateQueryValidator, // Kế thừa các quy tắc ở trên
    query("staffId")
        .notEmpty()
        .withMessage("staffId là bắt buộc.")
        .isMongoId()
        .withMessage("staffId không hợp lệ."),
];

module.exports = {
    dateQueryValidator,
    staffDateQueryValidator,
};
