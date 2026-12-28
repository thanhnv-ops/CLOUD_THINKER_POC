const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const path = require("path");
const ApiError = require("../../utils/ApiError");
const { Stk, Permission, Staff, BankApi, Role } = require("../index.model");
const config = require("../../config");

const BCRYPT_SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || "10", 10);

/**
 * Helper function để tìm hoặc tạo STK (Số tài khoản)
 * @private
 */
const findOrCreateStk = async (bankId, stk) => {
    const formattedStk = stk.replace(/[^a-zA-Z0-9]/g, "");
    if (!bankId || !formattedStk) {
        throw new ApiError(400, "Thiếu thông tin Bank ID hoặc STK");
    }

    const bank = await BankApi.findById(bankId);
    if (!bank) throw new ApiError(404, "Ngân hàng không tồn tại");

    let bankAccount = await Stk.findOne({
        bankId: bank._id,
        stk: formattedStk,
    });
    if (!bankAccount) {
        bankAccount = await Stk.create({ bankId: bank._id, stk: formattedStk });
    }
    return bankAccount;
};

/**
 * Tạo mới nhân viên
 * @param {object} staffBody - Dữ liệu nhân viên từ request.body
 * @returns {Promise<Staff>}
 */
const createStaff = async (staffBody) => {
    if (await Staff.findOne({ email: staffBody.email })) {
        throw new ApiError(400, "Email đã được sử dụng!");
    }
    const hashedPassword = await bcrypt.hash(
        staffBody.password,
        config.bcryptSaltRounds
    );
    return Staff.create({ ...staffBody, password: hashedPassword });
};

/**
 * Lấy danh sách nhân viên với các bộ lọc
 * @param {object} filters - Các bộ lọc từ query params (ví dụ: { permission: 'create-bill' })
 * @returns {Promise<Staff[]>}
 */
const queryStaffs = async (filters) => {
    let query = {};

    // Logic tìm nhân viên theo quyền
    if (filters.permission) {
        const perDoc = await Permission.findOne({
            slug: filters.permission,
        }).lean();
        if (!perDoc) return [];

        const rolesWithPermission = await Role.find({ permissions: perDoc._id })
            .select("_id")
            .lean();
        if (rolesWithPermission.length === 0) return [];

        query.roles = { $in: rolesWithPermission.map((r) => r._id) };
    }

    // Logic tìm kiếm khác có thể thêm ở đây...
    if ("status" in filters) {
        query.status = filters.status;
    }

    return Staff.find(query)
        .select("name_staff email stks is_admin status")
        .populate({
            path: "stks",
            select: "bankId stk",
            populate: {
                path: "bankId",
                select: "bankName bankCode name",
            },
        })
        .lean();
};

/**
 * Lấy nhân viên bằng ID
 * @param {string} staffId
 * @returns {Promise<Staff>}
 */
const getStaffById = async (staffId) => {
    const staff = await Staff.findById(staffId).populate("bankaccount stks");
    if (!staff) {
        throw new ApiError(404, "Không tìm thấy nhân viên");
    }
    return staff;
};

/**
 * Cập nhật nhân viên bằng ID
 * @param {string} staffId
 * @param {object} updateBody - Dữ liệu cần cập nhật
 * @returns {Promise<Staff>}
 */
const updateStaffById = async (staffId, updateBody = {}) => {
    const {
        name_staff,
        phone_staff,
        email,
        uid_facebook,
        permission_bank, // mong muốn là mảng ObjectId (refs)
        password,
        cf_password,
    } = updateBody;

    // 1) Tồn tại nhân viên?
    const staff = await Staff.findById(staffId);
    if (!staff) {
        throw new ApiError(404, "Không tìm thấy nhân viên!");
    }

    // 3) permission_bank phải là mảng (nếu có)
    let normalizedPermissionBank;
    if (typeof permission_bank !== "undefined") {
        if (!Array.isArray(permission_bank)) {
            throw new ApiError(400, "permission_bank phải là một mảng");
        }
        const toObjectId = (v) => new mongoose.Types.ObjectId(String(v));
        normalizedPermissionBank = [
            ...new Set(permission_bank.filter(Boolean).map(toObjectId)),
        ];
    }

    // 4) Mật khẩu (nếu có)
    if (typeof password !== "undefined" && password !== "") {
        if (password !== cf_password) {
            throw new ApiError(400, "Mật khẩu không khớp!");
        }
        staff.password = await bcrypt.hash(password, 10);
    }

    // 5) Gán có điều kiện (dùng nullish coalescing thay vì ||)
    if (typeof name_staff !== "undefined")
        staff.name_staff = name_staff?.trim?.() ?? name_staff;
    if (typeof phone_staff !== "undefined")
        staff.phone_staff = phone_staff?.trim?.() ?? phone_staff;
    if (typeof email !== "undefined") staff.email = email?.trim?.() ?? email;
    if (typeof uid_facebook !== "undefined") staff.uid_facebook = uid_facebook;
    if (typeof normalizedPermissionBank !== "undefined") {
        staff.permission_bank = normalizedPermissionBank; // mảng ObjectId đã lọc/unique
    }

    await staff.save();
    return staff.toObject(); // trả về plain object nếu cần
};

/**
 * Bật/tắt trạng thái hoạt động của tài khoản
 * @param {string} staffId
 * @returns {Promise<Staff>}
 */
const toggleStaffStatus = async (staffId) => {
    const staff = await getStaffById(staffId);
    staff.status = staff.status === "active" ? "block" : "active";
    await staff.save();
    return staff;
};

/**
 * Cập nhật avatar cho nhân viên
 * @param {string} staffId
 * @param {object} fileData - Thông tin file từ multer
 * @returns {Promise<Staff>}
 */
const updateStaffAvatar = async (staffId, file) => {
    const staff = await getStaffById(staffId);
    const fileUrl = `/images/uploads/${file.filename}`;

    if (staff.avatar) {
        const actualPath = staff.avatar.replace("/images", "/imgs");

        const fullPath = path.join(__dirname, "..", actualPath);

        // fs.unlink(fullPath, err => {
        //     if (err) {
        //         console.log('Không thể xoá ảnh cũ:', err.message);
        //     } else {
        //         console.log('Đã xoá ảnh cũ:', fullPath);
        //     }
        // });
    }

    staff.avatar = fileUrl;
    await staff.save();

    return staff;
};

/**
 * Cập nhật profile cho nhân viên
 * @param {string} staffId
 * @param {object} profileBody - Dữ liệu cần cập nhật
 * @returns {Promise<Staff>}
 */
const updateStaffProfile = async (staffId, profileBody) => {
    const staff = await getStaffById(staffId);
    if (profileBody.bankId && profileBody.stk) {
        const bankAccount = await findOrCreateStk(
            profileBody.bankId,
            profileBody.stk
        );
        staff.bankaccount = bankAccount._id;
    }
    Object.assign(staff, profileBody);
    await staff.save();
    return Staff.findById(staff._id).populate("bankaccount");
};

/**
 * Thêm STK cho nhân viên
 * @param {string} staffId
 * @param {string} bankId
 * @param {string} stk
 * @returns {Promise<Stk>}
 */
const addStkToStaff = async (staffId, bankId, stk) => {
    const bankAccount = await findOrCreateStk(bankId, stk);
    await Staff.updateOne(
        { _id: staffId },
        { $addToSet: { stks: bankAccount._id } }
    );
    return bankAccount;
};

/**
 * Xóa STK khỏi nhân viên
 * @param {string} staffId
 * @param {string} stkId
 * @returns {Promise<void>}
 */
const removeStkFromStaff = async (staffId, stkId) => {
    const bankAccount = await Stk.findById(stkId);
    if (!bankAccount) {
        throw new ApiError(404, "Không tìm thấy tài khoản ngân hàng");
    }
    await Staff.updateOne(
        { _id: staffId },
        { $pull: { stks: bankAccount._id } }
    );
};

module.exports = {
    createStaff,
    queryStaffs,
    getStaffById,
    updateStaffById,
    toggleStaffStatus,
    updateStaffAvatar,
    addStkToStaff,
    removeStkFromStaff,
    updateStaffProfile,
};
