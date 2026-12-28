const express = require("express");
const { permissionController } = require("../index.controller");

const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

// Tất cả các route trong module này đều yêu cầu đăng nhập và là admin
router.use(auth, isAdmin);

// GET /permissions -> Lấy danh sách tất cả các quyền
router.get("/", permissionController.getPermissions);

module.exports = router;
