const { Permission, Staff } = require("../index.model");
const ApiError = require("../../utils/ApiError");

/**
 * Lấy danh sách tất cả các quyền trong hệ thống.
 * @returns {Promise<Permission[]>}
 */
const queryPermissions = async () => {
    return Permission.find({}).lean();
};

/**
 * Lấy danh sách các quyền của một nhân viên cụ thể thông qua vai trò (roles) của họ.
 * Đây là một hàm tiện ích quan trọng được nhiều service khác sử dụng để kiểm tra quyền.
 * @param {string} staffId - ID của nhân viên.
 * @returns {Promise<Permission[]>}
 */
const getPermissionsByStaffId = async (staffId) => {
    const staff = await Staff.findById(staffId)
        .populate({
            path: "roles",
            populate: {
                path: "permissions",
                select: "slug name", // Chỉ lấy các trường cần thiết
            },
        })
        .lean();

    if (!staff) {
        throw new ApiError(404, "Không tìm thấy nhân viên.");
    }

    // Dùng Set để đảm bảo các quyền là duy nhất (tránh trùng lặp nếu nhân viên có nhiều vai trò)
    const permissionSet = new Set();
    staff.roles.forEach((role) => {
        role.permissions.forEach((permission) => {
            permissionSet.add(JSON.stringify(permission));
        });
    });

    return Array.from(permissionSet).map((p) => JSON.parse(p));
};

module.exports = {
    queryPermissions,
    getPermissionsByStaffId,
};
