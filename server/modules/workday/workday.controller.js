const { workdayService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

const getWorkdays = catchAsync(async (req, res) => {
    const workdays = await workdayService.queryWorkdays(req.query);
    res.status(200).json({
        message: "Lấy danh sách ngày làm việc thành công",
        data: workdays,
    });
});

const getWorkday = catchAsync(async (req, res) => {
    const workday = await workdayService.getWorkdayByDate(req.query.date);
    res.status(200).json({
        message: "Lấy chi tiết ngày làm việc thành công",
        data: workday,
    });
});

const startWorkday = catchAsync(async (req, res) => {
    const { workday, handover } = await workdayService.startWorkday(
        req.user,
        req.body
    );
    res.status(201).json({
        status: 201,
        message: "Bắt đầu ngày làm việc thành công",
        data: { workday, handover },
    });
});

const endWorkday = catchAsync(async (req, res) => {
    const { workday, handover } = await workdayService.endWorkday(
        req.user,
        req.body,
        req
    );
    res.status(200).json({
        message: "Kết thúc ngày làm việc thành công",
        data: { workday, handover },
    });
});

module.exports = {
    getWorkdays,
    getWorkday,
    startWorkday,
    endWorkday,
};
