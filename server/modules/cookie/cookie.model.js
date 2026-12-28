const mongoose = require("mongoose");

const cookieSchema = new mongoose.Schema(
    {
        uniqueId: { type: Number, required: true, unique: true },
        cookie: { type: String, default: "" },
        token: { type: String, default: "" },
        proxy: { type: String, default: "" },
        proxy_auth: { type: String, default: "" },
    },
    { timestamps: true }
);

const Cookie = mongoose.model("Cookie", cookieSchema);
module.exports = Cookie;
