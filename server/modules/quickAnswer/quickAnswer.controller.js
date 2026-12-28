const { quickAnswerService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

const getQuickAnswers = catchAsync(async (req, res) => {
    const result = await quickAnswerService.queryQuickAnswers(req.query);
    res.status(200).json({
        message: "Lấy danh sách câu trả lời nhanh thành công",
        quickAnswers: result,
    });
});

const getQuickAnswer = catchAsync(async (req, res) => {
    const quickAnswer = await quickAnswerService.getQuickAnswerById(
        req.params.id
    );
    res.status(200).json({
        message: "Lấy thông tin câu trả lời nhanh thành công",
        quickAnswer,
    });
});

const createQuickAnswer = catchAsync(async (req, res) => {
    const newQuickAnswer = await quickAnswerService.createQuickAnswer(req.body);
    res.status(201).json({
        message: "Tạo câu trả lời nhanh thành công",
        quickAnswer: newQuickAnswer,
    });
});

const updateQuickAnswer = catchAsync(async (req, res) => {
    const updatedQuickAnswer = await quickAnswerService.updateQuickAnswerById(
        req.params.id,
        req.body
    );
    res.status(200).json({
        message: "Cập nhật câu trả lời nhanh thành công",
        quickAnswer: updatedQuickAnswer,
    });
});

const deleteQuickAnswer = catchAsync(async (req, res) => {
    const deletedQuickAnswer = await quickAnswerService.deleteQuickAnswerById(
        req.params.id
    );
    res.status(200).json({
        message: "Xóa câu trả lời nhanh thành công",
        quickAnswer: deletedQuickAnswer,
    });
});

module.exports = {
    getQuickAnswers,
    getQuickAnswer,
    createQuickAnswer,
    updateQuickAnswer,
    deleteQuickAnswer,
};
