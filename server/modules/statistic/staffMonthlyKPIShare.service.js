const mongoose = require("mongoose");
const { Bill, Transaction } = require("../index.model");


const vietnamOffset = 7 * 60 * 60 * 1000;

async function calculateStaffMonthlyKPIShare(staffId, month, year) {
    const staffObjectId = new mongoose.Types.ObjectId(staffId);

    const startOfMonth = new Date(year, month - 1, 1, 0, 0, 0);
    const endOfMonth = new Date(year, month, 1, 0, 0, 0);

    const startOfMonthUTC = new Date(startOfMonth.getTime() - vietnamOffset);
    const endOfMonthUTC = new Date(endOfMonth.getTime() - vietnamOffset);

    const billStats = await Bill.aggregate([
        {
            $match: {
                staffId: staffObjectId,
                status: 2,
                createdAt: { $gte: startOfMonthUTC, $lt: endOfMonthUTC },
            },
        },
        {
            $group: {
                _id: null,
                totalBills: { $sum: 1 },
                totalAmount: { $sum: "$amount" },
            },
        },
    ]);

    const bills = await Bill.find({
        staffId: staffObjectId,
        status: 2,
        createdAt: { $gte: startOfMonthUTC, $lt: endOfMonthUTC },
    }).select("boxId flag");

    let totalKPI = 0;

    for (const bill of bills) {
        const { boxId, flag } = bill;

        const billCount = await Bill.countDocuments({
            boxId,
            flag,
            status: 2,
        });

        const transactionCount = await Transaction.countDocuments({
            boxId,
            flag,
            status: { $nin: [3] },
        });

        if (billCount > 0) {
            totalKPI += (1 / billCount) * transactionCount;
        }
    }

    return {
        staffId,
        month,
        year,
        totalBills: billStats[0]?.totalBills || 0,
        totalAmount: billStats[0]?.totalAmount || 0,
        kpi: totalKPI,
        calculatedAt: new Date(),
    };
}

module.exports = { calculateStaffMonthlyKPIShare };