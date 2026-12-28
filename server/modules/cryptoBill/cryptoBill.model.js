const mongoose = require("mongoose");
const mongoosePaginate = require("mongoose-paginate-v2");

const cryptoBillSchema = new mongoose.Schema(
    {
        amount: { type: Number },
        bonus: { type: Number, default: 0 },
        typeTransfer: { type: String },
        boxId: {
            type: mongoose.Types.ObjectId,
            ref: "CryptoBoxTransaction",
            index: true,
        },
        status: { type: Number, default: 1 },
        staffId: { type: mongoose.Types.ObjectId, ref: "Staff", index: true },
        cryptoBillId: { type: mongoose.Types.ObjectId, ref: "CryptoBill" },
        flag: { type: Number, default: 1 },
        currency: { type: String },
        wallet: { type: String, trim: true },
    },
    {
        timestamps: true,
    }
);

cryptoBillSchema.plugin(mongoosePaginate);
const CryptoBill = mongoose.model("CryptoBill", cryptoBillSchema);

module.exports = CryptoBill;
