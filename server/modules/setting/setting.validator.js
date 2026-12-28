const { body, param } = require("express-validator");

const updateSettingsValidator = [
    body("lockBox").optional({ checkFalsy: true }).isObject(),
    body("lockBox.numOfDay").optional({ checkFalsy: true }).isInt({ min: 1 }),
    body("lockBox.isOn").optional({ checkFalsy: true }).isBoolean(),
    body("proxy.proxy").optional({ checkFalsy: true }).isString(),
    body("proxy.proxy_auth").optional({ checkFalsy: true }).isString(),
    body("tingee.clientId").optional({ checkFalsy: true }).isString(),
    body("tingee.secretToken").optional({ checkFalsy: true }).isString(),
    body("discord.botToken").optional({ checkFalsy: true }).isString(),
    body("discord.channelId").optional({ checkFalsy: true }).isString(),
    body("discord.channelId2").optional({ checkFalsy: true }).isString(),
    body("uuidFbs").optional({ checkFalsy: true }).isArray(),
    body("uuidFbs.*").isMongoId(),
];

const toggleFeeValidator = [
    body("amount")
        .notEmpty()
        .isNumeric()
        .withMessage("Số tiền là bắt buộc và phải là số."),
];

const gdtgAccountValidator = [
    body("facebookId")
        .notEmpty()
        .isString()
        .withMessage("Facebook ID là bắt buộc."),
];

const editGdtgAccountValidator = [
    param("id").isMongoId().withMessage("ID khách hàng không hợp lệ."),
    body("facebookId").optional({ checkFalsy: true }).isString(),
    body("nameCustomer").optional({ checkFalsy: true }).isString(),
];

module.exports = {
    updateSettingsValidator,
    toggleFeeValidator,
    gdtgAccountValidator,
    editGdtgAccountValidator,
};
