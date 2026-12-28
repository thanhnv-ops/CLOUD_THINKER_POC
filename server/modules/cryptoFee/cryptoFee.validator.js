const { body, param } = require("express-validator");
const CryptoFee = require("./cryptoFee.model");

const createFeeValidator = [
    body("min")
        .exists({ checkFalsy: false })
        .withMessage("Giá trị Min là bắt buộc.")
        .isFloat()
        .withMessage("Min phải là một số."),
    body("max")
        .exists({ checkFalsy: false })
        .withMessage("Giá trị Max là bắt buộc.")
        .isFloat()
        .withMessage("Max phải là một số.")
        .custom((value, { req }) => {
            if (Number(value) <= Number(req.body.min)) {
                throw new Error("Max phải lớn hơn Min.");
            }
            return true;
        }),
    body("feeDefault")
        .exists({ checkFalsy: false })
        .withMessage("Phí mặc định là bắt buộc.")
        .isFloat()
        .withMessage("Phí mặc định phải là một số."),

    // Kiểm tra xem khoảng min-max có bị trùng với khoảng đã có không
    body("min").custom(async (value, { req }) => {
        const overlappingFee = await CryptoFee.findOne({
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
    body("min")
        .optional({ nullable: true })
        .isFloat()
        .withMessage("Min phải là một số."),
    body("max")
        .optional({ checkFalsy: true })
        .isFloat()
        .withMessage("Max phải là một số.")
        .custom((value, { req }) => {
            const min = req.body.min || req.docToUpdate.min; // Lấy min mới hoặc min cũ
            if (Number(value) <= Number(min)) {
                throw new Error("Max phải lớn hơn Min.");
            }
            return true;
        }),
    body("feeDefault")
        .optional({ checkFalsy: true })
        .isFloat()
        .withMessage("Phí mặc định phải là một số."),
];

const feeIdParamValidator = [
    param("id").isMongoId().withMessage("ID không hợp lệ."),
];

module.exports = {
    createFeeValidator,
    updateFeeValidator,
    feeIdParamValidator,
};
