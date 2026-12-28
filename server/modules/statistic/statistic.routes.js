const express = require("express");
const { statisticController } = require("../index.controller");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

// Tất cả các route trong module này đều yêu cầu người dùng đã đăng nhập
router.use(auth);

router.get("/monthly", isAdmin, statisticController.getMonthlyStats);
router.get("/daily", isAdmin, statisticController.getDailyStats);
router.get("/balance", isAdmin, statisticController.getBalance);

router.get("/staff-monthly", statisticController.getStaffMonthlyStats);
router.get("/staff-daily", statisticController.getDailyBankStatsByStaff);
router.get(
    "/staff-transaction",
    statisticController.getTransactionStatsByStaff
);

router.get("/staff-balance", statisticController.listActiveBoxAmountByStaff);
router.get("/staff-kpi-monthly", statisticController.getStaffShareInMonth);
router.get("/staff-kpi-daily", statisticController.getDailyShareOfStaff);

router.get("/bill", isAdmin, statisticController.getStatisticBill);

router.get("/transaction", isAdmin, statisticController.getTotalTransaction);

router.get("/hourly-stats", isAdmin, statisticController.getHourlyStats);
router.get("/daily-stats", isAdmin, statisticController.getDaily);
router.get("/monthly-stats", isAdmin, statisticController.getMonthly);
router.get("/yearly-stats", isAdmin, statisticController.getYearlyStats);

module.exports = router;
