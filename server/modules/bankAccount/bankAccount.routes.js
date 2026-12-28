const express = require("express");
const bankAccountController = require("./bankAccount.controller");
const {
    createBankAccountValidator,
    updateBankAccountValidator,
} = require("./bankAccount.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

// Tất cả các route trong file này đều yêu cầu đăng nhập
router.use(auth);

router
    .route("/")
    .get(bankAccountController.getBankAccounts)
    .post(
        isAdmin,
        createBankAccountValidator,
        validate,
        bankAccountController.createBankAccount
    );

router
    .route("/:id")
    .get(bankAccountController.getBankAccount)
    .patch(
        isAdmin,
        updateBankAccountValidator,
        validate,
        bankAccountController.updateBankAccount
    )
    .delete(isAdmin, validate, bankAccountController.deleteBankAccount);

module.exports = router;
