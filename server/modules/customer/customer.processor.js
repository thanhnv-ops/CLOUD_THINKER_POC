const { Worker } = require("bullmq");
const mongoose = require("mongoose");
const { Customer, BoxTransaction, Transaction } = require("../index.model");
const config = require("../../config");
const customerQueue = require("./customer.queue");

/**
 * Hàm tính toán và cập nhật thống kê cho một khách hàng.
 * Được tái sử dụng cho cả buyer và seller.
 * @private
 */
const _updateStatsForCustomer = async (customerId) => {
    if (!customerId) return;

    const [buyerBoxIds, sellerBoxIds] = await Promise.all([
        BoxTransaction.distinct("_id", { buyer: customerId }),
        BoxTransaction.distinct("_id", { seller: customerId }),
    ]);

    // Helper: đếm nhanh theo status (2=success, 3=cancel) bằng aggregate
    const countByStatus = async (boxIds) => {
        if (!boxIds.length) return { success: 0, cancel: 0 };
        const rows = await Transaction.aggregate([
            { $match: { boxId: { $in: boxIds }, status: { $in: [2, 3] } } },
            { $group: { _id: "$status", n: { $sum: 1 } } },
        ]);
        const get = (st) => rows.find((r) => r._id === st)?.n ?? 0;
        return { success: get(2), cancel: get(3) };
    };

    const [buyerCnt, sellerCnt] = await Promise.all([
        countByStatus(buyerBoxIds),
        countByStatus(sellerBoxIds),
    ]);

    // Cập nhật trực tiếp, không cần hydrate Customer rồi .save()
    await Customer.updateOne(
        { _id: customerId },
        {
            $set: {
                "buyerCount.success": buyerCnt.success,
                "buyerCount.cancel": buyerCnt.cancel,
                "sellerCount.success": sellerCnt.success,
                "sellerCount.cancel": sellerCnt.cancel,
            },
        },
    );
    console.log(
        `Customer Processor: Đã cập nhật thống kê cho khách hàng ${customerId}`
    );
};

/**
 * Hàm xử lý chính cho một job cập nhật thống kê khách hàng.
 */
const processCustomerStatsJob = async (job) => {
    const { boxId } = job.data;
    if (!boxId) return;

    try {
        const box = await BoxTransaction.findById(boxId)
            .select("buyer seller")
            .lean();
        if (!box) {
            console.warn(
                `Customer Processor: Không tìm thấy Box với ID: ${boxId}`
            );
            return;
        }

        // Chạy cập nhật cho cả buyer và seller (nếu có)
        // Promise.all giúp chạy song song để tăng tốc độ
        await Promise.all([
            _updateStatsForCustomer(box.buyer),
            _updateStatsForCustomer(box.seller),
        ]);
    } catch (error) {
        console.error(
            `Lỗi khi xử lý job cập nhật khách hàng (BoxID: ${boxId}):`,
            error
        );
        throw error;
    }
};

/**
 * Khởi tạo worker để lắng nghe customerQueue.
 */
const initializeCustomerWorker = () => {
    const worker = new Worker(customerQueue.name, processCustomerStatsJob, {
        connection: {
            host: config.redis.host,
            port: config.redis.port,
        },
        concurrency: 5,
    });

    worker.on("completed", (job) => {
        console.log(`Customer Worker: Job ${job.id} đã hoàn thành.`);
    });

    worker.on("failed", (job, err) => {
        console.error(
            `Customer Worker: Job ${job.id} đã thất bại với lỗi: ${err.message}`
        );
    });

    console.log("✅ Customer worker đã khởi động và sẵn sàng xử lý jobs.");
};

module.exports = {
    initializeCustomerWorker,
};
