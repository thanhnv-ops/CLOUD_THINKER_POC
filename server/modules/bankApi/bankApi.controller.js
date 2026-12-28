const { bankApiService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

const getBanks = catchAsync(async (req, res) => {
    const banks = await bankApiService.queryBanks();
    res.status(200).json({
        message: "Lấy danh sách ngân hàng thành công",
        data: banks,
    });
});

module.exports = {
    getBanks,
};
