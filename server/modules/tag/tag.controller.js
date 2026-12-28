const { tagService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

const getTags = catchAsync(async (req, res) => {
    const tags = await tagService.queryTags(req.query);
    res.status(200).json({
        message: "Lấy danh sách tags thành công",
        tags: tags,
    });
});

const getTag = catchAsync(async (req, res) => {
    const tag = await tagService.getTagById(req.params.id);
    res.status(200).json({
        message: "Lấy thông tin tag thành công",
        data: tag,
    });
});

const createTag = catchAsync(async (req, res) => {
    const newTag = await tagService.createTag(req.body);
    res.status(201).json({ message: "Tạo tag thành công", data: newTag });
});

const updateTag = catchAsync(async (req, res) => {
    const updatedTag = await tagService.updateTagById(req.params.id, req.body);
    res.status(200).json({
        message: "Cập nhật tag thành công",
        data: updatedTag,
    });
});

const toggleTag = catchAsync(async (req, res) => {
    const toggledTag = await tagService.toggleTagStatus(req.params.id);
    res.status(200).json({
        message: "Thay đổi trạng thái tag thành công",
        data: toggledTag,
    });
});

const deleteTag = catchAsync(async (req, res) => {
    const deletedTag = await tagService.deleteTagById(req.params.id);
    res.status(200).json({ message: "Xóa tag thành công", data: deletedTag });
});

module.exports = {
    getTags,
    getTag,
    createTag,
    updateTag,
    toggleTag,
    deleteTag,
};
