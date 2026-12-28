const { Crypto } = require("../index.model");
const ApiError = require("../../utils/ApiError");

/**
 * Lấy danh sách tất cả các ví crypto.
 * @returns {Promise<Crypto[]>}
 */
const queryCryptos = async () => {
    return Crypto.find({}).select("platform wallet status").lean();
};

/**
 * Lấy danh sách tất cả các ví crypto.
 * @returns {Promise<Crypto[]>}
 */
const getCryptos = async () => {
    return Crypto.find({ status: true }).select("platform wallet").lean();
};

/**
 * Lấy thông tin một ví crypto bằng ID.
 * @param {string} id - ID của ví.
 * @returns {Promise<Crypto>}
 */
const getCryptoById = async (id) => {
    const crypto = await Crypto.findById(id);
    if (!crypto) {
        throw new ApiError(404, "Không tìm thấy tài khoản crypto.");
    }
    return crypto;
};

/**
 * Tạo một ví crypto mới.
 * @param {object} cryptoBody - Dữ liệu từ req.body.
 * @returns {Promise<Crypto>}
 */
const createCrypto = async (cryptoBody) => {
    // Logic kiểm tra trùng lặp đã được xử lý ở validator
    return Crypto.create(cryptoBody);
};

/**
 * Cập nhật một ví crypto bằng ID.
 * @param {string} id - ID của ví.
 * @param {object} updateBody - Dữ liệu cần cập nhật.
 * @returns {Promise<Crypto>}
 */
const updateCryptoById = async (id, updateBody) => {
    // Tái sử dụng getCryptoById để kiểm tra xem document có tồn tại không
    const crypto = await getCryptoById(id);

    // Cập nhật các trường
    Object.assign(crypto, updateBody);

    await crypto.save();
    return crypto;
};

/**
 * Xóa một ví crypto bằng ID.
 * @param {string} id - ID của ví.
 * @returns {Promise<Crypto>}
 */
const deleteCryptoById = async (id) => {
    const crypto = await getCryptoById(id);
    return crypto;
};

/**
 * Bật/tắt trạng thái hoạt động của tài khoản
 * @param {string} cryptoId
 * @returns {Promise<Staff>}
 */
const toggleCryptoStatus = async (cryptoId) => {
    const crypto = await getCryptoById(cryptoId);
    crypto.status = !crypto.status;
    await crypto.save();
    console.log(crypto);
    return crypto;
};

module.exports = {
    queryCryptos,
    getCryptoById,
    createCrypto,
    updateCryptoById,
    deleteCryptoById,
    toggleCryptoStatus,
    getCryptos,
};
