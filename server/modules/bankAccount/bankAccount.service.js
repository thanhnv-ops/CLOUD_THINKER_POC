const { BankAccount, BankApi } = require("../index.model"); // Điều chỉnh đường dẫn nếu cần
const ApiError = require("../../utils/ApiError");

/**
 * Tạo mới một tài khoản ngân hàng.
 * @param {object} accountBody - Dữ liệu từ request body.
 * @returns {Promise<BankAccount>}
 */
const createBankAccount = async (accountBody) => {
    const { bankId, bankAccount, bankAccountName } = accountBody;

    const bank = await BankApi.findById(bankId);
    if (!bank) {
        throw new ApiError(404, "Ngân hàng không tồn tại");
    }

    const newBankAccountData = {
        bankName: bank.bankName,
        bankCode: bank.bankCode,
        bankAccount,
        bankAccountName,
        binBank: bank.binBank,
    };

    return BankAccount.create(newBankAccountData);
};

/**
 * Truy vấn danh sách tài khoản ngân hàng.
 * @returns {Promise<BankAccount[]>}
 */
const queryBankAccounts = async () => {
    // Mặc định chỉ lấy các tài khoản chưa bị xóa (xóa mềm)
    return BankAccount.find({ isDeleted: false }).select(
        "bankName bankCode bankAccount bankAccountName binBank"
    );
};

/**
 * Lấy một tài khoản ngân hàng bằng ID.
 * @param {string} id - ID của tài khoản.
 * @returns {Promise<BankAccount>}
 */
const getBankAccountById = async (id) => {
    const bankAccount = await BankAccount.findOne({
        _id: id,
        isDeleted: false,
    });
    if (!bankAccount) {
        throw new ApiError(404, "Không tìm thấy tài khoản ngân hàng");
    }
    return bankAccount;
};

/**
 * Cập nhật tài khoản ngân hàng bằng ID.
 * @param {string} id - ID của tài khoản.
 * @param {object} updateBody - Dữ liệu cần cập nhật.
 * @returns {Promise<BankAccount>}
 */
const updateBankAccountById = async (id, updateBody) => {
    const bankAccount = await getBankAccountById(id); // Tái sử dụng để kiểm tra tồn tại
    const { bankId, bankAccount: newStk, bankAccountName } = updateBody;

    const bank = await BankApi.findById(bankId);
    if (!bank) {
        throw new ApiError(404, "Ngân hàng không tồn tại");
    }

    // Cập nhật các trường
    bankAccount.bankName = bank.bankName;
    bankAccount.bankCode = bank.bankCode;
    bankAccount.binBank = bank.binBank;
    bankAccount.bankAccount = newStk;
    bankAccount.bankAccountName = bankAccountName;

    await bankAccount.save();
    return bankAccount;
};

/**
 * Xóa mềm một tài khoản ngân hàng bằng ID.
 * @param {string} id - ID của tài khoản.
 * @returns {Promise<BankAccount>}
 */
const deleteBankAccountById = async (id) => {
    const bankAccount = await getBankAccountById(id);
    bankAccount.isDeleted = true;
    await bankAccount.save();
    return bankAccount;
};

module.exports = {
    createBankAccount,
    queryBankAccounts,
    getBankAccountById,
    updateBankAccountById,
    deleteBankAccountById,
};
