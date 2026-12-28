const mongoose = require("mongoose");
const config = require("./index");
const { Permission, Setting, Handover } = require("../modules/index.model");
const { updateAllData } = require("../modules/antiScam/antiScam.service");

const connectDB = () => {
    mongoose
        .connect(config.mongodbUrl)
        .then(async () => {
            console.log("MongoDB: Kết nối thành công.");

            const permission = await Permission.findOne({
                slug: "create-scammer",
            });
            if (!permission) {
                await Permission.create({
                    name: "Tạo scammer",
                    slug: "create-scammer",
                    status: "active",
                });
            }

        })
        .catch((err) => {
            console.error("MongoDB: Kết nối thất bại.", err);
            process.exit(1);
        });
};

module.exports = { connectDB };
