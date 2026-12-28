const express = require("express");
const { cryptoTransactionController } = require("../index.controller");
const {
    queryCryptoTransactionsValidator,
    createCryptoTransactionValidator,
    updateCryptoTransactionValidator,
    cryptoTransactionIdParamValidator,
} = require("./cryptoTransaction.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

router.use(auth);

router
    .route("/")
    .get(
        queryCryptoTransactionsValidator,
        validate,
        cryptoTransactionController.getCryptoTransactions
    )
    .post(
        createCryptoTransactionValidator,
        validate,
        cryptoTransactionController.createCryptoTransaction
    );

router.get(
    "/crypto-transactions.xlsx",
    isAdmin,
    queryCryptoTransactionsValidator,
    validate,
    (req, res, next) => {
        res.set("Content-Encoding", "identity");
        next();
    },
    cryptoTransactionController.exportCryptoExcel
);

router
    .route("/:id")
    .get(
        cryptoTransactionIdParamValidator,
        validate,
        cryptoTransactionController.getById
    )
    .patch(
        updateCryptoTransactionValidator,
        validate,
        cryptoTransactionController.updateCryptoTransaction
    );

router.patch(
    "/:id/confirm",
    cryptoTransactionIdParamValidator,
    validate,
    cryptoTransactionController.confirmCryptoTransaction
);
router.patch(
    "/:id/cancel",
    cryptoTransactionIdParamValidator,
    validate,
    cryptoTransactionController.cancelCryptoTransaction
);

module.exports = router;
