const mongoose = require("mongoose");
const mongoosePaginate = require("mongoose-paginate-v2");

const feeTransactionSchema = new mongoose.Schema(
    {
        min: {
            type: Number,
            required: true,
        },
        max: {
            type: Number,
            required: true,
        },
        feeDefault: {
            type: Number,
            required: true,
        },
        feeFlexible: {
            type: Number,
        },
        status: {
            type: String,
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

// Đảm bảo không có các khoảng phí chồng chéo nhau
feeTransactionSchema.index({ min: 1, max: 1 }, { unique: true });

feeTransactionSchema.plugin(mongoosePaginate);
const FeeTransaction = mongoose.model("FeeTransaction", feeTransactionSchema);

module.exports = FeeTransaction;
