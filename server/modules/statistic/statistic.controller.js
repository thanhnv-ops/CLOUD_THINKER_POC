const { statisticService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

const getMonthlyStats = catchAsync(async (req, res) => {
    const stats = await statisticService.getMonthlyStats(req.query);
    res.status(200).json(stats);
});

const getDailyStats = catchAsync(async (req, res) => {
    const stats = await statisticService.getDailyStats(req.query);
    res.status(200).json(stats);
});

const getBalance = catchAsync(async (req, res) => {
    const balance = await statisticService.getSystemBalance();
    res.status(200).json(balance);
});

const getStaffMonthlyStats = catchAsync(async (req, res) => {
    const stats = await statisticService.getStaffMonthlyStats(
        req.query,
        req.user
    );
    res.status(200).json(stats);
});

const getDailyBankStatsByStaff = catchAsync(async (req, res) => {
    const stats = await statisticService.getStaffDailyBankStats(
        req.query,
        req.user
    );
    res.status(200).json(stats);
});

const getTransactionStatsByStaff = catchAsync(async (req, res) => {
    const stats = await statisticService.getStaffTransactionStats(
        req.query,
        req.user
    );
    res.status(200).json(stats);
});

const getStatisticBill = catchAsync(async (req, res) => {
    const stats = await statisticService.getStatisticBill(req.query);
    res.status(200).json(stats);
});

const getTotalTransaction = catchAsync(async (req, res) => {
    const stats = await statisticService.getTotalTransactionStats(req.query);
    res.status(200).json(stats);
});

const getHourlyStats = catchAsync(async (req, res) => {
    const stats = await statisticService.getHourlyStats(req.query);
    res.status(200).json(stats);
});

const getDaily = catchAsync(async (req, res) => {
    const stats = await statisticService.getDailyChartStats(req.query);
    res.status(200).json(stats);
});

const getMonthly = catchAsync(async (req, res) => {
    const stats = await statisticService.getMonthlyChartStats(req.query);
    res.status(200).json(stats);
});

const getYearlyStats = catchAsync(async (req, res) => {
    const stats = await statisticService.getYearlyStats(req.query);
    res.status(200).json(stats);
});

const listActiveBoxAmountByBank = catchAsync(async (req, res) => {
    const stats = await statisticService.listActiveBoxAmountByBank(req.query);
    res.status(200).json(stats);
});

const listActiveBoxAmountByStaff = catchAsync(async (req, res) => {
    const stats = await statisticService.listActiveBoxAmountByStaff(req.query);
    res.status(200).json(stats);
});

const getStaffShareInMonth = catchAsync(async (req, res) => {
    const stats = await statisticService.getStaffShareInMonth(
        req.query,
        req.user
    );
    res.status(200).json(stats);
});

const getDailyShareOfStaff = catchAsync(async (req, res) => {
    const stats = await statisticService.getDailyShareOfStaff(
        req.query,
        req.user
    );
    res.status(200).json(stats);
});

module.exports = {
    getMonthlyStats,
    getDailyStats,
    getBalance,
    getStaffMonthlyStats,
    getDailyBankStatsByStaff,
    getTransactionStatsByStaff,
    listActiveBoxAmountByBank,
    listActiveBoxAmountByStaff,
    getStaffShareInMonth,
    getDailyShareOfStaff,
    getStatisticBill,
    getTotalTransaction,
    getHourlyStats,
    getDaily,
    getMonthly,
    getYearlyStats,
};
