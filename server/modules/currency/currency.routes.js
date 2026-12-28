const express = require("express");
const { currencyController } = require("../index.controller");
const {
    createCurrencyValidator,
    updateCurrencyValidator,
    currencyIdParamValidator,
} = require("./currency.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

// Tất cả các route đều yêu cầu đăng nhập
router.use(auth);

// --- Routes cho collection ---
router
    .route("/")
    // GET /currencies -> Lấy danh sách
    .get(currencyController.getCurrencies)
    // POST /currencies -> Tạo mới (yêu cầu admin)
    .post(
        isAdmin,
        createCurrencyValidator,
        validate,
        currencyController.createCurrency
    );

// --- Routes cho một tài nguyên cụ thể ---
router
    .route("/:id")
    // GET /currencies/:id -> Lấy chi tiết
    .get(currencyIdParamValidator, validate, currencyController.getCurrency)
    // PATCH /currencies/:id -> Cập nhật (yêu cầu admin)
    .patch(
        isAdmin,
        updateCurrencyValidator,
        validate,
        currencyController.updateCurrency
    )
    // DELETE /currencies/:id -> Xóa (yêu cầu admin)
    .delete(
        isAdmin,
        currencyIdParamValidator,
        validate,
        currencyController.deleteCurrency
    );

module.exports = router;
