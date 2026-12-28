const catchAsync = require("../../utils/catchAsync");
const { getInfoService } = require("../index.service");

const checkTransaction = catchAsync(async (req, res) => {
    const data = await getInfoService.getTransactionByCode(req.params.code);
    res.status(200).json({ status: true, ...data });
});

const getGDAccount = catchAsync(async (req, res) => {
    const accounts = await getInfoService.getSystemGdtgAccounts();
    res.status(200).json({ data: accounts });
});

const getBanks = catchAsync(async (req, res) => {
    const banks = await getInfoService.getSystemBankAccounts();
    res.status(200).json({ data: banks });
});

const getTransactions = catchAsync(async (req, res) => {
    const data = await getInfoService.getBoxDetailsByMessengerId(req.params.id);
    res.status(200).json({ status: true, ...data });
});

const genQr = catchAsync(async (req, res) => {
    const base64Image = await getInfoService.generateVietQR(req.body);
    res.status(200).json({ base64: base64Image });
});

const checkUIDFacebook = catchAsync(async (req, res) => {
    const result = await getInfoService.getFacebookUidFromLink(req.body.link);
    res.status(200).json({ data: result });
});

const queryBoxes = catchAsync(async (req, res) => {
    const data = await getInfoService.queryBoxes(req.query);
    res.status(200).json({ status: true, data });
});

const queryCryptoBoxes = catchAsync(async (req, res) => {
    const data = await getInfoService.queryCryptoBoxes(req.query);
    res.status(200).json({ status: true, data });
});

const getMessengerInfo = catchAsync(async (req, res) => {
    const data = await getInfoService.getMessenger(req.query);
    res.status(200).json({ status: true, data });
});

module.exports = {
    checkTransaction,
    getGDAccount,
    getBanks,
    getTransactions,
    genQr,
    checkUIDFacebook,
    queryBoxes,
    queryCryptoBoxes,
    getMessengerInfo,
};
