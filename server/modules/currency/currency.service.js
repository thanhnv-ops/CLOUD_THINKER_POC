const { Currency } = require("../index.model");
const ApiError = require("../../utils/ApiError");

/**
 * Lấy danh sách tất cả các loại tiền tệ.
 * @returns {Promise<Currency[]>}
 */
const queryCurrencies = async () => {
    return Currency.find({}).lean();
};

/**
 * Lấy thông tin một loại tiền tệ bằng ID.
 * @param {string} id - ID của tiền tệ.
 * @returns {Promise<Currency>}
 */
const getCurrencyById = async (id) => {
    const currency = await Currency.findById(id);
    if (!currency) {
        throw new ApiError(404, "Không tìm thấy loại tiền tệ.");
    }
    return currency;
};

/**
 * Tạo một loại tiền tệ mới.
 * @param {object} currencyBody - Dữ liệu từ req.body.
 * @returns {Promise<Currency>}
 */
const createCurrency = async (currencyBody) => {
    // Logic kiểm tra trùng lặp đã được xử lý ở validator
    return Currency.create(currencyBody);
};

/**
 * Cập nhật một loại tiền tệ bằng ID.
 * @param {string} id - ID của tiền tệ.
 * @param {object} updateBody - Dữ liệu cần cập nhật.
 * @returns {Promise<Currency>}
 */
const updateCurrencyById = async (id, updateBody) => {
    // Tái sử dụng getCurrencyById để kiểm tra xem document có tồn tại không
    const currency = await getCurrencyById(id);

    // Cập nhật các trường
    Object.assign(currency, updateBody);

    await currency.save();
    return currency;
};

/**
 * Xóa một loại tiền tệ bằng ID.
 * @param {string} id - ID của tiền tệ.
 * @returns {Promise<Currency>}
 */
const deleteCurrencyById = async (id) => {
    const currency = await getCurrencyById(id);
    await currency.deleteOne();
    return currency;
};

module.exports = {
    queryCurrencies,
    getCurrencyById,
    createCurrency,
    updateCurrencyById,
    deleteCurrencyById,
};
