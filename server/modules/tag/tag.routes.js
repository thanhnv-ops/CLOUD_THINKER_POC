const express = require("express");
const { tagController } = require("../index.controller");
const {
    createTagValidator,
    updateTagValidator,
    tagIdParamValidator,
    queryTagsValidator,
} = require("./tag.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

router.route("/").get(queryTagsValidator, validate, tagController.getTags);

router.use(auth);

// --- Routes cho collection ---
// GET /tags -> Lấy danh sách (có thể có phân trang hoặc không)
// POST /tags -> Tạo mới (yêu cầu admin)
router
    .route("/")
    .get(queryTagsValidator, validate, tagController.getTags)
    .post(isAdmin, createTagValidator, validate, tagController.createTag);

// --- Routes cho một tài nguyên cụ thể ---
router
    .route("/:id")
    // GET /tags/:id -> Lấy chi tiết
    .get(tagIdParamValidator, validate, tagController.getTag)
    // PATCH /tags/:id -> Cập nhật (yêu cầu admin)
    .patch(isAdmin, updateTagValidator, validate, tagController.updateTag)
    // DELETE /tags/:id -> Xóa (yêu cầu admin)
    .delete(isAdmin, tagIdParamValidator, validate, tagController.deleteTag);

// --- Route hành động trên một tài nguyên cụ thể ---
// PATCH /tags/:id/toggle-status -> Bật/tắt tag
router.patch(
    "/:id/toggle",
    isAdmin,
    tagIdParamValidator,
    validate,
    tagController.toggleTag
);

module.exports = router;
