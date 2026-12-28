const express = require("express");
const auth = require("../../middlewares/auth");
const { bankApiController } = require("../index.controller");

const router = express.Router();

router.use(auth);

router.get("/", bankApiController.getBanks);

module.exports = router;
