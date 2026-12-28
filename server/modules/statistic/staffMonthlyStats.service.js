const mongoose = require("mongoose");
const { Transaction, Bill } = require("../index.model");

const vietnamOffset = 7 * 60 * 60 * 1000;

async function calculateStaffMonthlyStats(staffId, month, year) {
    const staffObjectId = new mongoose.Types.ObjectId(staffId);

    const startOfMonth = new Date(year, month - 1, 1, 0, 0, 0);
    const endOfMonth = new Date(year, month, 1, 0, 0, 0);

    const startOfMonthUTC = new Date(startOfMonth.getTime() - vietnamOffset);
    const endOfMonthUTC = new Date(endOfMonth.getTime() - vietnamOffset);

    const lastMonth = month === 1 ? 12 : month - 1;
    const lastYear = month === 1 ? year - 1 : year;

    const startOfLastMonthUTC = new Date(
        new Date(lastYear, lastMonth - 1, 1).getTime() - vietnamOffset
    );
    const endOfLastMonthUTC = new Date(
        new Date(lastYear, lastMonth, 1).getTime() - vietnamOffset
    );

    // ===== CURRENT MONTH =====
    const currentMonthStats = await Transaction.aggregate([
        {
            $match: {
                staffId: staffObjectId,
                createdAt: { $gte: startOfMonthUTC, $lt: endOfMonthUTC },
                status: { $nin: [1, "1", 3, "3"] },
            },
        },
        {
            $group: {
                _id: null,
                totalAmount: { $sum: "$amount" },
                totalFee: { $sum: "$fee" },
                totalTransactions: { $sum: 1 },
            },
        },
    ]);

    // ===== LAST MONTH =====
    const lastMonthStats = await Transaction.aggregate([
        {
            $match: {
                staffId: staffObjectId,
                createdAt: { $gte: startOfLastMonthUTC, $lt: endOfLastMonthUTC },
                status: { $nin: [1, "1", 3, "3"] },
            },
        },
        {
            $group: {
                _id: null,
                totalAmount: { $sum: "$amount" },
                totalFee: { $sum: "$fee" },
                totalTransactions: { $sum: 1 },
            },
        },
    ]);

    // ===== DAILY STATS =====
    const dailyStats = await Transaction.aggregate([
        {
            $addFields: {
                createdAtVN: {
                    $dateAdd: {
                        startDate: "$createdAt",
                        unit: "hour",
                        amount: 7,
                    },
                },
            },
        },
        {
            $match: {
                staffId: staffObjectId,
                createdAtVN: { $gte: startOfMonth, $lt: endOfMonth },
                status: { $nin: [1, "1", 3, "3"] },
            },
        },
        {
            $group: {
                _id: { $dayOfMonth: "$createdAtVN" },
                totalAmount: { $sum: "$amount" },
                totalFee: { $sum: "$fee" },
                totalTransactions: { $sum: 1 },
            },
        },
    ]);

    const billStats = await Bill.aggregate([
        {
            $addFields: {
                createdAtVN: {
                    $dateAdd: {
                        startDate: "$createdAt",
                        unit: "hour",
                        amount: 7,
                    },
                },
            },
        },
        {
            $match: {
                staffId: staffObjectId,
                createdAtVN: { $gte: startOfMonth, $lt: endOfMonth },
                status: { $nin: [1, "1", 3, "3"] },
            },
        },
        {
            $group: {
                _id: { $dayOfMonth: "$createdAtVN" },
                totalBillAmount: { $sum: "$amount" },
                totalBill: { $sum: 1 },
            },
        },
    ]);

    const mapDaily = new Map(dailyStats.map(d => [d._id, d]));
    const mapBill = new Map(billStats.map(d => [d._id, d]));

    const days = new Set([...mapDaily.keys(), ...mapBill.keys()]);

    const mergedStats = [...days].map(day => ({
        day,
        totalAmount: mapDaily.get(day)?.totalAmount || 0,
        totalFee: mapDaily.get(day)?.totalFee || 0,
        totalTransactions: mapDaily.get(day)?.totalTransactions || 0,
        totalBillAmount: mapBill.get(day)?.totalBillAmount || 0,
        totalBill: mapBill.get(day)?.totalBill || 0,
    })).sort((a, b) => a.day - b.day);

    const totalAmountThisMonth = currentMonthStats[0]?.totalAmount || 0;
    const totalAmountLastMonth = lastMonthStats[0]?.totalAmount || 0;

    const daysInMonth = new Date(year, month, 0).getDate();
    const daysInLastMonth = new Date(lastYear, lastMonth, 0).getDate();

    const percentChangeAmount =
        totalAmountLastMonth
            ? ((totalAmountThisMonth / daysInMonth -
                totalAmountLastMonth / daysInLastMonth) /
                (totalAmountLastMonth / daysInLastMonth)) *
              100
            : 0;

    return {
        staffId,
        month,
        year,
        totalStats: {
            totalAmount: totalAmountThisMonth,
            totalFee: currentMonthStats[0]?.totalFee || 0,
            totalTransactions: currentMonthStats[0]?.totalTransactions || 0,
            percentChangeAmount: Math.round(percentChangeAmount),
        },
        lastMonthStats: {
            totalAmount: totalAmountLastMonth,
            totalFee: lastMonthStats[0]?.totalFee || 0,
            totalTransactions: lastMonthStats[0]?.totalTransactions || 0,
        },
        dailyStats: mergedStats,
        calculatedAt: new Date(),
    };
}

module.exports = { calculateStaffMonthlyStats };