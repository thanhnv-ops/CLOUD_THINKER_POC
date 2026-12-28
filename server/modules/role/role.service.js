const mongoose = require("mongoose");
const { Role, Staff } = require("../index.model");
const ApiError = require("../../utils/ApiError");

/**
 * Lấy danh sách tất cả các vai trò và số lượng nhân viên trong mỗi vai trò.
 * @returns {Promise<Role[]>}
 */
const queryRoles = async () => {
    return Role.aggregate([
        {
            $lookup: {
                from: "staffs", // Tên collection của Staff
                localField: "_id",
                foreignField: "roles",
                as: "staffs",
            },
        },
        {
            $project: {
                name: 1,
                status: 1,
                permissions: 1,
                staffs: {
                    $map: {
                        input: "$staffs",
                        as: "staff",
                        in: "$$staff._id",
                    },
                },
            },
        },
    ]);
};

/**
 * Tạo một vai trò mới và gán nó cho các nhân viên được chỉ định.
 * @param {object} roleBody - Dữ liệu từ req.body.
 * @returns {Promise<Role>}
 */
const createRole = async (roleBody) => {
    const { name, permissions = [], staffId = [] } = roleBody;
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const [role] = await Role.create([{ name, permissions }], { session });
        if (staffId.length > 0) {
            await Staff.updateMany(
                { _id: { $in: staffId } },
                { $addToSet: { roles: role._id } },
                { session }
            );
        }
        await session.commitTransaction();
        return role;
    } catch (error) {
        await session.abortTransaction();
        throw error instanceof ApiError
            ? error
            : new ApiError(500, "Lỗi server.");
    } finally {
        session.endSession();
    }
};

/**
 * Cập nhật một vai trò và đồng bộ lại danh sách nhân viên.
 * @param {string} roleId - ID của vai trò.
 * @param {object} updateBody - Dữ liệu cần cập nhật.
 * @returns {Promise<Role>}
 */
const updateRole = async (roleId, updateBody) => {
    const { name, permissions = [], staffId = [] } = updateBody;
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const role = await Role.findByIdAndUpdate(
            roleId,
            { name, permissions },
            { new: true, session }
        );
        if (!role) throw new ApiError(404, "Không tìm thấy vai trò.");

        await Staff.updateMany(
            { roles: roleId },
            { $pull: { roles: roleId } },
            { session }
        );

        if (staffId.length > 0) {
            await Staff.updateMany(
                { _id: { $in: staffId } },
                { $addToSet: { roles: roleId } },
                { session }
            );
        }

        await session.commitTransaction();
        return role;
    } catch (error) {
        await session.abortTransaction();
        throw error instanceof ApiError
            ? error
            : new ApiError(500, "Lỗi server.");
    } finally {
        session.endSession();
    }
};

/**
 * Xóa một vai trò và gỡ bỏ nó khỏi tất cả các nhân viên.
 * @param {string} roleId - ID của vai trò.
 * @returns {Promise<Role>}
 */
const deleteRoleById = async (roleId) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const role = await Role.findById(roleId).session(session);
        if (!role) throw new ApiError(404, "Không tìm thấy vai trò.");

        // Gỡ bỏ vai trò khỏi tất cả nhân viên
        await Staff.updateMany(
            { roles: roleId },
            { $pull: { roles: roleId } },
            { session }
        );

        // Xóa vai trò
        await role.deleteOne({ session });

        await session.commitTransaction();
        return role;
    } catch (error) {
        await session.abortTransaction();
        throw error instanceof ApiError
            ? error
            : new ApiError(500, "Lỗi server.");
    } finally {
        session.endSession();
    }
};

module.exports = {
    queryRoles,
    createRole,
    updateRole,
    deleteRoleById,
};
