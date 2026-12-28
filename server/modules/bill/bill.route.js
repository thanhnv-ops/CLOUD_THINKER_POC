const express = require("express");
const { billController } = require("../index.controller");
const {
    getBillsValidator,
    createBillValidator,
    updateBillValidator, // Import validator cho việc cập nhật
    billIdParamValidator, // Đổi tên cho rõ nghĩa hơn
} = require("./bill.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

// Áp dụng middleware xác thực cho tất cả các route trong module này
router.use(auth);

// --- Các route cho collection (/bills) ---
router
    .route("/")
    .get(getBillsValidator, validate, billController.getBills)
    .post(createBillValidator, validate, billController.createBill);

// --- Các route cho một tài nguyên cụ thể (/bills/:id) ---

router.get(
    "/bill.xlsx",
    isAdmin,
    getBillsValidator,
    validate,
    (req, res, next) => { res.set("Content-Encoding", "identity"); next(); },
    billController.exportBillsExcel
);

router
    .route("/:id")
    .get(billIdParamValidator, validate, billController.getById)
    .patch(
        // SỬ DỤNG PATCH ĐỂ CẬP NHẬT
        billIdParamValidator, // Kiểm tra ID trong URL
        updateBillValidator, // Kiểm tra dữ liệu trong body (nếu có)
        validate, // Xử lý kết quả validation
        billController.updateBill
    );

// --- Các route hành động (actions) trên một tài nguyên cụ thể ---
// Sử dụng PATCH vì các hành động này đều làm thay đổi trạng thái của bill
router.patch(
    "/:id/confirm",
    billIdParamValidator,
    validate,
    billController.confirmBill
);

router.patch(
    "/:id/cancel",
    billIdParamValidator,
    validate,
    billController.cancelBill
);

router.patch(
    "/:id/switch",
    billIdParamValidator,
    validate,
    billController.switchBills
);

module.exports = router;
