const express = require("express");
const { quickAnswerController } = require("../index.controller");
const {
    createQuickAnswerValidator,
    updateQuickAnswerValidator,
    quickAnswerIdParamValidator,
    queryQuickAnswersValidator,
} = require("./quickAnswer.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

// Route lấy danh sách không yêu cầu quyền admin, chỉ cần đăng nhập
router.get(
    "/",
    quickAnswerController.getQuickAnswers
);

// Các route còn lại yêu cầu quyền admin
router.use(auth, isAdmin);

// POST /quick-answers -> Tạo mới
router.post(
    "/",
    createQuickAnswerValidator,
    validate,
    quickAnswerController.createQuickAnswer
);

// Routes cho một tài nguyên cụ thể
router
    .route("/:id")
    // GET /quick-answers/:id -> Lấy chi tiết
    .get(
        quickAnswerIdParamValidator,
        validate,
        quickAnswerController.getQuickAnswer
    )
    // PATCH /quick-answers/:id -> Cập nhật
    .patch(
        updateQuickAnswerValidator,
        validate,
        quickAnswerController.updateQuickAnswer
    )
    // DELETE /quick-answers/:id -> Xóa
    .delete(
        quickAnswerIdParamValidator,
        validate,
        quickAnswerController.deleteQuickAnswer
    );

module.exports = router;
