const { body, param } = require("express-validator");
const { FeeTransaction } = require("../index.model");

const createFeeValidator = [
    body("min")
        .notEmpty()
        .withMessage("Giá trị Min là bắt buộc.")
        .isNumeric()
        .withMessage("Min phải là một số."),
    body("max")
        .notEmpty()
        .withMessage("Giá trị Max là bắt buộc.")
        .isNumeric()
        .withMessage("Max phải là một số.")
        .custom((value, { req }) => {
            if (Number(value) <= Number(req.body.min)) {
                throw new Error("Max phải lớn hơn Min.");
            }
            return true;
        }),
    body("feeDefault")
        .notEmpty()
        .withMessage("Phí mặc định là bắt buộc.")
        .isNumeric()
        .withMessage("Phí mặc định phải là một số."),
    body("feeFlexible").optional({ checkFalsy: true }).isNumeric(),

    // Kiểm tra xem khoảng min-max có bị trùng với khoảng đã có không
    body("min").custom(async (value, { req }) => {
        const overlappingFee = await FeeTransaction.findOne({
            min: { $lt: req.body.max },
            max: { $gt: value },
        });
        if (overlappingFee) {
            return Promise.reject(
                "Khoảng phí này bị trùng lặp với một khoảng phí đã tồn tại."
            );
        }
    }),
];

const updateFeeValidator = [
    param("id").isMongoId().withMessage("ID không hợp lệ."),
    body("min").optional({ checkFalsy: true }).isNumeric(),
    body("max").optional({ checkFalsy: true }).isNumeric(),
    body("feeDefault").optional({ checkFalsy: true }).isNumeric(),
    body("feeFlexible").optional({ checkFalsy: true }).isNumeric(),
];

const feeIdParamValidator = [
    param("id").isMongoId().withMessage("ID không hợp lệ."),
];

module.exports = {
    createFeeValidator,
    updateFeeValidator,
    feeIdParamValidator,
};
