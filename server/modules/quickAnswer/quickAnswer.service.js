const { QuickAnswer } = require("../index.model");
const { getSocket } = require("../../socket/socketHandler");
const ApiError = require("../../utils/ApiError");

/**
 * Lấy danh sách câu trả lời nhanh (có hoặc không có phân trang).
 * @param {object} queryParams - Các tham số từ req.query.
 * @returns {Promise<QuickAnswer[]|mongoose.PaginateResult>}
 */
const queryQuickAnswers = async (queryParams) => {
    const { page, limit } = queryParams;

    if (page && limit) {
        // Lấy danh sách có phân trang
        const options = {
            page: parseInt(page),
            limit: parseInt(limit),
            sort: { createdAt: -1 },
            lean: true,
        };
        return QuickAnswer.paginate({}, options);
    }

    // Lấy tất cả
    return QuickAnswer.find({}).sort({ createdAt: -1 }).lean();
};

/**
 * Lấy một câu trả lời nhanh bằng ID.
 * @param {string} id - ID của câu trả lời.
 * @returns {Promise<QuickAnswer>}
 */
const getQuickAnswerById = async (id) => {
    const quickAnswer = await QuickAnswer.findById(id);
    if (!quickAnswer) {
        throw new ApiError(404, "Không tìm thấy câu trả lời nhanh.");
    }
    return quickAnswer;
};

/**
 * Tạo một câu trả lời nhanh mới.
 * @param {object} body - Dữ liệu từ req.body.
 * @returns {Promise<QuickAnswer>}
 */
const createQuickAnswer = async (body) => {
    const quickAnswer = await QuickAnswer.create(body);
    getSocket().emit("quick_answer", { quickAnswer });
    return quickAnswer;
};

/**
 * Cập nhật một câu trả lời nhanh bằng ID.
 * @param {string} id - ID của câu trả lời.
 * @param {object} updateBody - Dữ liệu cần cập nhật.
 * @returns {Promise<QuickAnswer>}
 */
const updateQuickAnswerById = async (id, updateBody) => {
    const quickAnswer = await getQuickAnswerById(id);
    Object.assign(quickAnswer, updateBody);
    await quickAnswer.save();
    getSocket().emit("quick_answer", { quickAnswer });
    return quickAnswer;
};

/**
 * Xóa một câu trả lời nhanh bằng ID.
 * @param {string} id - ID của câu trả lời.
 * @returns {Promise<QuickAnswer>}
 */
const deleteQuickAnswerById = async (id) => {
    const quickAnswer = await getQuickAnswerById(id);
    await quickAnswer.deleteOne();
    getSocket().emit("quick_answer", {}); // Gửi sự kiện để client cập nhật lại
    return quickAnswer;
};

module.exports = {
    queryQuickAnswers,
    getQuickAnswerById,
    createQuickAnswer,
    updateQuickAnswerById,
    deleteQuickAnswerById,
};
