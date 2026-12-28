const axios = require("axios");
const { Bill, Setting, UserLog, Customer } = require("../modules/index.model");
const config = require("../config");
const {
    lockInactiveBoxes,
} = require("../modules/boxTransaction/boxTransaction.service");

/**
 * Công việc dọn dẹp và đồng bộ hàng ngày.
 * Chạy vào 4 giờ sáng.
 */
const dailyCleanupAndSync = async () => {
    console.log("Cron Job: Bắt đầu công việc dọn dẹp và đồng bộ hàng ngày...");
    try {
        // 1. Khóa các box không hoạt động
        const setting = await Setting.findOne({ uniqueId: 1 }).lean();
        if (setting && setting.lockBox.isOn) {
            await lockInactiveBoxes(setting.lockBox.numOfDay);
            console.log("Cron Job: Đã khóa các box không hoạt động.");
        }

        // 2. Xóa các bill có status = 3
        await Bill.deleteMany({ status: 3 });
        console.log("Cron Job: Đã xóa các bill chờ.");

        // 3. Xóa UserLog cũ hơn 30 ngày
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        await UserLog.deleteMany({ createdAt: { $lt: thirtyDaysAgo } });
        console.log("Cron Job: Đã xóa UserLog cũ.");

        // 4. Đồng bộ whitelist khách hàng
        const customers = await Customer.find({ whiteList: true }).populate([
            {
                path: "bankAccounts",
                populate: [
                    {
                        path: "bankId",
                        select: "bankName bankCode binBank name",
                    },
                ],
            },
        ]);

        await axios.post(
            "http://localhost:4000/v1/customer/update-white-list",
            { customers },
            {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${config.secretToken2}`,
                },
            }
        );
        console.log("Cron Job: Đã đồng bộ whitelist khách hàng thành công.");
    } catch (error) {
        console.error("Cron Job: Đã xảy ra lỗi!", error);
    }
};

module.exports = {
    dailyCleanupAndSync,
};
