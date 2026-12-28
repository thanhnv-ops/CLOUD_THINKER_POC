const express = require("express");
const { roleController } = require("../index.controller");
const {
    createRoleValidator,
    updateRoleValidator,
    roleIdParamValidator,
} = require("./role.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

// Tất cả các route trong module này đều yêu cầu đăng nhập và là admin
router.use(auth, isAdmin);

// --- Routes cho collection ---
router
    .route("/")
    // GET /roles -> Lấy danh sách
    .get(roleController.getRoles)
    // POST /roles -> Tạo mới
    .post(createRoleValidator, validate, roleController.createRole);

// --- Routes cho một tài nguyên cụ thể ---
router
    .route("/:id")
    // PATCH /roles/:id -> Cập nhật
    .patch(updateRoleValidator, validate, roleController.updateRole)
    // DELETE /roles/:id -> Xóa
    .delete(roleIdParamValidator, validate, roleController.deleteRole);

module.exports = router;
