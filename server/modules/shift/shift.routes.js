// src/modules/shifts/shift.routes.js
const express = require("express");
const { shiftController } = require("../index.controller");
const {
    shiftIdParamValidator,
    startShiftValidator,
    addAdditionalValidator,
    deleteAdditionalValidator,
} = require("./shift.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

// Tất cả các route trong module này đều yêu cầu đăng nhập
router.use(auth);

// GET /shifts/:id -> Lấy chi tiết một ca làm việc
router.get(
    "/:id",
    shiftIdParamValidator,
    validate,
    shiftController.getShiftById
);

// POST /shifts/:id/start-next -> Kết thúc ca :id và bắt đầu ca mới
router.post(
    "/:id/start",
    startShiftValidator,
    validate,
    shiftController.startShift
);

// POST /shifts/:id/additional -> Thêm chi phí phát sinh
router.post(
    "/:id/add-additional",
    shiftIdParamValidator,
    addAdditionalValidator,
    validate,
    shiftController.addAdditional
);

// DELETE /shifts/:id/additional -> Xóa chi phí phát sinh
router.post(
    "/:id/delete-additional",
    shiftIdParamValidator,
    deleteAdditionalValidator,
    validate,
    shiftController.deleteAdditional
);

// POST /shifts/:id/cancel -> Hủy ca làm việc hiện tại
router.post(
    "/:id/cancel",
    shiftIdParamValidator,
    validate,
    shiftController.cancelShift
);

module.exports = router;
