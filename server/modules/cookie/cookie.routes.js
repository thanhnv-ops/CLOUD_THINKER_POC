const express = require("express");
const { cookieController } = require("../index.controller");
const { updateCookiesValidator } = require("./cookie.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

router.use(auth);

router
    .route("/")
    .get(cookieController.getCookies)
    .patch(updateCookiesValidator, validate, cookieController.updateCookies);

module.exports = router;
