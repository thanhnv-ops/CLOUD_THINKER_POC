// src/modules/bankAccounts/bankAccount.controller.js
const { bankAccountService } = require("../index.service");
const catchAsync = require("../../utils/catchAsync");

const createBankAccount = catchAsync(async (req, res) => {
    const bankAccount = await bankAccountService.createBankAccount(req.body);
    res.status(201).json({
        message: "Tạo tài khoản ngân hàng thành công",
        data: bankAccount,
    });
});

const getBankAccounts = catchAsync(async (req, res) => {
    const bankAccounts = await bankAccountService.queryBankAccounts();
    res.status(200).json({
        message: "Lấy danh sách tài khoản thành công",
        data: bankAccounts,
    });
});

const getBankAccount = catchAsync(async (req, res) => {
    const bankAccount = await bankAccountService.getBankAccountById(
        req.params.id
    );
    res.status(200).json({
        message: "Lấy thông tin tài khoản thành công",
        data: bankAccount,
    });
});

const updateBankAccount = catchAsync(async (req, res) => {
    const bankAccount = await bankAccountService.updateBankAccountById(
        req.params.id,
        req.body
    );
    res.status(200).json({
        message: "Cập nhật tài khoản thành công",
        data: bankAccount,
    });
});

const deleteBankAccount = catchAsync(async (req, res) => {
    await bankAccountService.deleteBankAccountById(req.params.id);
    res.status(200).json({ message: "Xóa tài khoản ngân hàng thành công" });
});

module.exports = {
    createBankAccount,
    getBankAccounts,
    getBankAccount,
    updateBankAccount,
    deleteBankAccount,
};
