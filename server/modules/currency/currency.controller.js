const { currencyService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

const getCurrencies = catchAsync(async (req, res) => {
    const currencies = await currencyService.queryCurrencies();
    res.status(200).json({
        message: "Lấy danh sách tiền tệ thành công",
        data: currencies,
    });
});

const getCurrency = catchAsync(async (req, res) => {
    const currency = await currencyService.getCurrencyById(req.params.id);
    res.status(200).json({
        message: "Lấy thông tin tiền tệ thành công",
        data: currency,
    });
});

const createCurrency = catchAsync(async (req, res) => {
    const newCurrency = await currencyService.createCurrency(req.body);
    res.status(201).json({
        message: "Tạo loại tiền tệ thành công",
        data: newCurrency,
    });
});

const updateCurrency = catchAsync(async (req, res) => {
    const updatedCurrency = await currencyService.updateCurrencyById(
        req.params.id,
        req.body
    );
    res.status(200).json({
        message: "Cập nhật loại tiền tệ thành công",
        data: updatedCurrency,
    });
});

const deleteCurrency = catchAsync(async (req, res) => {
    const deletedCurrency = await currencyService.deleteCurrencyById(
        req.params.id
    );
    res.status(200).json({
        message: "Xóa loại tiền tệ thành công",
        data: deletedCurrency,
    });
});

module.exports = {
    getCurrencies,
    getCurrency,
    createCurrency,
    updateCurrency,
    deleteCurrency,
};
