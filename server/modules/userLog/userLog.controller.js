const userLogService = require("../userLog/userLog.service");
const catchAsync = require("../../utils/catchAsync");

const getLogs = catchAsync(async (req, res) => {
    const result = await userLogService.queryLogs(req.query);
    res.status(200).json({
        message: "Lấy danh sách logs thành công",
        data: result.docs,
        pagination: {
            totalDocs: result.totalDocs,
            totalPages: result.totalPages,
            currentPage: result.page,
            hasNextPage: result.hasNextPage,
            hasPrevPage: result.hasPrevPage,
        },
    });
});

const getBillLogs = catchAsync(async (req, res) => {
    const missingLogs = await userLogService.findMissingBillLogs();
    res.status(200).json({
        message: "Lấy danh sách logs của các bill đã xóa thành công",
        data: missingLogs,
    });
});

module.exports = {
    getLogs,
    getBillLogs,
};
