const { cryptoStatisticService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

const getMonthlyStats = catchAsync(async (req, res) => {
    const stats = await cryptoStatisticService.getMonthlyStats(req.query);
    res.status(200).json(stats);
});

const getDailyStats = catchAsync(async (req, res) => {
    const stats = await cryptoStatisticService.getDailyStats(req.query);
    res.status(200).json(stats);
});

const getBalance = catchAsync(async (req, res) => {
    const balance = await cryptoStatisticService.getSystemBalance();
    res.status(200).json(balance);
});

const getStaffMonthlyStats = catchAsync(async (req, res) => {
    const stats = await cryptoStatisticService.getStaffMonthlyStats(
        req.query,
        req.user
    );
    res.status(200).json(stats);
});

const getDailyBankStatsByStaff = catchAsync(async (req, res) => {
    const stats = await cryptoStatisticService.getStaffDailyBankStats(
        req.query,
        req.user
    );
    res.status(200).json(stats);
});

const getTransactionStatsByStaff = catchAsync(async (req, res) => {
    const stats = await cryptoStatisticService.getStaffTransactionStats(
        req.query,
        req.user
    );
    res.status(200).json(stats);
});

const getStatisticBill = catchAsync(async (req, res) => {
    const stats = await cryptoStatisticService.getStatisticBill(req.query);
    res.status(200).json(stats);
});

const getTotalTransaction = catchAsync(async (req, res) => {
    const stats = await cryptoStatisticService.getTotalTransactionStats(
        req.query
    );
    res.status(200).json(stats);
});

const getHourlyStats = catchAsync(async (req, res) => {
    const stats = await cryptoStatisticService.getHourlyStats(req.query);
    res.status(200).json(stats);
});

const getDaily = catchAsync(async (req, res) => {
    const stats = await cryptoStatisticService.getDailyChartStats(req.query);
    res.status(200).json(stats);
});

const getMonthly = catchAsync(async (req, res) => {
    const stats = await cryptoStatisticService.getMonthlyChartStats(req.query);
    res.status(200).json(stats);
});

const getYearlyStats = catchAsync(async (req, res) => {
    const stats = await cryptoStatisticService.getYearlyStats(req.query);
    res.status(200).json(stats);
});

const listActiveBoxAmountByBank = catchAsync(async (req, res) => {
    const stats = await cryptoStatisticService.listActiveBoxAmountByBank(
        req.query
    );
    res.status(200).json(stats);
});

const listActiveBoxAmountByStaff = catchAsync(async (req, res) => {
    const stats = await cryptoStatisticService.listActiveBoxAmountByStaff(
        req.query
    );
    res.status(200).json(stats);
});

const getStaffShareInMonth = catchAsync(async (req, res) => {
    const stats = await cryptoStatisticService.getStaffShareInMonth(
        req.query,
        req.user
    );
    res.status(200).json(stats);
});

const getDailyShareOfStaff = catchAsync(async (req, res) => {
    const stats = await cryptoStatisticService.getDailyShareOfStaff(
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
