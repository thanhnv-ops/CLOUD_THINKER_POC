const { body, param } = require("express-validator");
const Role = require("./role.model");

const createRoleValidator = [
    body("name")
        .trim()
        .notEmpty()
        .withMessage("Tên vai trò là bắt buộc.")
        .custom(async (name) => {
            const role = await Role.findOne({ name });
            if (role) {
                return Promise.reject("Tên vai trò này đã tồn tại.");
            }
        }),
    body("permissions")
        .optional({ checkFalsy: true })
        .isArray()
        .withMessage("Permissions phải là một mảng."),
    body("permissions.*")
        .isMongoId()
        .withMessage("Mỗi permission ID trong mảng phải là MongoID hợp lệ."),
    body("staffId")
        .optional({ checkFalsy: true })
        .isArray()
        .withMessage("StaffId phải là một mảng."),
    body("staffId.*")
        .isMongoId()
        .withMessage("Mỗi staff ID trong mảng phải là MongoID hợp lệ."),
];

const updateRoleValidator = [
    param("id").isMongoId().withMessage("ID của vai trò không hợp lệ."),
    body("name")
        .optional({ checkFalsy: true })
        .trim()
        .notEmpty()
        .withMessage("Tên vai trò không được để trống.")
        .custom(async (name, { req }) => {
            const role = await Role.findOne({
                name,
                _id: { $ne: req.params.id },
            });
            if (role) {
                return Promise.reject("Tên vai trò này đã tồn tại.");
            }
        }),
    body("permissions").optional({ checkFalsy: true }).isArray(),
    body("permissions.*").isMongoId(),
    body("staffId").optional({ checkFalsy: true }).isArray(),
    body("staffId.*").isMongoId(),
];

const roleIdParamValidator = [
    param("id").isMongoId().withMessage("ID của vai trò không hợp lệ."),
];

module.exports = {
    createRoleValidator,
    updateRoleValidator,
    roleIdParamValidator,
};
