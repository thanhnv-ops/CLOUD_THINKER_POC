const { webhookService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

const tingee = catchAsync(async (req, res) => {
    // Service sẽ ném ra ApiError nếu chữ ký không hợp lệ, catchAsync sẽ xử lý nó
    const result = await webhookService.handleTingeeWebhook(
        req.headers,
        req.body,
        req
    );
    res.status(200).json(result);
});

const auth = catchAsync(async (req, res) => {
    const user = await webhookService.verifyAuthToken(req.body.token);
    res.status(200).json({
        status: true,
        message: "Xác thực token thành công.",
        user,
    });
});

module.exports = {
    tingee,
    auth,
};
