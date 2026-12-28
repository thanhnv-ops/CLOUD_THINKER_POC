const express = require("express");
const { cryptoController } = require("../index.controller");
const {
    createCryptoValidator,
    updateCryptoValidator,
    cryptoIdParamValidator,
} = require("./crypto.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

// Tất cả các route đều yêu cầu đăng nhập
router.use(auth);

// --- Routes cho collection ---
router
    .route("/true")
    // GET /cryptos -> Lấy danh sách
    .get(cryptoController.getTrueCryptos);
router
    .route("/")
    // GET /cryptos -> Lấy danh sách
    .get(cryptoController.getCryptos)
    // POST /cryptos -> Tạo mới (yêu cầu admin)
    .post(
        isAdmin,
        createCryptoValidator,
        validate,
        cryptoController.createCrypto
    );

// --- Routes cho một tài nguyên cụ thể ---
router
    .route("/:id")
    // GET /cryptos/:id -> Lấy chi tiết
    .get(cryptoIdParamValidator, validate, cryptoController.getCrypto)
    // PATCH /cryptos/:id -> Cập nhật (yêu cầu admin)
    .patch(
        isAdmin,
        updateCryptoValidator,
        validate,
        cryptoController.updateCrypto
    )
    // DELETE /cryptos/:id -> Xóa (yêu cầu admin)
    .delete(
        isAdmin,
        cryptoIdParamValidator,
        validate,
        cryptoController.deleteCrypto
    );

router.patch("/:id/toggle", cryptoController.toggleCrypto);

module.exports = router;
