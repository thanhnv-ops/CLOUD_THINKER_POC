const express = require("express");
const authRoute = require("./auth/auth.route");
const staffRoute = require("./staff/staff.route");
const bankAccountRoute = require("./bankAccount/bankAccount.routes");
const bankApiRoute = require("./bankApi/bankApi.route");
const billRoute = require("./bill/bill.route");
const boxTransactionRoute = require("./boxTransaction/boxTransaction.route");
const cryptoRoute = require("./crypto/crypto.routes");
const cryptoFeeRoute = require("./cryptoFee/cryptoFee.routes");
const currencyRoute = require("./currency/currency.routes");
const customerRoute = require("./customer/customer.routes");
const feeTransactionRoute = require("./feeTransaction/feeTransaction.routes");
const handoverRoute = require("./handover/handover.route");
const permissionRoute = require("./permission/permission.route");
const roleRoute = require("./role/role.route");
const cookieRoute = require("./cookie/cookie.routes");
const settingRoute = require("./setting/setting.route");
const shiftRoute = require("./shift/shift.routes");
const tagRoute = require("./tag/tag.routes");
const transactionRoute = require("./transaction/transaction.routes");
const getInfoRoute = require("./getInfo/getInfo.route");
const workdayRoute = require("./workday/workday.routes");
const webhookRoute = require("./webhook/webhook.routes");
const statisticRoute = require("./statistic/statistic.routes");
const userLogRoute = require("./userLog/userLog.route");
const quickAnswerRoute = require("./quickAnswer/quickAnswer.routes");
const cryptoBillRoute = require("./cryptoBill/cryptoBill.route");
const cryptoTransactionRoute = require("./cryptoTransaction/cryptoTransaction.route");
const cryptoBoxTransactionRoute = require("./cryptoBoxTransaction/cryptoBoxTransaction.route");
const cryptoStatisticRoute = require("./cryptoStatistic/cryptoStatistic.route");
const antiScamRoute = require("./antiScam/antiScam.route");

const router = express.Router();

const defaultRoutes = [
    {
        path: "/auth",
        route: authRoute,
    },
    {
        path: "/staff",
        route: staffRoute,
    },
    {
        path: "/bank-account",
        route: bankAccountRoute,
    },
    {
        path: "/bank-api",
        route: bankApiRoute,
    },
    {
        path: "/bill",
        route: billRoute,
    },
    {
        path: "/box-transaction",
        route: boxTransactionRoute,
    },
    {
        path: "/crypto",
        route: cryptoRoute,
    },
    {
        path: "/crypto-fee",
        route: cryptoFeeRoute,
    },
    {
        path: "/currency",
        route: currencyRoute,
    },
    {
        path: "/customer",
        route: customerRoute,
    },
    {
        path: "/fee",
        route: feeTransactionRoute,
    },
    {
        path: "/handover",
        route: handoverRoute,
    },
    {
        path: "/permission",
        route: permissionRoute,
    },
    {
        path: "/role",
        route: roleRoute,
    },
    {
        path: "/setting",
        route: settingRoute,
    },
    {
        path: "/cookie",
        route: cookieRoute,
    },
    {
        path: "/shift",
        route: shiftRoute,
    },
    {
        path: "/tag",
        route: tagRoute,
    },
    {
        path: "/transaction",
        route: transactionRoute,
    },
    {
        path: "/get",
        route: getInfoRoute,
    },
    {
        path: "/workday",
        route: workdayRoute,
    },
    {
        path: "/webhook",
        route: webhookRoute,
    },
    {
        path: "/statistic",
        route: statisticRoute,
    },
    {
        path: "/logs",
        route: userLogRoute,
    },
    {
        path: "/quick-answer",
        route: quickAnswerRoute,
    },
    {
        path: "/crypto-bill",
        route: cryptoBillRoute,
    },
    {
        path: "/crypto-transaction",
        route: cryptoTransactionRoute,
    },
    {
        path: "/crypto-box-transaction",
        route: cryptoBoxTransactionRoute,
    },
    {
        path: "/crypto-statistic",
        route: cryptoStatisticRoute,
    },
    {
        path: "/anti-scam",
        route: antiScamRoute,
    },
];

defaultRoutes.forEach((route) => {
    router.use(route.path, route.route);
});

module.exports = router;
