const { body, param, query } = require("express-validator");

const createQuickAnswerValidator = [
    body("title").trim().notEmpty().withMessage("Tiêu đề là bắt buộc."),
    body("content").trim().notEmpty().withMessage("Nội dung là bắt buộc."),
];

const updateQuickAnswerValidator = [
    param("id").isMongoId().withMessage("ID không hợp lệ."),
    body("title")
        .optional({ checkFalsy: true })
        .trim()
        .notEmpty()
        .withMessage("Tiêu đề không được để trống."),
    body("content")
        .optional({ checkFalsy: true })
        .trim()
        .notEmpty()
        .withMessage("Nội dung không được để trống."),
];

const quickAnswerIdParamValidator = [
    param("id").isMongoId().withMessage("ID không hợp lệ."),
];

const queryQuickAnswersValidator = [
    query("page")
        .optional({ checkFalsy: true })
        .isInt({ min: 1 })
        .withMessage("Page phải là số nguyên dương."),
    query("limit")
        .optional({ checkFalsy: true })
        .isInt({ min: 1, max: 100 })
        .withMessage("Limit phải trong khoảng 1-100."),
];

module.exports = {
    createQuickAnswerValidator,
    updateQuickAnswerValidator,
    quickAnswerIdParamValidator,
    queryQuickAnswersValidator,
};
