const mongoose = require("mongoose");

const StaffMonthlyKPIShareSchema = new mongoose.Schema(
    {
        staffId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Staff",
            index: true,
        },
        month: Number,
        year: Number,

        totalBills: Number,
        totalAmount: Number,
        kpi: Number,

        calculatedAt: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true }
);

StaffMonthlyKPIShareSchema.index(
    { staffId: 1, month: 1, year: 1 },
    { unique: true }
);

module.exports = mongoose.model(
    "StaffMonthlyKPIShare",
    StaffMonthlyKPIShareSchema
);
