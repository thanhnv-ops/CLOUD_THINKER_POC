const express = require("express");
const { webhookController } = require("../index.controller");
const {
    tingeeWebhookValidator,
    authTokenValidator,
} = require("./webhook.validator");
const validate = require("../../middlewares/validate");
const apiKeyAuth = require("../../middlewares/tokenAuth.middleware");

const router = express.Router();

/**
 * Route để nhận webhook từ Tingee.
 * Không yêu cầu đăng nhập, nhưng có logic xác thực chữ ký riêng trong service.
 */
router.post(
    "/tingee",
    tingeeWebhookValidator,
    validate,
    webhookController.tingee
);

/**
 * Route để xác thực token từ một dịch vụ bên ngoài.
 * Không yêu cầu đăng nhập, vì chính nó là một cơ chế xác thực.
 */
router.post(
    "/auth",
    apiKeyAuth,
    authTokenValidator,
    validate,
    webhookController.auth
);

module.exports = router;
