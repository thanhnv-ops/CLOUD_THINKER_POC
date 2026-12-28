const express = require("express");
const { cryptoFeeController } = require("../index.controller");
const {
    createFeeValidator,
    updateFeeValidator,
    feeIdParamValidator,
} = require("./cryptoFee.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

// Tất cả các route đều yêu cầu đăng nhập
router.use(auth);

// --- Routes cho collection ---
router
    .route("/")
    .get(cryptoFeeController.getFees)
    .post(isAdmin, createFeeValidator, validate, cryptoFeeController.createFee);

// --- Routes cho một tài nguyên cụ thể ---
router
    .route("/:id")
    .get(feeIdParamValidator, validate, cryptoFeeController.getFee)
    .patch(isAdmin, updateFeeValidator, validate, cryptoFeeController.updateFee)
    .delete(
        isAdmin,
        feeIdParamValidator,
        validate,
        cryptoFeeController.deleteFee
    );

module.exports = router;
