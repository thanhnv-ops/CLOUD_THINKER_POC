const { permissionService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

/**
 * Lấy danh sách tất cả các quyền.
 */
const getPermissions = catchAsync(async (req, res) => {
    const permissions = await permissionService.queryPermissions();
    res.status(200).json({
        message: "Lấy danh sách quyền thành công",
        data: permissions,
    });
});

module.exports = {
    getPermissions,
};
