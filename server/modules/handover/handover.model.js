const mongoose = require("mongoose");
const mongoosePaginate = require("mongoose-paginate-v2");

const handoverSchema = new mongoose.Schema(
    {
        amount: { type: Number, required: true },
        stkId: { type: mongoose.Types.ObjectId, ref: "Stk", required: true },
        content: { type: String, trim: true },
        from: {
            type: mongoose.Types.ObjectId,
            ref: "Staff",
            required: true,
            index: true,
        },
        to: {
            type: mongoose.Types.ObjectId,
            ref: "Staff",
            required: true,
            index: true,
        },
        status: {
            type: String,
            enum: ["processing", "complete", "cancel"],
            default: "processing",
            index: true,
        },
        fromShift: { type: mongoose.Types.ObjectId, ref: "Shift", index: true },
        toShift: { type: mongoose.Types.ObjectId, ref: "Shift", index: true },
        handoverType: {
            type: String,
            enum: ["start", "active", "end"],
            default: "active",
        },
    },
    {
        timestamps: true,
    }
);

handoverSchema.plugin(mongoosePaginate);
const Handover = mongoose.model("Handover", handoverSchema);

module.exports = Handover;
