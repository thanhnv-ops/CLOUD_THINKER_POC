const { cryptoBillService, userLogService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

/**
 * Lấy danh sách cryptoBills dựa trên các bộ lọc.
 */
const getCryptoBills = catchAsync(async (req, res) => {
    const result = await cryptoBillService.queryCryptoBills(req.query);
    res.status(200).json({
        message: "Lấy danh sách CryptoBills thành công",
        data: result,
    });
});

/**
 * Lấy thông tin chi tiết của một cryptoBill.
 */
const getById = catchAsync(async (req, res) => {
    const cryptoBill = await cryptoBillService.getCryptoBillById(req.params.id);
    res.status(200).json({
        message: "Lấy chi tiết CryptoBill thành công",
        data: cryptoBill,
    });
});

/**
 * Tạo một cryptoBill thanh khoản mới.
 */
const createCryptoBill = catchAsync(async (req, res) => {
    // Truyền cả đối tượng req để service có thể lấy thông tin cho việc ghi log
    const { buyerCryptoBill, sellerCryptoBill, box } =
        await cryptoBillService.createCryptoBill(req.user, {
            ...req.body,
            req,
        });

    if (buyerCryptoBill) {
        await userLogService.createUserLog({
            userId: req.user.id,
            targetId: buyerCryptoBill._id,
            action: "CREATE_CRYPTO_BILL",
            details: `**${req.user.name_staff}** đã tạo thanh khoản \`${String(
                buyerCryptoBill._id
            ).slice(-8)}\` trong box \`${box.messengerId}\`.`,
            ipAddress: req.ip,
            userAgent: req.headers["user-agent"],
        });
    }
    if (sellerCryptoBill) {
        await userLogService.createUserLog({
            userId: req.user.id,
            targetId: sellerCryptoBill._id,
            action: "CREATE_CRYPTO_BILL",
            details: `**${req.user.name_staff}** đã tạo thanh khoản \`${String(
                sellerCryptoBill._id
            ).slice(-8)}\` trong box \`${box.messengerId}\`.`,
            ipAddress: req.ip,
            userAgent: req.headers["user-agent"],
        });
    }

    res.status(201).json({
        message: "Tạo CryptoBill thành công",
        buyerBill: buyerCryptoBill,
        sellerBill: sellerCryptoBill,
    });
});

/**
 * Xác nhận một cryptoBill.
 */
const confirmCryptoBill = catchAsync(async (req, res) => {
    const { cryptoBill, box } = await cryptoBillService.confirmCryptoBill(
        req.user,
        req.params.id
    );
    await userLogService.createUserLog({
        userId: req.user.id,
        targetId: cryptoBill._id,
        action: "CONFIRM_CRYPTO_BILL",
        details: `**${req.user.name_staff}** đã xác nhận thanh khoản \`${String(
            cryptoBill._id
        ).slice(-8)}\` *ĐANG XỬ LÝ -> THÀNH CÔNG* trong box \`${
            box.messengerId
        }\`.`,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
    });
    res.status(200).json({
        message: "Xác nhận CryptoBill thành công",
        data: cryptoBill,
    });
});

/**
 * Cập nhật một cryptoBill.
 */
const updateCryptoBill = catchAsync(async (req, res) => {
    const { cryptoBill, box } = await cryptoBillService.updateCryptoBill(
        req.user,
        req.params.id,
        req.body
    );
    await userLogService.createUserLog({
        userId: req.user.id,
        targetId: cryptoBill._id,
        action: "UPDATE_CRYPTO_BILL",
        details: `**${req.user.name_staff}** đã cập nhật thanh khoản \`${String(
            cryptoBill._id
        ).slice(-8)}\` trong box \`${box.messengerId}\`.`,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
    });
    res.status(200).json({
        message: "Cập nhật CryptoBill thành công",
        data: cryptoBill,
    });
});

/**
 * Hủy một cryptoBill.
 */
const cancelCryptoBill = catchAsync(async (req, res) => {
    const { cryptoBill, box } = await cryptoBillService.cancelCryptoBill(
        req.user,
        req.params.id
    );

    await userLogService.createUserLog({
        userId: req.user.id,
        targetId: cryptoBill._id,
        action: "CANCEL_CRYPTO_BILL",
        details: `**${req.user.name_staff}** đã hủy thanh khoản \`${String(
            cryptoBill._id
        ).slice(-8)}\` *ĐANG XỬ LÝ -> HỦY* trong box \`${box.messengerId}\`.`,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
    });
    res.status(200).json({
        message: "Hủy CryptoBill thành công",
        data: cryptoBill,
    });
});

/**
 * Đảo chiều một cryptoBill (buyer <-> seller).
 */
const switchCryptoBills = catchAsync(async (req, res) => {
    const { cryptoBill, box } = await cryptoBillService.switchCryptoBills(
        req.user,
        req.params.id
    );

    await userLogService.createUserLog({
        userId: req.user.id,
        targetId: cryptoBill._id,
        action: "SWITCH_CRYPTO_BILL",
        details: `**${req.user.name_staff}** đã đảo thanh khoản \`${String(
            cryptoBill._id
        ).slice(-8)}\` trong box \`${box.messengerId}\`.`,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
    });

    res.status(200).json({
        message: "Đảo chiều CryptoBill thành công",
        data: cryptoBill,
    });
});

async function exportCryptoBillsExcel(req, res) {
    try {
        await cryptoBillService.exportCryptoBillsToExcelStream(res, req.query);
    } catch (err) {
        console.error(err);
        if (!res.headersSent)
            res.status(500).json({
                error: "Export crypto bills failed",
                detail: err.message,
            });
        else res.end();
    }
}

module.exports = {
    getCryptoBills,
    getById,
    createCryptoBill,
    updateCryptoBill,
    confirmCryptoBill,
    cancelCryptoBill,
    switchCryptoBills,
    exportCryptoBillsExcel,
};
