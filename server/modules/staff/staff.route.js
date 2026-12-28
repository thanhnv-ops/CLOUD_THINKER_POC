const express = require("express");
const staffController = require("./staff.controller");
const {
    createStaffValidator,
    updateStaffValidator,
} = require("./staff.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");
const upload = require("../../middlewares/upload");

const router = express.Router();

// Tất cả các route trong file này đều yêu cầu đăng nhập
router.use(auth);

// --- Routes cho người dùng tự quản lý profile ---
router.get("/", staffController.getStaffs);
router
    .route("/profile")
    // .get(staffController.getProfile) // Bạn nên có hàm này
    .patch(validate, staffController.updateProfile);

router.post(
    "/profile/avatar",
    upload.single("image"),
    staffController.uploadAvatar
);

router.post("/profile/stks", staffController.addStk);
router.delete("/profile/stks/:stkId", staffController.removeStk);

// --- Routes cho Admin quản lý tất cả nhân viên ---
// Áp dụng middleware isAdmin cho các route bên dưới
router.use(isAdmin);

router
    .route("/")
    .post(createStaffValidator, validate, staffController.createAccount);

router.get("/all", staffController.getAllStaffs);

router
    .route("/:id")
    .get(staffController.getById)
    .patch(updateStaffValidator, validate, staffController.updateAccount);

router.patch("/:id/toggle", staffController.toggleAccountStatus);

module.exports = router;
