const { body, param } = require("express-validator");

const createHandoverValidator = [
    body("amount")
        .notEmpty()
        .withMessage("Số tiền là bắt buộc.")
        .isNumeric()
        .withMessage("Số tiền phải là một số."),
    body("stkId")
        .notEmpty()
        .withMessage("Tài khoản ngân hàng (stkId) là bắt buộc.")
        .isMongoId()
        .withMessage("stkId không hợp lệ."),
    body("handoverType")
        .notEmpty()
        .withMessage("Loại bàn giao là bắt buộc.")
        .isIn(["start", "active", "end"])
        .withMessage("Loại bàn giao không hợp lệ."),
    // fromShiftId chỉ bắt buộc khi handoverType là 'active' hoặc 'end'
    body("fromShiftId")
        .if(body("handoverType").isIn(["active", "end"]))
        .notEmpty()
        .withMessage("Ca bàn giao (fromShiftId) là bắt buộc.")
        .isMongoId()
        .withMessage("fromShiftId không hợp lệ."),
];

const updateHandoverValidator = [
    param("id").isMongoId().withMessage("ID bàn giao không hợp lệ."),
    body("amount")
        .optional({ checkFalsy: true })
        .isNumeric()
        .withMessage("Số tiền phải là một số."),
    body("stkId")
        .optional({ checkFalsy: true })
        .isMongoId()
        .withMessage("stkId không hợp lệ."),
];

const handoverIdParamValidator = [
    param("id").isMongoId().withMessage("ID bàn giao không hợp lệ."),
];

module.exports = {
    createHandoverValidator,
    updateHandoverValidator,
    handoverIdParamValidator,
};
