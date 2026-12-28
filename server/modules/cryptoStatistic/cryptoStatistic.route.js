const express = require("express");
const { cryptoStatisticController } = require("../index.controller");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

// Tất cả các route trong module này đều yêu cầu người dùng đã đăng nhập
router.use(auth);

router.get("/monthly", isAdmin, cryptoStatisticController.getMonthlyStats);
router.get("/daily", isAdmin, cryptoStatisticController.getDailyStats);
router.get("/balance", isAdmin, cryptoStatisticController.getBalance);

router.get("/staff-monthly", cryptoStatisticController.getStaffMonthlyStats);
router.get("/staff-daily", cryptoStatisticController.getDailyBankStatsByStaff);
router.get(
    "/staff-transaction",
    cryptoStatisticController.getTransactionStatsByStaff
);

router.get(
    "/staff-balance",
    cryptoStatisticController.listActiveBoxAmountByStaff
);
router.get(
    "/staff-kpi-monthly",
    cryptoStatisticController.getStaffShareInMonth
);
router.get("/staff-kpi-daily", cryptoStatisticController.getDailyShareOfStaff);

router.get("/bill", isAdmin, cryptoStatisticController.getStatisticBill);

router.get(
    "/transaction",
    isAdmin,
    cryptoStatisticController.getTotalTransaction
);

router.get("/hourly-stats", isAdmin, cryptoStatisticController.getHourlyStats);
router.get("/daily-stats", isAdmin, cryptoStatisticController.getDaily);
router.get("/monthly-stats", isAdmin, cryptoStatisticController.getMonthly);
router.get("/yearly-stats", isAdmin, cryptoStatisticController.getYearlyStats);

module.exports = router;
