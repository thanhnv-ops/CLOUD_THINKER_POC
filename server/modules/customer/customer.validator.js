const { body, param, query } = require("express-validator");

const getCustomersValidator = [
    query("page")
        .optional({ checkFalsy: true })
        .isInt({ min: 1 })
        .withMessage("Page phải là số nguyên dương."),
    query("limit")
        .optional({ checkFalsy: true })
        .isInt({ min: 1, max: 200 })
        .withMessage("Limit phải trong khoảng 1-200."),
    query("tags")
        .optional({ checkFalsy: true })
        .isArray()
        .withMessage("Tags phải là mảng."),
    query("list")
        .optional({ checkFalsy: true })
        .isIn(["whitelist", "blacklist"])
        .withMessage("List chỉ có thể là whitelist hoặc blacklist."),
    query("sortField")
        .optional({ checkFalsy: true })
        .isString()
        .withMessage("sortField phải là chuỗi."),
];

const customerIdParamValidator = [
    param("id").isMongoId().withMessage("ID của khách hàng không hợp lệ."),
];

const updateCustomerValidator = [
    body("phone").optional({ checkFalsy: true }).isArray(),
    body("description").optional({ checkFalsy: true }).isString(),
    body("internalNotes").optional({ checkFalsy: true }).isArray(),
    body("notes").optional({ checkFalsy: true }).isArray(),
    body("tags").optional({ checkFalsy: true }).isArray(),
    body("whitelist").optional({ checkFalsy: true }).isBoolean(),
    body("blacklist").optional({ checkFalsy: true }).isBoolean(),
];

const updateTagsForMultipleCustomersValidator = [
    body("tags")
        .isArray({ min: 1 })
        .withMessage("Tags là bắt buộc và phải là một mảng."),
    body("facebookIds").notEmpty().withMessage("facebookIds là bắt buộc."),
];

const checkScamValidator = [
    body("facebookId").notEmpty().withMessage("facebookId là bắt buộc."),
];

const checkScamStkValidator = [
    body("stk").notEmpty().withMessage("Số tài khoản là bắt buộc."),
    body("bankCode").notEmpty().withMessage("Mã ngân hàng là bắt buộc."),
];

module.exports = {
    getCustomersValidator,
    customerIdParamValidator,
    updateCustomerValidator,
    updateTagsForMultipleCustomersValidator,
    checkScamValidator,
    checkScamStkValidator,
};
