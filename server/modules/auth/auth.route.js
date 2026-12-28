const express = require("express");
const { authController } = require("../index.controller");
const validate = require("../../middlewares/validate");
const authenticateToken = require("../../middlewares/authenticateToken");
const { loginValidator, changePasswordValidator } = require("./auth.validator");

const router = express.Router();

router.post("/login", loginValidator, validate, authController.login);
router.post("/verify-token", authenticateToken, authController.getMyProfile);
router.post("/change-password", authenticateToken, changePasswordValidator, validate, authController.changePassword);

module.exports = router;
