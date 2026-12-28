const mongoose = require("mongoose");
const mongoosePaginate = require("mongoose-paginate-v2");

const workdaySchema = new mongoose.Schema(
    {
        date: { type: String, unique: true },
        status: {
            type: String,
            enum: ["active", "complete", "lock"],
            default: "active",
        },
        staffId: { type: mongoose.Types.ObjectId, ref: "Staff", index: true },
    },
    {
        timestamps: true,
    }
);

workdaySchema.index({ bankCode: 1 });

workdaySchema.plugin(mongoosePaginate);
const Workday = mongoose.model("Workday", workdaySchema);

module.exports = Workday;
