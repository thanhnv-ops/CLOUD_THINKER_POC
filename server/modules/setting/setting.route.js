// src/modules/settings/setting.routes.js
const express = require("express");
const { settingController } = require("../index.controller");
const {
    updateSettingsValidator,
    toggleFeeValidator,
    gdtgAccountValidator,
    editGdtgAccountValidator,
} = require("./setting.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

// Route public, chỉ cần đăng nhập
router.get("/all", auth, settingController.getSettings);

// Các route bên dưới yêu cầu quyền admin
router.use(auth, isAdmin);

router
    .route("/")
    .get(settingController.getPublicSettings)
    .patch(updateSettingsValidator, validate, settingController.updateSettings);

router.patch(
    "/toggle-fee",
    toggleFeeValidator,
    validate,
    settingController.toggleFeeSetting
);
router.patch(
    "/toggle-crypto-fee",
    toggleFeeValidator,
    validate,
    settingController.toggleCryptoFeeSetting
);

// CRUD cho tài khoản GDTG
router.post(
    "/add-account",
    // gdtgAccountValidator,
    // validate,
    settingController.addGDTGAccount
);
router.post(
    "/remove-account",
    // gdtgAccountValidator,
    // validate,
    settingController.removeGDTGAccount
);

router.patch(
    "/gdtg-accounts/:id",
    editGdtgAccountValidator,
    validate,
    settingController.editGDTGAccount
);

module.exports = router;
