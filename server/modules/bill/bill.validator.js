const { body, param, query } = require("express-validator");

/**
 * Validator cho các route chỉ yêu cầu ID của Bill trong URL param.
 * Dùng cho: getById, confirm, cancel, switch.
 */
const billIdParamValidator = [
    param("id").isMongoId().withMessage("ID của Bill không hợp lệ."),
];

/**
 * Validator cho việc tạo mới một Bill.
 */
const createBillValidator = [
    // --- Trường chính ---
    body("boxId")
        .notEmpty()
        .withMessage("Box ID là bắt buộc.")
        .isMongoId()
        .withMessage("Box ID không hợp lệ."),

    body("buyer")
        .optional({ checkFalsy: true })
        .isObject()
        .withMessage("Thông tin người mua phải là một object."),

    body("seller")
        .optional({ checkFalsy: true })
        .isObject()
        .withMessage("Thông tin người bán phải là một object."),

    // --- Kiểm tra tùy chỉnh: Ít nhất phải có buyer hoặc seller ---
    body().custom((value, { req }) => {
        if (!req.body.buyer && !req.body.seller) {
            throw new Error(
                "Phải cung cấp thông tin người mua hoặc người bán."
            );
        }
        return true;
    }),

    // --- Validation lồng cho object 'buyer' (chỉ chạy nếu 'buyer' tồn tại) ---
    body("buyer.bankCode")
        .if((value, { req }) => {
            return req.body.buyer && typeof req.body.buyer === "object";
        })
        .notEmpty()
        .withMessage("Mã ngân hàng của người mua là bắt buộc."),
    body("buyer.stk")
        .if((value, { req }) => {
            return req.body.buyer && typeof req.body.buyer === "object";
        })
        .notEmpty()
        .withMessage("Số tài khoản của người mua là bắt buộc."),
    body("buyer.content")
        .if((value, { req }) => {
            return req.body.buyer && typeof req.body.buyer === "object";
        })
        .notEmpty()
        .withMessage("Nội dung chuyển khoản của người mua là bắt buộc."),
    body("buyer.amount")
        .if((value, { req }) => {
            return req.body.buyer && typeof req.body.buyer === "object";
        })
        .notEmpty()
        .withMessage("Số tiền của người mua là bắt buộc.")
        .isNumeric()
        .withMessage("Số tiền của người mua phải là số."),
    body("buyer.bonus")
        .optional({ checkFalsy: true })
        .isNumeric()
        .withMessage("Bonus của người mua phải là số."),

    // --- Validation lồng cho object 'seller' (chỉ chạy nếu 'seller' tồn tại) ---
    body("seller.bankCode")
        .if((value, { req }) => {
            return req.body.seller && typeof req.body.seller === "object";
        })
        .notEmpty()
        .withMessage("Mã ngân hàng của người bán là bắt buộc."),
    body("seller.stk")
        .if((value, { req }) => {
            return req.body.seller && typeof req.body.seller === "object";
        })
        .notEmpty()
        .withMessage("Số tài khoản của người bán là bắt buộc."),
    body("seller.content")
        .if((value, { req }) => {
            return req.body.seller && typeof req.body.seller === "object";
        })
        .notEmpty()
        .withMessage("Nội dung chuyển khoản của người bán là bắt buộc."),
    body("seller.amount")
        .if((value, { req }) => {
            return req.body.seller && typeof req.body.seller === "object";
        })
        .notEmpty()
        .withMessage("Số tiền của người bán là bắt buộc.")
        .isNumeric()
        .withMessage("Số tiền của người bán phải là số."),
    body("seller.bonus")
        .optional({ checkFalsy: true })
        .isNumeric()
        .withMessage("Bonus của người bán phải là số."),
];

/**
 * Validator cho việc cập nhật một Bill (PATCH /:id).
 * Logic tương tự như tạo mới nhưng tất cả các trường trong body đều là optional.
 */
const updateBillValidator = [
    // 1. Kiểm tra ID trong URL là bắt buộc
    param("id").isMongoId().withMessage("ID của Bill không hợp lệ."),

    // 2. Các object buyer và seller là tùy chọn.
    // `nullable: true` cho phép gửi giá trị null để xóa.
    body("buyer")
        .optional({ nullable: true })
        .isObject()
        .withMessage("Thông tin người mua phải là một object hoặc null."),
    body("seller")
        .optional({ nullable: true })
        .isObject()
        .withMessage("Thông tin người bán phải là một object hoặc null."),

    // 3. Validation lồng CÓ ĐIỀU KIỆN cho 'buyer'
    // Các quy tắc này CHỈ CHẠY nếu object 'buyer' tồn tại và không phải là null
    body("buyer.bankCode")
        .if((value, { req }) => {
            return req.body.buyer && typeof req.body.buyer === "object";
        })
        .notEmpty()
        .withMessage("Mã ngân hàng của người mua là bắt buộc."),
    body("buyer.stk")
        .if((value, { req }) => {
            return req.body.buyer && typeof req.body.buyer === "object";
        })
        .notEmpty()
        .withMessage("Số tài khoản của người mua là bắt buộc."),
    body("buyer.content")
        .if((value, { req }) => {
            return req.body.buyer && typeof req.body.buyer === "object";
        })
        .trim()
        .notEmpty()
        .withMessage("Nội dung của người mua là bắt buộc."),
    body("buyer.amount")
        .if((value, { req }) => {
            return req.body.buyer && typeof req.body.buyer === "object";
        })
        .notEmpty()
        .withMessage("Số tiền của người mua là bắt buộc.")
        .isNumeric()
        .withMessage("Số tiền của người mua phải là số."),
    body("buyer.bonus")
        .optional({ checkFalsy: true })
        .isNumeric()
        .withMessage("Bonus của người mua phải là số."),

    // 4. Validation lồng CÓ ĐIỀU KIỆN cho 'seller'
    // Các quy tắc này CHỈ CHẠY nếu object 'seller' tồn tại và không phải là null
    body("seller.bankCode")
        .if((value, { req }) => {
            return req.body.seller && typeof req.body.seller === "object";
        })
        .notEmpty()
        .withMessage("Mã ngân hàng của người bán là bắt buộc."),
    body("seller.stk")
        .if((value, { req }) => {
            return req.body.seller && typeof req.body.seller === "object";
        })
        .notEmpty()
        .withMessage("Số tài khoản của người bán là bắt buộc."),
    body("seller.content")
        .if((value, { req }) => {
            return req.body.seller && typeof req.body.seller === "object";
        })
        .trim()
        .notEmpty()
        .withMessage("Nội dung của người bán là bắt buộc."),
    body("seller.amount")
        .if((value, { req }) => {
            return req.body.seller && typeof req.body.seller === "object";
        })
        .notEmpty()
        .withMessage("Số tiền của người bán là bắt buộc.")
        .isNumeric()
        .withMessage("Số tiền của người bán phải là số."),
    body("seller.bonus")
        .optional({ checkFalsy: true })
        .isNumeric()
        .withMessage("Bonus của người bán phải là số."),
];

/**
 * Validator cho các query params khi lấy danh sách Bills.
 */
const getBillsValidator = [
    query("page")
        .optional({ checkFalsy: true })
        .isInt({ min: 1 })
        .withMessage("Page phải là số nguyên dương."),
    query("limit")
        .optional({ checkFalsy: true })
        .isInt({ min: 1, max: 100 })
        .withMessage("Limit phải trong khoảng 1-100."),
    query("minAmount")
        .optional({ checkFalsy: true })
        .isNumeric()
        .withMessage("minAmount phải là số."),
    query("maxAmount")
        .optional({ checkFalsy: true })
        .isNumeric()
        .withMessage("maxAmount phải là số."),
    query("startDate")
        .optional({ checkFalsy: true })
        .isISO8601()
        .withMessage(
            "startDate phải có định dạng ISO8601 (YYYY-MM-DDTHH:mm:ss.sssZ)."
        )
        .toDate(),
    query("endDate")
        .optional({ checkFalsy: true })
        .isISO8601()
        .withMessage(
            "endDate phải có định dạng ISO8601 (YYYY-MM-DDTHH:mm:ss.sssZ)."
        )
        .toDate(),
    query("status")
        .optional({ checkFalsy: true })
        .customSanitizer((value) => (Array.isArray(value) ? value : [value])) // Đảm bảo status luôn là mảng
        .isArray()
        .withMessage("Status phải là một mảng."),
    query("staffId")
        .optional({ checkFalsy: true })
        .customSanitizer((value) => (Array.isArray(value) ? value : [value]))
        .isArray()
        .withMessage("staffId phải là một mảng."),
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

module.exports = {
    billIdParamValidator,
    createBillValidator,
    updateBillValidator,
    getBillsValidator,
};
