const express = require("express");
const { getInfoController } = require("../index.controller");
const apiAuthMiddleware = require("../../middlewares/apiAuth");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");

const router = express.Router();

router.get(
    "/check/:code",
    apiAuthMiddleware,
    getInfoController.checkTransaction
);

router.get("/fb-account", apiAuthMiddleware, getInfoController.getGDAccount);

router.get("/banks", apiAuthMiddleware, getInfoController.getBanks);

router.get("/box/:id", apiAuthMiddleware, getInfoController.getTransactions);

router.post("/gen-qr", apiAuthMiddleware, getInfoController.genQr);

router.post("/gen-qr-react", auth, getInfoController.genQr);

router.post("/check-uid", auth, getInfoController.checkUIDFacebook);

router.get("/boxes", apiAuthMiddleware, getInfoController.queryBoxes);

router.get(
    "/crypto-boxes",
    apiAuthMiddleware,
    getInfoController.queryCryptoBoxes
);

router.get("/messenger", auth, isAdmin, getInfoController.getMessengerInfo);

module.exports = router;
