const { billService, userLogService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

/**
 * Lấy danh sách bills dựa trên các bộ lọc.
 */
const getBills = catchAsync(async (req, res) => {
    const result = await billService.queryBills(req.query);
    res.status(200).json({
        message: "Lấy danh sách Bills thành công",
        data: result,
    });
});

/**
 * Lấy thông tin chi tiết của một bill.
 */
const getById = catchAsync(async (req, res) => {
    const bill = await billService.getBillById(req.params.id);
    res.status(200).json({
        message: "Lấy chi tiết Bill thành công",
        data: bill,
    });
});

/**
 * Tạo một bill thanh khoản mới.
 */
const createBill = catchAsync(async (req, res) => {
    // Truyền cả đối tượng req để service có thể lấy thông tin cho việc ghi log
    const { buyerBill, sellerBill, box } = await billService.createBill(
        req.user,
        { ...req.body, req }
    );

    if (buyerBill) {
        await userLogService.createUserLog({
            userId: req.user.id,
            targetId: buyerBill._id,
            action: "CREATE_BILL",
            details: `**${req.user.name_staff}** đã tạo thanh khoản \`${String(
                buyerBill._id
            ).slice(-8)}\` trong box \`${box.messengerId}\`.`,
            ipAddress: req.ip,
            userAgent: req.headers["user-agent"],
        });
    }
    if (sellerBill) {
        await userLogService.createUserLog({
            userId: req.user.id,
            targetId: sellerBill._id,
            action: "CREATE_BILL",
            details: `**${req.user.name_staff}** đã tạo thanh khoản \`${String(
                sellerBill._id
            ).slice(-8)}\` trong box \`${box.messengerId}\`.`,
            ipAddress: req.ip,
            userAgent: req.headers["user-agent"],
        });
    }

    res.status(201).json({
        message: "Tạo Bill thành công",
        buyerBill,
        sellerBill,
    });
});

/**
 * Xác nhận một bill.
 */
const confirmBill = catchAsync(async (req, res) => {
    const { bill, box } = await billService.confirmBill(
        req.user,
        req.params.id
    );
    await userLogService.createUserLog({
        userId: req.user.id,
        targetId: bill._id,
        action: "CONFIRM_BILL",
        details: `**${req.user.name_staff}** đã xác nhận thanh khoản \`${String(
            bill._id
        ).slice(-8)}\` *ĐANG XỬ LÝ -> THÀNH CÔNG* trong box \`${
            box.messengerId
        }\`.`,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
    });
    res.status(200).json({
        message: "Xác nhận Bill thành công",
        data: bill,
    });
});

/**
 * Cập nhật một bill.
 */
const updateBill = catchAsync(async (req, res) => {
    const { bill, box } = await billService.updateBill(
        req.user,
        req.params.id,
        req.body
    );
    await userLogService.createUserLog({
        userId: req.user.id,
        targetId: bill._id,
        action: "UPDATE_BILL",
        details: `**${req.user.name_staff}** đã cập nhật thanh khoản \`${String(
            bill._id
        ).slice(-8)}\` trong box \`${box.messengerId}\`.`,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
    });
    res.status(200).json({
        message: "Cập nhật Bill thành công",
        data: bill,
    });
});

/**
 * Hủy một bill.
 */
const cancelBill = catchAsync(async (req, res) => {
    const { bill, box } = await billService.cancelBill(req.user, req.params.id);

    await userLogService.createUserLog({
        userId: req.user.id,
        targetId: bill._id,
        action: "CANCEL_BILL",
        details: `**${req.user.name_staff}** đã hủy thanh khoản \`${String(
            bill._id
        ).slice(-8)}\` *ĐANG XỬ LÝ -> HỦY* trong box \`${box.messengerId}\`.`,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
    });
    res.status(200).json({
        message: "Hủy Bill thành công",
        data: bill,
    });
});

/**
 * Đảo chiều một bill (buyer <-> seller).
 */
const switchBills = catchAsync(async (req, res) => {
    const { bill, box } = await billService.switchBills(
        req.user,
        req.params.id
    );

    await userLogService.createUserLog({
        userId: req.user.id,
        targetId: bill._id,
        action: "SWITCH_BILL",
        details: `**${req.user.name_staff}** đã đảo thanh khoản \`${String(
            bill._id
        ).slice(-8)}\` trong box \`${box.messengerId}\`.`,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
    });

    res.status(200).json({
        message: "Đảo chiều Bill thành công",
        data: bill,
    });
});

async function exportBillsExcel(req, res) {
    try {
        await billService.exportBillsToExcelStream(res, req.query);
    } catch (err) {
        console.error(err);
        if (!res.headersSent)
            res.status(500).json({
                error: "Export bills failed",
                detail: err.message,
            });
        else res.end();
    }
}

module.exports = {
    getBills,
    getById,
    createBill,
    updateBill,
    confirmBill,
    cancelBill,
    switchBills,
    exportBillsExcel,
};
