const mongoose = require("mongoose");
const mongoosePaginate = require("mongoose-paginate-v2");

const cryptoSchema = new mongoose.Schema(
    {
        platform: {
            type: String,
            required: true,
            trim: true,
        },
        wallet: {
            type: String,
            required: true,
            trim: true,
        },
        status: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

// Thêm index để đảm bảo không có ví trùng lặp cho cùng một nền tảng
cryptoSchema.index({ platform: 1, wallet: 1 }, { unique: true });

cryptoSchema.plugin(mongoosePaginate);
const Crypto = mongoose.model("Crypto", cryptoSchema);

module.exports = Crypto;
