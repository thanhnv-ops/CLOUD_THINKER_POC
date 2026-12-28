// src/modules/boxes/box.validator.js
const { body, param, query } = require("express-validator");

/**
 * Validator cho việc lấy danh sách các Box (GET /)
 */
const queryBoxesValidator = [
    query("page")
        .optional({ checkFalsy: true })
        .isInt({ min: 1 })
        .withMessage("Page phải là số nguyên dương."),
    query("limit")
        .optional({ checkFalsy: true })
        .isInt({ min: 1, max: 100 })
        .withMessage("Limit phải trong khoảng 1-100."),
    query("messengerId")
        .optional({ checkFalsy: true })
        .isString()
        .withMessage("messengerId phải là chuỗi."),
    query("tags")
        .optional({ checkFalsy: true })
        .isArray()
        .withMessage("Tags phải là một mảng."),
    query("status")
        .optional({ checkFalsy: true })
        .isArray()
        .withMessage("Status phải là một mảng."),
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
        .withMessage("startDate không hợp lệ."),
    query("endDate")
        .optional({ checkFalsy: true })
        .isISO8601()
        .toDate()
        .withMessage("endDate không hợp lệ."),
    query("hasNotes")
        .optional({ checkFalsy: true })
        .isBoolean()
        .withMessage("hasNotes phải là true hoặc false."),
];

/**
 * Validator cho các route yêu cầu :id của Box trong URL
 */
const boxIdParamValidator = [
    param("id").isMongoId().withMessage("ID của Box không hợp lệ."),
];

/**
 * Validator cho việc cập nhật một Box (PATCH /:id)
 */
const updateBoxValidator = [
    // 2. Kiểm tra các trường trong body (tất cả đều là optional)
    body("name")
        .optional({ checkFalsy: true })
        .trim()
        .notEmpty()
        .withMessage("Tên box không được để trống."),

    body("messengerId")
        .optional({ checkFalsy: true })
        .trim()
        .notEmpty()
        .withMessage("Messenger ID không được để trống."),

    body("isEncrypted")
        .optional()
        .isBoolean()
        .withMessage("Trạng thái mã hóa phải là true hoặc false."),

    body("tags")
        .optional({ checkFalsy: true })
        .isArray()
        .withMessage("Tags phải là một mảng."),
    body("tags.*.value") // Kiểm tra từng phần tử trong mảng tags
        .optional({ checkFalsy: true })
        .isMongoId()
        .withMessage("Mỗi tag ID trong mảng tags phải là MongoID hợp lệ."),

    body("buyerId")
        .optional({ checkFalsy: true }) // Cho phép chuỗi rỗng để gỡ bỏ buyer
        .isString()
        .withMessage("Buyer ID phải là chuỗi."),

    body("sellerId")
        .optional({ checkFalsy: true })
        .isString()
        .withMessage("Seller ID phải là chuỗi.")
        .custom((value, { req }) => {
            // Kiểm tra chéo: buyerId và sellerId không được trùng nhau
            if (value && req.body.buyerId && value === req.body.buyerId) {
                throw new Error("Bên mua và bên bán không được trùng nhau.");
            }
            return true;
        }),

    body("buyerPhone").optional({ checkFalsy: true }).isArray(),
    body("sellerPhone").optional({ checkFalsy: true }).isArray(),

    body("buyerTags")
        .optional({ checkFalsy: true })
        .isArray()
        .withMessage("Buyer tags phải là một mảng."),
    body("buyerTags.*.value")
        .optional({ checkFalsy: true })
        .isMongoId()
        .withMessage("Mỗi tag ID trong mảng buyerTags phải là MongoID hợp lệ."),

    body("sellerTags")
        .optional({ checkFalsy: true })
        .isArray()
        .withMessage("Seller tags phải là một mảng."),
    body("sellerTags.*.value")
        .optional({ checkFalsy: true })
        .isMongoId()
        .withMessage(
            "Mỗi tag ID trong mảng sellerTags phải là MongoID hợp lệ."
        ),

    body("buyerInternalNotes")
        .optional({ checkFalsy: true })
        .isArray()
        .withMessage("buyerInternalNotes phải là một mảng"),

    body("sellerInternalNotes")
        .optional({ checkFalsy: true })
        .isArray()
        .withMessage("sellerInternalNotes phải là một mảng"),
];

/**
 * Validator cho việc thêm/xóa ghi chú
 */
const noteValidator = [
    body("note").trim().notEmpty().withMessage("Nội dung ghi chú là bắt buộc."),
];

/**
 * Validator cho route yêu cầu facebookId trong URL
 */
const facebookIdParamValidator = [
    param("facebookId").notEmpty().withMessage("Facebook ID là bắt buộc."),
];

const draftBoxValidator = [
    body("messengerId")
        .notEmpty()
        .isString()
        .withMessage("Messenger ID là bắt buộc."),
];

module.exports = {
    queryBoxesValidator,
    boxIdParamValidator,
    updateBoxValidator,
    noteValidator,
    facebookIdParamValidator,
    draftBoxValidator,
};
