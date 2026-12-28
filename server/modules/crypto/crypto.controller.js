const { cryptoService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

const getTrueCryptos = catchAsync(async (req, res) => {
    const cryptos = await cryptoService.getCryptos();
    res.status(200).json({
        message: "Lấy danh sách crypto thành công",
        data: cryptos,
    });
});

const getCryptos = catchAsync(async (req, res) => {
    const cryptos = await cryptoService.queryCryptos();
    res.status(200).json({
        message: "Lấy danh sách crypto thành công",
        data: cryptos,
    });
});

const getCrypto = catchAsync(async (req, res) => {
    const crypto = await cryptoService.getCryptoById(req.params.id);
    res.status(200).json({
        message: "Lấy thông tin crypto thành công",
        data: crypto,
    });
});

const createCrypto = catchAsync(async (req, res) => {
    const newCrypto = await cryptoService.createCrypto(req.body);
    res.status(201).json({ message: "Tạo crypto thành công", data: newCrypto });
});

const updateCrypto = catchAsync(async (req, res) => {
    const updatedCrypto = await cryptoService.updateCryptoById(
        req.params.id,
        req.body
    );
    res.status(200).json({
        message: "Cập nhật crypto thành công",
        data: updatedCrypto,
    });
});

const deleteCrypto = catchAsync(async (req, res) => {
    const deletedCrypto = await cryptoService.deleteCryptoById(req.params.id);
    res.status(200).json({
        message: "Xóa crypto thành công",
        data: deletedCrypto,
    });
});

const toggleCrypto = catchAsync(async (req, res) => {
    const updatedCrypto = await cryptoService.toggleCryptoStatus(req.params.id);
    res.status(200).json({
        message: "Cập nhật crypto thông tin",
        data: updatedCrypto,
    });
});

module.exports = {
    getCryptos,
    getCrypto,
    createCrypto,
    updateCrypto,
    deleteCrypto,
    toggleCrypto,
    getTrueCryptos,
};
