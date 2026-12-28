const { body, param } = require("express-validator");
const Crypto = require("./crypto.model");

const createCryptoValidator = [
    body("platform").trim().notEmpty().withMessage("Platform là bắt buộc."),
    body("wallet")
        .trim()
        .notEmpty()
        .withMessage("Địa chỉ ví là bắt buộc.")
        .custom(async (value, { req }) => {
            const existingCrypto = await Crypto.findOne({
                platform: req.body.platform,
                wallet: value,
            });
            if (existingCrypto) {
                return Promise.reject(
                    "Ví crypto này đã tồn tại cho nền tảng đã chọn."
                );
            }
        }),
];

const updateCryptoValidator = [
    param("id").isMongoId().withMessage("ID không hợp lệ."),
    body("platform")
        .optional({ checkFalsy: true })
        .trim()
        .notEmpty()
        .withMessage("Platform không được để trống."),
    body("wallet")
        .optional({ checkFalsy: true })
        .trim()
        .notEmpty()
        .withMessage("Địa chỉ ví không được để trống."),
];

const cryptoIdParamValidator = [
    param("id").isMongoId().withMessage("ID không hợp lệ."),
];

module.exports = {
    createCryptoValidator,
    updateCryptoValidator,
    cryptoIdParamValidator,
};
