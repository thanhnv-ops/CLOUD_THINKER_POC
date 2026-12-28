// src/modules/workdays/workday.routes.js
const express = require("express");
const { workdayController } = require("../index.controller");
const {
    getWorkdaysValidator,
    getWorkdayByDateValidator,
    startWorkdayValidator,
    endWorkdayValidator,
} = require("./workday.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

router.use(auth);

// GET /workdays -> Lấy danh sách ngày làm việc (phân trang)
router.get("/", getWorkdaysValidator, validate, workdayController.getWorkdays);

// GET /workdays/by-date?date=DD/MM/YYYY -> Lấy chi tiết một ngày
router.get(
    "/date",
    getWorkdayByDateValidator,
    validate,
    workdayController.getWorkday
);

// POST /workdays/start -> Bắt đầu một ngày làm việc mới (chỉ admin)
router.post(
    "/start",
    isAdmin,
    startWorkdayValidator,
    validate,
    workdayController.startWorkday
);

// POST /workdays/end -> Kết thúc ca làm việc cuối cùng của ngày (nhân viên tự kết thúc)
router.post(
    "/end",
    endWorkdayValidator,
    validate,
    workdayController.endWorkday
);

module.exports = router;
