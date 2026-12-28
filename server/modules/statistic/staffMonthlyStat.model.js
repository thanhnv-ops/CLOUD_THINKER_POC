const mongoose = require("mongoose");

const StaffMonthlyStatSchema = new mongoose.Schema(
    {
        staffId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Staff",
            index: true,
        },
        month: Number, // 1 - 12
        year: Number,

        totalStats: {
            totalAmount: Number,
            totalFee: Number,
            totalTransactions: Number,

            percentChangeAmount: Number,
            percentChangeFee: Number,
            percentChangeTransactions: Number,
        },

        lastMonthStats: {
            totalAmount: Number,
            totalFee: Number,
            totalTransactions: Number,
        },

        dailyStats: [
            {
                day: Number,
                totalAmount: Number,
                totalFee: Number,
                totalTransactions: Number,
                totalBillAmount: Number,
                totalBill: Number,
            },
        ],

        calculatedAt: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true }
);

StaffMonthlyStatSchema.index({ staffId: 1, month: 1, year: 1 }, { unique: true });

module.exports = mongoose.model("StaffMonthlyStat", StaffMonthlyStatSchema);
