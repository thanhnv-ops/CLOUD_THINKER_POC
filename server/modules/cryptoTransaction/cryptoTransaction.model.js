const mongoose = require("mongoose");
const mongoosePaginate = require("mongoose-paginate-v2");

const cryptotransactionSchema = new mongoose.Schema(
    {
        boxId: {
            type: mongoose.Types.ObjectId,
            ref: "CryptoBoxTransaction",
            index: true,
        },
        cryptoId: { type: mongoose.Types.ObjectId, ref: "Crypto", index: true },
        amount: { type: Number },
        fee: { type: Number },
        totalAmount: { type: Number },
        status: { type: Number, default: 1 },
        messengerId: { type: String },
        staffId: {
            type: mongoose.Types.ObjectId,
            ref: "Staff",
            required: true,
        },
        typeFee: {
            type: String,
            enum: ["buyer", "seller", "split", "free"],
            required: true,
        },
        checkCode: {
            type: String,
            unique: true,
            index: true,
        },
        currency: {
            type: String,
            default: "USDT",
        },
        bonus: { type: Number, default: 0 },
        flag: { type: Number, default: 1 },
        created_at: {
            type: Date,
        },
    },
    {
        timestamps: true,
    }
);

cryptotransactionSchema.index({ box_transaction_id: 1 });
cryptotransactionSchema.index({ staff_id: 1 });
cryptotransactionSchema.index({ messenger_id: 1 });

cryptotransactionSchema.plugin(mongoosePaginate);
const CryptoTransaction = mongoose.model(
    "CryptoTransaction",
    cryptotransactionSchema
);

module.exports = CryptoTransaction;

// 1 chua nhan
// 2 thanh cong
// 3 huy
// 6 da nhan
// 7 dang xu ly
// 8 hoan thanh 1 phan
