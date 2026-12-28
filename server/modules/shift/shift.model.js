const mongoose = require("mongoose");
const mongoosePaginate = require("mongoose-paginate-v2");

const additionalSchema = new mongoose.Schema({
    amount: { type: Number, default: 0 },
    costType: {
        type: String,
        enum: ["negative", "positive"],
        required: true,
    },
    note: { type: String, trim: true },
});

const shiftSchema = new mongoose.Schema(
    {
        start: { type: Date, default: Date.now },
        end: { type: Date },
        amount: { type: Number, default: 0 },
        status: {
            type: String,
            enum: ["active", "complete", "partial", "cancel"],
            default: "active",
            index: true,
        },
        additional: {
            type: [additionalSchema],
            default: [],
        },
        staffId: { type: mongoose.Types.ObjectId, ref: "Staff", index: true },
        workdayId: {
            type: mongoose.Types.ObjectId,
            ref: "Workday",
            required: true,
            index: true,
        },
    },
    {
        timestamps: true,
    }
);

shiftSchema.plugin(mongoosePaginate);
const Shift = mongoose.model("Shift", shiftSchema);

module.exports = Shift;
