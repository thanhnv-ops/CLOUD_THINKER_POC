const { body, param } = require("express-validator");
const { Currency } = require("../index.model");

const createCurrencyValidator = [
    body("name")
        .trim()
        .notEmpty()
        .withMessage("Tên tiền tệ là bắt buộc.")
        .custom(async (value) => {
            const existingCurrency = await Currency.findOne({ name: value });
            if (existingCurrency) {
                return Promise.reject("Loại tiền tệ này đã tồn tại.");
            }
        }),
];

const updateCurrencyValidator = [
    param("id").isMongoId().withMessage("ID không hợp lệ."),
    body("name")
        .optional({ checkFalsy: true })
        .trim()
        .notEmpty()
        .withMessage("Tên tiền tệ không được để trống.")
        .custom(async (value, { req }) => {
            const existingCurrency = await Currency.findOne({
                name: value,
                _id: { $ne: req.params.id }, // Tìm tên trùng nhưng loại trừ document hiện tại
            });
            if (existingCurrency) {
                return Promise.reject("Loại tiền tệ này đã tồn tại.");
            }
        }),
];

const currencyIdParamValidator = [
    param("id").isMongoId().withMessage("ID không hợp lệ."),
];

module.exports = {
    createCurrencyValidator,
    updateCurrencyValidator,
    currencyIdParamValidator,
};
