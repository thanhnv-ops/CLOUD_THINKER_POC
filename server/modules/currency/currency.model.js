const mongoose = require("mongoose");
const mongoosePaginate = require("mongoose-paginate-v2");

const currencySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

currencySchema.plugin(mongoosePaginate);
const Currency = mongoose.model("Currency", currencySchema);

module.exports = Currency;
