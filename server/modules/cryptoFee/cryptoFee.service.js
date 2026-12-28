const { CryptoFee } = require("../index.model");
const ApiError = require("../../utils/ApiError");

/**
 * Lấy danh sách tất cả các mức phí crypto.
 * @returns {Promise<CryptoFee[]>}
 */
const queryFees = async () => {
    return CryptoFee.find({})
        .select("min max feeDefault")
        .sort({ min: 1 })
        .lean();
};

/**
 * Lấy một mức phí bằng ID.
 * @param {string} id - ID của mức phí.
 * @returns {Promise<CryptoFee>}
 */
const getFeeById = async (id) => {
    const fee = await CryptoFee.findById(id);
    if (!fee) {
        throw new ApiError(404, "Không tìm thấy mức phí.");
    }
    return fee;
};

/**
 * Tạo một mức phí mới.
 * @param {object} feeBody - Dữ liệu từ req.body.
 * @returns {Promise<CryptoFee>}
 */
const createFee = async (feeBody) => {
    // Logic kiểm tra chồng chéo đã được xử lý ở validator
    const feeData = {
        min: Number(feeBody.min).toFixed(4),
        max: Number(feeBody.max).toFixed(4),
        feeDefault: Number(feeBody.feeDefault).toFixed(4),
    };
    return CryptoFee.create(feeData);
};

/**
 * Cập nhật một mức phí bằng ID.
 * @param {string} id - ID của mức phí.
 * @param {object} updateBody - Dữ liệu cần cập nhật.
 * @returns {Promise<CryptoFee>}
 */
const updateFeeById = async (id, updateBody) => {
    const fee = await getFeeById(id);

    if (updateBody.min !== undefined) {
        fee.min = Number(updateBody.min).toFixed(4);
    }
    if (updateBody.max !== undefined) {
        fee.max = Number(updateBody.max).toFixed(4);
    }
    if (updateBody.feeDefault !== undefined) {
        fee.feeDefault = Number(updateBody.feeDefault).toFixed(4);
    }

    await fee.save();
    return fee;
};

/**
 * Xóa một mức phí bằng ID.
 * @param {string} id - ID của mức phí.
 * @returns {Promise<CryptoFee>}
 */
const deleteFeeById = async (id) => {
    const fee = await getFeeById(id);
    await fee.deleteOne();
    return fee;
};

module.exports = {
    queryFees,
    getFeeById,
    createFee,
    updateFeeById,
    deleteFeeById,
};
