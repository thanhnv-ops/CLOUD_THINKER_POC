const express = require("express");
const { userLogController } = require("../index.controller");
const { getLogsValidator } = require("./userLog.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

router.use(auth);

// GET /logs -> Lấy danh sách logs có phân trang và bộ lọc
router.get("/", isAdmin, getLogsValidator, validate, userLogController.getLogs);

// GET /logs/missing-bills -> Route debug, lấy các log của bill đã bị xóa
router.get("/missing-bills", isAdmin, userLogController.getBillLogs);

module.exports = router;
