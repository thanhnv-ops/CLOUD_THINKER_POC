const { cookieService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

const getCookies = catchAsync(async (req, res) => {
    const cookies = await cookieService.queryCookies(req.user);
    res.status(200).json({
        message: "Lấy danh sách cookie thành công",
        data: cookies,
    });
});

const updateCookies = catchAsync(async (req, res) => {
    const cookies = await cookieService.updateCookies(req.body, req.user);
    res.status(200).json({
        message: "Cập nhật cookie thành công",
        data: cookies,
    });
});

module.exports = {
    getCookies,
    updateCookies,
};
