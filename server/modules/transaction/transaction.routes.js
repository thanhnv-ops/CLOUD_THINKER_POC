const express = require("express");
const { transactionController } = require("../index.controller");
const {
    queryTransactionsValidator,
    createTransactionValidator,
    updateTransactionValidator,
    transactionIdParamValidator,
} = require("./transaction.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

router.use(auth);

router
    .route("/")
    .get(
        queryTransactionsValidator,
        validate,
        transactionController.getTransactions
    )
    .post(
        createTransactionValidator,
        validate,
        transactionController.createTransaction
    );

router.get(
    "/transactions.xlsx",
    isAdmin,
    queryTransactionsValidator,
    validate,
    (req, res, next) => { res.set("Content-Encoding", "identity"); next(); },
    transactionController.exportTransactionsExcel
);

router
    .route("/:id")
    .get(transactionIdParamValidator, validate, transactionController.getById)
    .patch(
        updateTransactionValidator,
        validate,
        transactionController.updateTransaction
    );

router.patch(
    "/:id/confirm",
    transactionIdParamValidator,
    validate,
    transactionController.confirmTransaction
);
router.patch(
    "/:id/cancel",
    transactionIdParamValidator,
    validate,
    transactionController.cancelTransaction
);

module.exports = router;
