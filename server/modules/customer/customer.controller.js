const { customerService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

const getCustomers = catchAsync(async (req, res) => {
    const result = await customerService.queryCustomers(req.query);
    res.status(200).json({
        message: "Lấy danh sách khách hàng thành công",
        data: result,
    });
});

const getCustomer = catchAsync(async (req, res) => {
    const customer = await customerService.getCustomerById(req.params.id);
    res.status(200).json({
        message: "Lấy thông tin khách hàng thành công",
        data: customer,
    });
});

const updateCustomer = catchAsync(async (req, res) => {
    const customer = await customerService.updateCustomerById(
        req.params.id,
        req.body
    );
    res.status(200).json({
        message: "Cập nhật khách hàng thành công",
        data: customer,
    });
});

const toggleWhitelist = catchAsync(async (req, res) => {
    const customer = await customerService.toggleWhitelist(req.params.id);
    res.status(200).json({
        message: "Cập nhật whitelist thành công",
        data: customer,
    });
});

const toggleBlacklist = catchAsync(async (req, res) => {
    const customer = await customerService.toggleBlacklist(req.params.id);
    res.status(200).json({
        message: "Cập nhật blacklist thành công",
        data: customer,
    });
});

const updateTag = catchAsync(async (req, res) => {
    const { tags, facebookIds } = req.body;
    await customerService.updateTagsForCustomers(facebookIds, tags);
    res.status(200).json({ message: "Cập nhật tags hàng loạt thành công" });
});

const checkScam = catchAsync(async (req, res) => {
    const { facebookId } = req.body;
    const result = await customerService.checkScamByFacebookId(facebookId);
    res.status(200).json(result);
});

const checkScamStk = catchAsync(async (req, res) => {
    const { stk, bankCode } = req.body;
    const result = await customerService.checkScamByStk(stk, bankCode);
    res.status(200).json(result);
});

const updateCustomerByFacebookId = catchAsync(async (req, res) => {
    const { facebookId } = req.params;
    const result = await customerService.updateCustomerByFacebookId(facebookId);
    res.status(200).json({
        status: true,
        message: "Cập nhật khách hàng thành công",
        data: result,
    });
});

const createCustomer = catchAsync(async (req, res) => {
    const customer = await customerService.createCustomer(
        req.params.facebookId
    );
    res.status(200).json({
        message: "Lấy thông tin Facebook thành công",
        data: customer,
    });
});

const getUserInfo = catchAsync(async (req, res) => {
    const result = await customerService.getUserInfo(req.params.id);
    res.status(200).json(result);
});

module.exports = {
    getCustomers,
    getCustomer,
    updateCustomer,
    toggleWhitelist,
    toggleBlacklist,
    updateTag,
    checkScam,
    checkScamStk,
    updateCustomerByFacebookId,
    createCustomer,
    getUserInfo,
};
