const mongoose = require("mongoose");
const mongoosePaginate = require("mongoose-paginate-v2");

const cryptoFeeSchema = new mongoose.Schema(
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
    },
    {
        timestamps: true,
    }
);

// Đảm bảo không có các khoảng phí chồng chéo nhau
cryptoFeeSchema.index({ min: 1, max: 1 }, { unique: true });

cryptoFeeSchema.plugin(mongoosePaginate);
const CryptoFee = mongoose.model("CryptoFee", cryptoFeeSchema);

module.exports = CryptoFee;
