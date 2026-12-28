const { body, param, query } = require("express-validator");
const Tag = require("./tag.model");

const createTagValidator = [
    body("name").trim().notEmpty().withMessage("Tên tag là bắt buộc."),
    body("slug")
        .trim()
        .notEmpty()
        .withMessage("Slug là bắt buộc.")
        .isLowercase()
        .withMessage("Slug phải là chữ thường.")
        .custom(async (slug) => {
            const tag = await Tag.findOne({ slug });
            if (tag) {
                return Promise.reject("Slug đã tồn tại.");
            }
        }),
    body("color")
        .notEmpty()
        .withMessage("Màu sắc là bắt buộc.")
        .isIn([
            "primary",
            "secondary",
            "success",
            "info",
            "warning",
            "danger",
            "focus",
            "alternate",
            "dark",
        ])
        .withMessage("Màu sắc không hợp lệ."),
];

const updateTagValidator = [
    param("id").isMongoId().withMessage("ID của tag không hợp lệ."),
    body("name").optional({ checkFalsy: true }).trim().notEmpty(),
    body("slug")
        .optional({ checkFalsy: true })
        .trim()
        .notEmpty()
        .isLowercase()
        .custom(async (slug, { req }) => {
            const tag = await Tag.findOne({
                slug,
                _id: { $ne: req.params.id },
            });
            if (tag) {
                return Promise.reject("Slug đã tồn tại.");
            }
        }),
    body("color")
        .optional({ checkFalsy: true })
        .isIn([
            "primary",
            "secondary",
            "success",
            "info",
            "warning",
            "danger",
            "focus",
            "alternate",
            "dark",
        ]),
    body("isOn").optional({ checkFalsy: true }).isBoolean(),
];

const tagIdParamValidator = [
    param("id").isMongoId().withMessage("ID của tag không hợp lệ."),
];

const queryTagsValidator = [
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
    createTagValidator,
    updateTagValidator,
    tagIdParamValidator,
    queryTagsValidator,
};
