const { CronJob } = require("cron");
const { dailyCleanupAndSync } = require("../services/cron.service");
const config = require("./index");
const { Staff } = require("../modules/index.model");
const { calculateStaffMonthlyStats } = require("../modules/statistic/staffMonthlyStats.service");
const { calculateStaffMonthlyKPIShare } = require("../modules/statistic/staffMonthlyKPIShare.service");
const StaffMonthlyKPIShareModel = require("../modules/statistic/staffMonthlyKPIShare.model");
const StaffMonthlyStatModel = require("../modules/statistic/staffMonthlyStat.model");

const startScheduledJobs = () => {
    const dailyJob = new CronJob(
        config.cronSchedule.dailyCleanup, // Lấy lịch từ file config
        dailyCleanupAndSync, // Logic thực thi được import từ service
        null, // onComplete
        true, // start
        "Asia/Ho_Chi_Minh" // timeZone
    );

    console.log("Cron Job: Đã lên lịch công việc hàng ngày.");
    dailyJob.start();
};

async function recalcStaffMonthlyStats() {
    console.log("⏳ Cron: Recalculating staff monthly stats...");

    const staffs = await Staff.find({ status: "active" }).select("_id");

    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    const lastMonth = month === 1 ? 12 : month - 1;
    const lastYear = month === 1 ? year - 1 : year;

    for (const staff of staffs) {
        for (const [m, y] of [
            [month, year],
            [lastMonth, lastYear],
        ]) {
            const data = await calculateStaffMonthlyStats(staff._id, m, y);

            await StaffMonthlyStatModel.findOneAndUpdate(
                { staffId: staff._id, month: m, year: y },
                data,
                { upsert: true, new: true }
            );
        }
    }

    console.log("✅ Cron: Staff monthly stats updated");
}

async function recalcStaffMonthlyKPIShare() {
    console.log("⏳ Cron: Recalculating Staff KPI Share...");

    const staffs = await Staff.find({ status: "active" }).select("_id");

    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    const lastMonth = month === 1 ? 12 : month - 1;
    const lastYear = month === 1 ? year - 1 : year;

    for (const staff of staffs) {
        for (const [m, y] of [
            [month, year],
            [lastMonth, lastYear],
        ]) {
            const data = await calculateStaffMonthlyKPIShare(
                staff._id,
                m,
                y
            );

            await StaffMonthlyKPIShareModel.findOneAndUpdate(
                { staffId: staff._id, month: m, year: y },
                data,
                { upsert: true }
            );
        }
    }

    console.log("✅ Cron: Staff KPI Share updated");
}

const staffMonthlyStatsJob = new CronJob(
    "0 */1 * * *",
    recalcStaffMonthlyStats,
    null,
    true,
    "Asia/Ho_Chi_Minh"
);

const staffMonthlyKPIShareJob = new CronJob(
    "0 */2 * * *",
    recalcStaffMonthlyKPIShare,
    null,
    true,
    "Asia/Ho_Chi_Minh"
);

module.exports = { startScheduledJobs, staffMonthlyStatsJob, staffMonthlyKPIShareJob };