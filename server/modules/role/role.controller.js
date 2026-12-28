// src/modules/roles/role.controller.js
const { roleService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

const getRoles = catchAsync(async (req, res) => {
    const roles = await roleService.queryRoles();
    res.status(200).json({
        message: "Lấy danh sách vai trò thành công",
        data: roles,
    });
});

const createRole = catchAsync(async (req, res) => {
    const role = await roleService.createRole(req.body);
    res.status(201).json({ message: "Tạo vai trò thành công", data: role });
});

const updateRole = catchAsync(async (req, res) => {
    const role = await roleService.updateRole(req.params.id, req.body);
    res.status(200).json({
        message: "Cập nhật vai trò thành công",
        data: role,
    });
});

const deleteRole = catchAsync(async (req, res) => {
    const role = await roleService.deleteRoleById(req.params.id);
    res.status(200).json({ message: "Xóa vai trò thành công", data: role });
});

module.exports = {
    getRoles,
    createRole,
    updateRole,
    deleteRole,
};
