const logQueue = require("./userLog.queue");
const {
    UserLog,
    Bill,
    BoxTransaction,
    Transaction,
    CryptoBoxTransaction,
    CryptoBill,
    CryptoTransaction,
} = require("../index.model");
const mongoose = require("mongoose");
const ApiError = require("../../utils/ApiError");

/**
 * Thêm một công việc ghi log người dùng vào hàng đợi.
 * @param {object} logData - Dữ liệu log cần ghi.
 * @param {string} logData.userId - ID người thực hiện.
 * @param {string} logData.targetId - ID của đối tượng bị tác động.
 * @param {string} logData.action - Loại hành động (ví dụ: 'CREATE_BILL').
 * @param {object} logData.details - Mô tả chi tiết.
 * @param {string} [logData.ipAddress] - Địa chỉ IP.
 * @param {string} [logData.userAgent] - User agent của trình duyệt.
 */
const createUserLog = async (logData) => {
    // Tên của job là 'saveLog', payload là logData
    // Thêm tùy chọn removeOnComplete để tự động xóa job khỏi Redis sau khi hoàn thành
    await logQueue.add("saveLog", logData, {
        removeOnComplete: true,
        removeOnFail: 500, // Giữ lại 500 job lỗi để debug
    });
};

/**
 * Hàm helper private để bổ sung thông tin messengerId và checkCode vào logs.
 * @private
 */
const _enrichLogs = async (logs) => {
    // Tối ưu bằng cách gom các ID lại và query một lần
    const transactionIds = [];
    const billIds = [];
    const boxIds = [];

    logs.forEach((log) => {
        if (
            [
                "CREATE_TRANSACTION",
                "UPDATE_TRANSACTION",
                "CONFIRM_TRANSACTION",
                "CANCEL_TRANSACTION",
            ].includes(log.action)
        ) {
            transactionIds.push(log.targetId);
        } else if (
            [
                "CREATE_BILL",
                "UPDATE_BILL",
                "CONFIRM_BILL",
                "CANCEL_BILL",
                "SWITCH_BILL",
            ].includes(log.action)
        ) {
            billIds.push(log.targetId);
        } else if (
            [
                "SWITCH_LOCK",
                "UPDATE_BOX",
                "UNDO_BOX",
                "ADD_NOTE",
                "DELETE_NOTE",
            ].includes(log.action)
        ) {
            boxIds.push(log.targetId);
        }
    });

    const [transactions, bills, boxes] = await Promise.all([
        Transaction.find({ _id: { $in: transactionIds } })
            .select("messengerId checkCode")
            .lean(),
        Bill.find({ _id: { $in: billIds } })
            .populate({ path: "boxId", select: "messengerId" })
            .lean(),
        BoxTransaction.find({ _id: { $in: boxIds } })
            .select("messengerId")
            .lean(),
    ]);

    const infoMap = new Map();
    transactions.forEach((t) =>
        infoMap.set(t._id.toString(), {
            messengerId: t.messengerId,
            checkCode: t.checkCode,
        })
    );
    bills.forEach((b) =>
        infoMap.set(b._id.toString(), { messengerId: b.boxId?.messengerId })
    );
    boxes.forEach((b) =>
        infoMap.set(b._id.toString(), { messengerId: b.messengerId })
    );

    return logs.map((log) => {
        const info = infoMap.get(log.targetId.toString());
        return {
            ...log, // Nếu log không phải là plain object, dùng log.toObject()
            messengerId: info?.messengerId || "",
            checkCode: info?.checkCode || "",
        };
    });
};

/**
 * Lấy danh sách logs với bộ lọc và phân trang.
 */
const queryLogs = async (queryParams) => {
    const {
        userId,
        startDate,
        endDate,
        actions,
        page = 1,
        limit = 50,
        messengerId,
        cryptoMessengerId,
    } = queryParams;
    let filter = {};

    // Nếu có messengerId, ưu tiên lọc theo nó
    if (messengerId) {
        const box = await BoxTransaction.findOne({ messengerId })
            .select("_id")
            .lean();
        if (!box)
            return {
                docs: [],
                totalDocs: 0,
                totalPages: 0,
                page: 1,
                hasNextPage: false,
                hasPrevPage: false,
            };

        const relatedBills = await Bill.find({ boxId: box._id })
            .select("_id")
            .lean();
        const relatedTransactions = await Transaction.find({ boxId: box._id })
            .select("_id")
            .lean();

        const targetIds = [
            box._id,
            ...relatedBills.map((b) => b._id),
            ...relatedTransactions.map((t) => t._id),
        ];

        filter.targetId = { $in: targetIds };
    } else if (cryptoMessengerId) {
        const box = await CryptoBoxTransaction.findOne({
            messengerId: cryptoMessengerId,
        })
            .select("_id")
            .lean();
        if (!box)
            return {
                docs: [],
                totalDocs: 0,
                totalPages: 0,
                page: 1,
                hasNextPage: false,
                hasPrevPage: false,
            };

        const relatedBills = await CryptoBill.find({ boxId: box._id })
            .select("_id")
            .lean();
        const relatedTransactions = await CryptoTransaction.find({
            boxId: box._id,
        })
            .select("_id")
            .lean();

        const targetIds = [
            box._id,
            ...relatedBills.map((b) => b._id),
            ...relatedTransactions.map((t) => t._id),
        ];

        filter.targetId = { $in: targetIds };
    } else {
        // Lọc thông thường
        if (userId)
            filter.userId = { $in: Array.isArray(userId) ? userId : [userId] };
        if (actions)
            filter.action = {
                $in: Array.isArray(actions) ? actions : [actions],
            };
        if (startDate || endDate) {
            filter.createdAt = {};
            if (startDate) filter.createdAt.$gte = new Date(startDate);
            if (endDate) filter.createdAt.$lte = new Date(endDate);
        }
    }

    const options = {
        page: parseInt(page),
        limit: parseInt(limit),
        sort: { createdAt: -1 },
        populate: [{ path: "userId", select: "name_staff email avatar" }],
        lean: true,
    };

    const result = await UserLog.paginate(filter, options);

    // Bổ sung thông tin messengerId/checkCode cho kết quả
    result.docs = await _enrichLogs(result.docs);

    return result;
};

/**
 * Lấy các logs có targetId là một Bill đã bị xóa.
 * (Đây là một hàm đặc thù để debug, có thể giữ lại)
 */
const findMissingBillLogs = async () => {
    const logs = await UserLog.find({ action: "CONFIRM_BILL" })
        .sort({ createdAt: -1 })
        .limit(3000)
        .lean();

    const targetIds = logs.map((log) => log.targetId);
    const existingBills = await Bill.find({ _id: { $in: targetIds } })
        .select("_id")
        .lean();
    const existingBillIds = new Set(existingBills.map((b) => b._id.toString()));

    const missingLogs = logs.filter(
        (log) => !existingBillIds.has(log.targetId.toString())
    );

    return missingLogs;
};

module.exports = {
    createUserLog,
    queryLogs,
    findMissingBillLogs,
};
