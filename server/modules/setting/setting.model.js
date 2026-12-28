// src/modules/settings/setting.model.js
const mongoose = require("mongoose");

const settingSchema = new mongoose.Schema(
    {
        uniqueId: { type: Number, unique: true, default: 1 },
        fee: {
            amount: { type: Number, default: 0 },
            isOn: { type: Boolean, default: false },
        },
        cryptoFee: {
            amount: { type: Number, default: 0 },
            isOn: { type: Boolean, default: false },
        },
        lockBox: {
            numOfDay: { type: Number, default: 45 },
            isOn: { type: Boolean, default: false },
        },
        uuidFbs: [{ type: mongoose.Types.ObjectId, ref: "Customer" }],
        proxy: {
            proxy: { type: String, default: "" },
            proxy_auth: { type: String, default: "" },
        },
        tingee: {
            clientId: { type: String, default: "" },
            secretToken: { type: String, default: "" },
        },
        discord: {
            botToken: { type: String, default: "" },
            channelId: { type: String, default: "" },
            channelId2: { type: String, default: "" },
        },
    },
    {
        timestamps: true,
    }
);

const Setting = mongoose.model("Setting", settingSchema);

module.exports = Setting;
