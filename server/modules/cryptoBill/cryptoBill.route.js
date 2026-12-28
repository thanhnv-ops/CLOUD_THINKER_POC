const express = require("express");
const { cryptoBillController } = require("../index.controller");
const {
    getCryptoBillsValidator,
    createCryptoBillValidator,
    updateCryptoBillValidator, // Import validator cho việc cập nhật
    cryptoBillIdParamValidator, // Đổi tên cho rõ nghĩa hơn
} = require("./cryptoBill.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

// Áp dụng middleware xác thực cho tất cả các route trong module này
router.use(auth);

// --- Các route cho collection (/cryptoBills) ---
router
    .route("/")
    .get(getCryptoBillsValidator, validate, cryptoBillController.getCryptoBills)
    .post(
        createCryptoBillValidator,
        validate,
        cryptoBillController.createCryptoBill
    );
router.get(
    "/crypto-bill.xlsx",
    isAdmin,
    getCryptoBillsValidator,
    validate,
    (req, res, next) => {
        res.set("Content-Encoding", "identity");
        next();
    },
    cryptoBillController.exportCryptoBillsExcel
);

// --- Các route cho một tài nguyên cụ thể (/cryptoBills/:id) ---
router
    .route("/:id")
    .get(cryptoBillIdParamValidator, validate, cryptoBillController.getById)
    .patch(
        // SỬ DỤNG PATCH ĐỂ CẬP NHẬT
        cryptoBillIdParamValidator, // Kiểm tra ID trong URL
        updateCryptoBillValidator, // Kiểm tra dữ liệu trong body (nếu có)
        validate, // Xử lý kết quả validation
        cryptoBillController.updateCryptoBill
    );

// --- Các route hành động (actions) trên một tài nguyên cụ thể ---
// Sử dụng PATCH vì các hành động này đều làm thay đổi trạng thái của cryptoBill
router.patch(
    "/:id/confirm",
    cryptoBillIdParamValidator,
    validate,
    cryptoBillController.confirmCryptoBill
);

router.patch(
    "/:id/cancel",
    cryptoBillIdParamValidator,
    validate,
    cryptoBillController.cancelCryptoBill
);

router.patch(
    "/:id/switch",
    cryptoBillIdParamValidator,
    validate,
    cryptoBillController.switchCryptoBills
);

module.exports = router;
