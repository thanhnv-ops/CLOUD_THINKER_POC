const { FeeTransaction } = require("../index.model");
const ApiError = require("../../utils/ApiError");

/**
 * Lấy danh sách tất cả các mức phí giao dịch.
 * @returns {Promise<FeeTransaction[]>}
 */
const queryFees = async () => {
    return FeeTransaction.find({}).sort({ min: 1 }).lean();
};

/**
 * Lấy một mức phí bằng ID.
 * @param {string} id - ID của mức phí.
 * @returns {Promise<FeeTransaction>}
 */
const getFeeById = async (id) => {
    const fee = await FeeTransaction.findById(id);
    if (!fee) {
        throw new ApiError(404, "Không tìm thấy mức phí.");
    }
    return fee;
};

/**
 * Tạo một mức phí mới.
 * @param {object} feeBody - Dữ liệu từ req.body.
 * @returns {Promise<FeeTransaction>}
 */
const createFee = async (feeBody) => {
    // Logic kiểm tra chồng chéo đã được xử lý ở validator
    return FeeTransaction.create(feeBody);
};

/**
 * Cập nhật một mức phí bằng ID.
 * @param {string} id - ID của mức phí.
 * @param {object} updateBody - Dữ liệu cần cập nhật.
 * @returns {Promise<FeeTransaction>}
 */
const updateFeeById = async (id, updateBody) => {
    const fee = await getFeeById(id);

    // Kiểm tra chồng chéo nếu min/max thay đổi
    const newMin = updateBody.min !== undefined ? updateBody.min : fee.min;
    const newMax = updateBody.max !== undefined ? updateBody.max : fee.max;
    if (updateBody.min !== undefined || updateBody.max !== undefined) {
        if (Number(newMax) <= Number(newMin)) {
            throw new ApiError(400, "Max phải lớn hơn Min.");
        }
        const overlappingFee = await FeeTransaction.findOne({
            _id: { $ne: id },
            min: { $lt: newMax },
            max: { $gt: newMin },
        });
        if (overlappingFee) {
            throw new ApiError(
                400,
                "Khoảng phí này bị trùng lặp với một khoảng phí đã tồn tại."
            );
        }
    }

    Object.assign(fee, updateBody);
    await fee.save();
    return fee;
};

/**
 * Xóa một mức phí bằng ID.
 * @param {string} id - ID của mức phí.
 * @returns {Promise<FeeTransaction>}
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
