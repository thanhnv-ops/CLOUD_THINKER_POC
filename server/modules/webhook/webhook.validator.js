const { body, header } = require("express-validator");

const tingeeWebhookValidator = [
    // Kiểm tra các trường bắt buộc trong body
    body("content")
        .isString()
        .withMessage('Trường "content" phải là một chuỗi.'),
];

const authTokenValidator = [
    body("token")
        .notEmpty()
        .withMessage("Token là bắt buộc.")
        .isJWT()
        .withMessage("Định dạng token không hợp lệ."),
];

module.exports = {
    tingeeWebhookValidator,
    authTokenValidator,
};
