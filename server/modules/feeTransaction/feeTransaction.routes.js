const express = require("express");
const { feeTransactionController } = require("../index.controller");
const {
    createFeeValidator,
    updateFeeValidator,
    feeIdParamValidator,
} = require("./feeTransaction.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

router.use(auth);

// --- Routes cho collection ---
router
    .route("/")
    .get(feeTransactionController.getFees)
    .post(
        isAdmin,
        createFeeValidator,
        validate,
        feeTransactionController.createFee
    );

// --- Routes cho một tài nguyên cụ thể ---
router
    .route("/:id")
    .get(feeIdParamValidator, validate, feeTransactionController.getFee)
    .patch(
        isAdmin,
        updateFeeValidator,
        validate,
        feeTransactionController.updateFee
    )
    .delete(
        isAdmin,
        feeIdParamValidator,
        validate,
        feeTransactionController.deleteFee
    );

module.exports = router;
