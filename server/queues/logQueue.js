const Queue = require("bull");
const { UserLog, Staff } = require("../modules/index.model");
const { sendDiscordEmbed } = require("../services/discord.service");

const redisHost = process.env.NODE_ENV === "production" ? "redis" : "127.0.0.1";
const redisPort = 6379;

const logQueue = new Queue("userLogs", {
    redis: { host: redisHost, port: redisPort },
});

logQueue.process(async (job) => {
    const {
        userId,
        targetId,
        action,
        details,
        ipAddress,
        userAgent,
        messengerId,
        setting,
        checkCode = "",
    } = job.data;
    try {
        console.log(`Save log action: ${action}`);
        const log = new UserLog({
            userId,
            targetId,
            action,
            details,
            ipAddress,
            userAgent,
        });
        await log.save();

        const user = await Staff.findById(userId);

        let color = "#545cd8";
        let title = `Log`;
        let description = ``;

        if (log.action === "LOGIN") {
            title = "🔐Đăng nhập";
            description = ``;
            color = "#3ac47d";
        } else if (log.action === "CREATE_TRANSACTION") {
            title = `🆕Tạo GDTG`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/transaction/${String(
                targetId
            )})*`;
            color = "#545cd8";
        } else if (log.action === "CONFIRM_TRANSACTION") {
            title = `✅Xác nhận GDTG`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/transaction/${String(
                targetId
            )})*`;
            color = "#3ac47d";
        } else if (log.action === "CANCEL_TRANSACTION") {
            title = `❌Hủy GDTG`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/transaction/${String(
                targetId
            )})*`;
            color = "#d92550";
        } else if (log.action === "UPDATE_TRANSACTION") {
            title = `✏️Cập nhật GDTG`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/transaction/${String(
                targetId
            )})*`;
            color = "#30b1ff";
        } else if (log.action === "CREATE_BILL") {
            title = `🆕Tạo thanh khoản`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/bill/${String(
                targetId
            )})*`;
            color = "#545cd8";
        } else if (log.action === "CONFIRM_BILL") {
            title = `✅Xác nhận thanh khoản`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/bill/${String(
                targetId
            )})*`;
            color = "#3ac47d";
        } else if (log.action === "CANCEL_BILL") {
            title = `❌Hủy thanh khoản`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/bill/${String(
                targetId
            )})*`;
            color = "#d92550";
        } else if (log.action === "UPDATE_BILL") {
            title = `✏️Cập nhật thanh khoản`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/bill/${String(
                targetId
            )})*`;
            color = "#30b1ff";
        } else if (log.action === "SWITCH_BILL") {
            title = `🔄Đảo thanh khoản`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/bill/${String(
                targetId
            )})*`;
            color = "#30b1ff";
        } else if (log.action === "UPDATE_BOX") {
            title = `✏️Cập nhật box`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/box/${String(
                targetId
            )})*`;
            color = "#30b1ff";
        } else if (log.action === "UNDO_BOX") {
            title = `↩️Hoàn tác box`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/box/${String(
                targetId
            )})*`;
            color = "#f7b924";
        } else if (log.action === "ADD_NOTE") {
            title = `📝Thêm ghi chú`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/box/${String(
                targetId
            )})*`;
            color = "#545cd8";
        } else if (log.action === "DELETE_NOTE") {
            title = `❌Xóa ghi chú`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/box/${String(
                targetId
            )})*`;
            color = "#d92550";
        } else if (log.action === "SWITCH_LOCK") {
            title = `🔒Khóa(mở) box`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/crypto-box/${String(
                targetId
            )})*`;
            color = "#d92550";
        } else if (log.action === "CREATE_CRYPTO_TRANSACTION") {
            title = `🆕Tạo GDTG crypto`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/crypto-transaction/${String(
                targetId
            )})*`;
            color = "#545cd8";
        } else if (log.action === "CONFIRM_CRYPTO_TRANSACTION") {cd
            title = `✅Xác nhận GDTG crypto`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/crypto-transaction/${String(
                targetId
            )})*`;
            color = "#3ac47d";
        } else if (log.action === "CANCEL_CRYPTO_TRANSACTION") {
            title = `❌Hủy GDTG crypto`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/crypto-transaction/${String(
                targetId
            )})*`;
            color = "#d92550";
        } else if (log.action === "UPDATE_CRYPTO_TRANSACTION") {
            title = `✏️Cập nhật GDTG crypto`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/crypto-transaction/${String(
                targetId
            )})*`;
            color = "#30b1ff";
        } else if (log.action === "CREATE_CRYPTO_BILL") {
            title = `🆕Tạo thanh khoản crypto`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/crypto-bill/${String(
                targetId
            )})*`;
            color = "#545cd8";
        } else if (log.action === "CONFIRM_CRYPTO_BILL") {
            title = `✅Xác nhận thanh khoả crypton`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/crypto-bill/${String(
                targetId
            )})*`;
            color = "#3ac47d";
        } else if (log.action === "CANCEL_CRYPTO_BILL") {
            title = `❌Hủy thanh khoản crypto`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/crypto-bill/${String(
                targetId
            )})*`;
            color = "#d92550";
        } else if (log.action === "UPDATE_CRYPTO_BILL") {
            title = `✏️Cập nhật thanh khoản crypto`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/crypto-bill/${String(
                targetId
            )})*`;
            color = "#30b1ff";
        } else if (log.action === "SWITCH_CRYPTO_BILL") {
            title = `🔄Đảo thanh khoản crypto`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/crypto-bill/${String(
                targetId
            )})*`;
            color = "#30b1ff";
        } else if (log.action === "UPDATE_CRYPTO_BOX") {
            title = `✏️Cập nhật box crypto`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/crypto-box/${String(
                targetId
            )})*`;
            color = "#30b1ff";
        } else if (log.action === "UNDO_CRYPTO_BOX") {
            title = `↩️Hoàn tác box crypto`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/crypto-box/${String(
                targetId
            )})*`;
            color = "#f7b924";
        } else if (log.action === "ADD_CRYPTO_NOTE") {
            title = `📝Thêm ghi chú crypto`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/crypto-box/${String(
                targetId
            )})*`;
            color = "#545cd8";
        } else if (log.action === "DELETE_CRYPTO_NOTE") {
            title = `❌Xóa ghi chú crypto`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/crypto-box/${String(
                targetId
            )})*`;
            color = "#d92550";
        } else if (log.action === "SWITCH_CRYPTO_LOCK") {
            title = `🔒Khóa(mở) box crypto`;
            description += `\n *Chi tiết tại [đây](https://thantai.tathanhan.vn/crypto-box/${String(
                targetId
            )})*`;
            color = "#d92550";
        }

        await sendDiscordEmbed(
            setting.discord.botToken,
            setting.discord.channelId,
            title,
            `${details}${description}`,
            color
        );
    } catch (error) {
        console.error("❌ Error saving user log:", error);
    }
});

module.exports = logQueue;
