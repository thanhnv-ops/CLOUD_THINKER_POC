const { Tag } = require("../index.model");
const ApiError = require("../../utils/ApiError");

/**
 * Lấy danh sách tags (có hoặc không có phân trang).
 * @param {object} queryParams - Các tham số từ req.query.
 * @returns {Promise<Tag[]|mongoose.PaginateResult>}
 */
const queryTags = async (queryParams) => {
    const { page, limit } = queryParams;

    if (page && limit) {
        // Lấy danh sách có phân trang
        const options = {
            page: parseInt(page),
            limit: parseInt(limit),
            sort: { createdAt: -1 },
            lean: true,
        };
        return Tag.paginate({}, options);
    }

    // Lấy tất cả
    return Tag.find({}).lean();
};

/**
 * Lấy một tag bằng ID.
 * @param {string} id - ID của tag.
 * @returns {Promise<Tag>}
 */
const getTagById = async (id) => {
    const tag = await Tag.findById(id);
    if (!tag) {
        throw new ApiError(404, "Không tìm thấy tag.");
    }
    return tag;
};

/**
 * Tạo một tag mới.
 * @param {object} tagBody - Dữ liệu từ req.body.
 * @returns {Promise<Tag>}
 */
const createTag = async (tagBody) => {
    // Logic kiểm tra trùng lặp đã được xử lý ở validator
    return Tag.create(tagBody);
};

/**
 * Cập nhật một tag bằng ID.
 * @param {string} id - ID của tag.
 * @param {object} updateBody - Dữ liệu cần cập nhật.
 * @returns {Promise<Tag>}
 */
const updateTagById = async (id, updateBody) => {
    const tag = await getTagById(id);
    Object.assign(tag, updateBody);
    await tag.save();
    return tag;
};

/**
 * Bật/tắt trạng thái của một tag.
 * @param {string} id - ID của tag.
 * @returns {Promise<Tag>}
 */
const toggleTagStatus = async (id) => {
    const tag = await getTagById(id);
    tag.isOn = !tag.isOn;
    await tag.save();
    return tag;
};

/**
 * Xóa một tag bằng ID.
 * @param {string} id - ID của tag.
 * @returns {Promise<Tag>}
 */
const deleteTagById = async (id) => {
    const tag = await getTagById(id);
    await tag.deleteOne();
    return tag;
};

module.exports = {
    queryTags,
    getTagById,
    createTag,
    updateTagById,
    toggleTagStatus,
    deleteTagById,
};
