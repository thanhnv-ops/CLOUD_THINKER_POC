const express = require("express");
const handoverController = require("./handover.controller");
const {
    createHandoverValidator,
    updateHandoverValidator,
    handoverIdParamValidator,
} = require("./handover.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

// Tất cả các route đều yêu cầu đăng nhập
router.use(auth);

// --- Routes cho collection ---
// GET /handovers/staff -> Lấy các bàn giao đang chờ mình xác nhận
router.get("/staff", handoverController.getHandoverByStaff);

// POST /handovers -> Tạo bàn giao mới
router.post(
    "/",
    createHandoverValidator,
    validate,
    handoverController.createHandover
);

// --- Routes cho một tài nguyên cụ thể ---
router
    .route("/:id")
    // PATCH /handovers/:id -> Cập nhật bàn giao (chỉ người gửi)
    .patch(
        updateHandoverValidator,
        validate,
        handoverController.updateHandover
    );

// --- Routes hành động trên một tài nguyên cụ thể ---
// PATCH /handovers/:id/confirm -> Xác nhận bàn giao (chỉ người nhận)
router.patch(
    "/:id/confirm",
    handoverIdParamValidator,
    validate,
    handoverController.confirmHandover
);

// PATCH /handovers/:id/cancel -> Hủy bàn giao (người gửi hoặc nhận)
router.patch(
    "/:id/cancel",
    handoverIdParamValidator,
    validate,
    handoverController.cancelHandover
);

// POST /handovers/:id/rollback -> Hoàn tác bàn giao (chỉ admin)
router.post(
    "/:id/rollback",
    isAdmin,
    handoverIdParamValidator,
    validate,
    handoverController.rollbackHandover
);

module.exports = router;
