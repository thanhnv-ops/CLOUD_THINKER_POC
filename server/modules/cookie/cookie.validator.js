const { body } = require("express-validator");

const updateCookiesValidator = [
    body("cookieFb1").optional({ checkFalsy: true }).isObject(),
    body("cookieFb2").optional({ checkFalsy: true }).isObject(),
    body("cookieFb3").optional({ checkFalsy: true }).isObject(),
    body("cookieFb4").optional({ checkFalsy: true }).isObject(),
];

module.exports = {
    updateCookiesValidator,
};
