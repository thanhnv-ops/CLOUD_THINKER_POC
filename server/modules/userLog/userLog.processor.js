const { Worker } = require("bullmq");
const { UserLog, Setting } = require("../index.model");
const config = require("../../config");
const logQueue = require("./userLog.queue");
const { sendDiscordEmbed } = require("../../services/discord.service");

// BẢNG TRA CỨU (LOOKUP TABLE) ĐỂ THAY THẾ IF/ELSE IF
// Dễ dàng thêm action mới mà không cần sửa logic xử lý
const LOG_ACTION_CONFIG = {
    LOGIN: { title: "🔐 Đăng nhập", color: "#3ac47d" },
    CREATE_TRANSACTION: {
        title: "🆕 Tạo GDTG",
        color: "#545cd8",
        getLink: (id) => `${config.frontendUrl}/transaction/${id}`,
    },
    CONFIRM_TRANSACTION: {
        title: "✅ Xác nhận GDTG",
        color: "#3ac47d",
        getLink: (id) => `${config.frontendUrl}/transaction/${id}`,
    },
    CANCEL_TRANSACTION: {
        title: "❌ Hủy GDTG",
        color: "#d92550",
        getLink: (id) => `${config.frontendUrl}/transaction/${id}`,
    },
    UPDATE_TRANSACTION: {
        title: "✏️ Cập nhật GDTG",
        color: "#30b1ff",
        getLink: (id) => `${config.frontendUrl}/transaction/${id}`,
    },
    CREATE_BILL: {
        title: "🆕 Tạo thanh khoản",
        color: "#545cd8",
        getLink: (id) => `${config.frontendUrl}/bill/${id}`,
    },
    CONFIRM_BILL: {
        title: "✅ Xác nhận thanh khoản",
        color: "#3ac47d",
        getLink: (id) => `${config.frontendUrl}/bill/${id}`,
    },
    CANCEL_BILL: {
        title: "❌ Hủy thanh khoản",
        color: "#d92550",
        getLink: (id) => `${config.frontendUrl}/bill/${id}`,
    },
    UPDATE_BILL: {
        title: "✏️ Cập nhật thanh khoản",
        color: "#30b1ff",
        getLink: (id) => `${config.frontendUrl}/bill/${id}`,
    },
    SWITCH_BILL: {
        title: "🔄 Đảo thanh khoản",
        color: "#30b1ff",
        getLink: (id) => `${config.frontendUrl}/bill/${id}`,
    },
    UPDATE_BOX: {
        title: "✏️ Cập nhật box",
        color: "#30b1ff",
        getLink: (id) => `${config.frontendUrl}/box/${id}`,
    },
    UNDO_BOX: {
        title: "↩️ Hoàn tác box",
        color: "#f7b924",
        getLink: (id) => `${config.frontendUrl}/box/${id}`,
    },
    ADD_NOTE: {
        title: "📝 Thêm ghi chú",
        color: "#545cd8",
        getLink: (id) => `${config.frontendUrl}/box/${id}`,
    },
    DELETE_NOTE: {
        title: "❌ Xóa ghi chú",
        color: "#d92550",
        getLink: (id) => `${config.frontendUrl}/box/${id}`,
    },
    SWITCH_LOCK: {
        title: "🔒 Khóa(mở) box",
        color: "#d92550",
        getLink: (id) => `${config.frontendUrl}/box/${id}`,
    },
    CREATE_CRYPTO_TRANSACTION: {
        title: "🆕 Tạo GDTG crypto",
        color: "#545cd8",
        getLink: (id) => `${config.frontendUrl}/crypto-transaction/${id}`,
    },
    CONFIRM_CRYPTO_TRANSACTION: {
        title: "✅ Xác nhận GDTG crypto",
        color: "#3ac47d",
        getLink: (id) => `${config.frontendUrl}/crypto-transaction/${id}`,
    },
    CANCEL_CRYPTO_TRANSACTION: {
        title: "❌ Hủy GDTG crypto",
        color: "#d92550",
        getLink: (id) => `${config.frontendUrl}/crypto-transaction/${id}`,
    },
    UPDATE_CRYPTO_TRANSACTION: {
        title: "✏️ Cập nhật GDTG crypto",
        color: "#30b1ff",
        getLink: (id) => `${config.frontendUrl}/crypto-transaction/${id}`,
    },
    CREATE_CRYPTO_BILL: {
        title: "🆕 Tạo thanh khoản crypto",
        color: "#545cd8",
        getLink: (id) => `${config.frontendUrl}/crypto-bill/${id}`,
    },
    CONFIRM_CRYPTO_BILL: {
        title: "✅ Xác nhận thanh khoản crypto",
        color: "#3ac47d",
        getLink: (id) => `${config.frontendUrl}/crypto-bill/${id}`,
    },
    CANCEL_CRYPTO_BILL: {
        title: "❌ Hủy thanh khoản crypto",
        color: "#d92550",
        getLink: (id) => `${config.frontendUrl}/crypto-bill/${id}`,
    },
    UPDATE_CRYPTO_BILL: {
        title: "✏️ Cập nhật thanh khoản crypto",
        color: "#30b1ff",
        getLink: (id) => `${config.frontendUrl}/crypto-bill/${id}`,
    },
    SWITCH_CRYPTO_BILL: {
        title: "🔄 Đảo thanh khoản crypto",
        color: "#30b1ff",
        getLink: (id) => `${config.frontendUrl}/crypto-bill/${id}`,
    },
    UPDATE_CRYPTO_BOX: {
        title: "✏️ Cập nhật box crypto",
        color: "#30b1ff",
        getLink: (id) => `${config.frontendUrl}/crypto-box/${id}`,
    },
    UNDO_CRYPTO_BOX: {
        title: "↩️ Hoàn tác box crypto",
        color: "#f7b924",
        getLink: (id) => `${config.frontendUrl}/crypto-box/${id}`,
    },
    ADD_CRYPTO_NOTE: {
        title: "📝 Thêm ghi chú crypto",
        color: "#545cd8",
        getLink: (id) => `${config.frontendUrl}/crypto-box/${id}`,
    },
    DELETE_CRYPTO_NOTE: {
        title: "❌ Xóa ghi chú crypto",
        color: "#d92550",
        getLink: (id) => `${config.frontendUrl}/crypto-box/${id}`,
    },
    SWITCH_CRYPTO_LOCK: {
        title: "🔒 Khóa(mở) box crypto",
        color: "#d92550",
        getLink: (id) => `${config.frontendUrl}/crypto-box/${id}`,
    },
};

/**
 * Hàm xử lý chính cho một job ghi log.
 * @param {object} job - Job object từ Bull/BullMQ.
 */
const processLogJob = async (job) => {
    const { userId, targetId, action, details, ipAddress, userAgent } =
        job.data;

    // 1. Lưu log vào database
    const log = await UserLog.create({
        userId,
        targetId,
        action,
        details,
        ipAddress,
        userAgent,
    });

    // 2. Lấy setting TẠI ĐÂY, không cần truyền qua job data
    const setting = await Setting.findOne({ uniqueId: 1 }).lean();
    if (!setting?.discord?.botToken || !setting?.discord?.channelId) {
        console.warn(
            `Worker: Thiếu cấu hình Discord trong Setting, bỏ qua gửi thông báo cho log action: ${action}`
        );
        return;
    }

    // 3. Chuẩn bị và gửi thông báo Discord
    const actionConfig = LOG_ACTION_CONFIG[action];

    // Chỉ gửi thông báo nếu action được định nghĩa trong config
    if (actionConfig) {
        let description = "";
        if (actionConfig.getLink) {
            description = `\n*Chi tiết tại [đây](${actionConfig.getLink(
                targetId
            )})*`;
        }

        await sendDiscordEmbed(
            setting.discord.botToken,
            setting.discord.channelId,
            actionConfig.title,
            `${details}${description}`,
            actionConfig.color
        );
    }
};

/**
 * Khởi tạo và chạy worker.
 */
const initializeLogWorker = () => {
    // Worker sẽ lắng nghe các jobs từ queue có tên trong `logQueue.name`
    const worker = new Worker(logQueue.name, processLogJob, {
        connection: {
            host: config.redis.host,
            port: config.redis.port,
        },
        concurrency: 5, // Xử lý 5 job cùng lúc
    });

    worker.on("completed", (job) => {
        console.log(`Log worker: Job ${job.id} đã hoàn thành.`);
    });

    worker.on("failed", (job, err) => {
        console.error(
            `Log worker: Job ${job.id} đã thất bại với lỗi: ${err.message}`
        );
    });

    console.log("✅ Log worker đã khởi động và sẵn sàng xử lý jobs.");
};

module.exports = {
    initializeLogWorker,
};
