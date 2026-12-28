const { query, param } = require("express-validator");

const getLogsValidator = [
    query("page")
        .optional({ checkFalsy: true })
        .isInt({ min: 1 })
        .withMessage("Page phải là số nguyên dương."),
    query("limit")
        .optional({ checkFalsy: true })
        .isInt({ min: 1, max: 200 })
        .withMessage("Limit phải trong khoảng 1-200."),
    query("userId")
        .optional({ checkFalsy: true })
        .isArray()
        .withMessage("userId phải là một mảng."),
    query("userId.*")
        .optional({ checkFalsy: true })
        .isMongoId()
        .withMessage("Mỗi userId phải là một MongoID hợp lệ."),
    query("actions")
        .optional({ checkFalsy: true })
        .isArray()
        .withMessage("actions phải là một mảng."),
    query("actions.*")
        .optional({ checkFalsy: true })
        .isString()
        .withMessage("Mỗi action phải là một chuỗi."),
    query("startDate")
        .optional({ checkFalsy: true })
        .isISO8601()
        .toDate()
        .withMessage("startDate không hợp lệ."),
    query("endDate")
        .optional({ checkFalsy: true })
        .isISO8601()
        .toDate()
        .withMessage("endDate không hợp lệ."),
    query("messengerId")
        .optional({ checkFalsy: true })
        .isString()
        .withMessage("messengerId phải là chuỗi."),
];

const messengerIdParamValidator = [
    param("messengerId").notEmpty().withMessage("Messenger ID là bắt buộc."),
];

module.exports = {
    getLogsValidator,
    messengerIdParamValidator,
};
