const express = require("express");
const antiScamController = require("./antiScam.controller");
const auth = require("../../middlewares/auth");
const upload = require("../../middlewares/uploadAntiscam");

const router = express.Router();

router.use(auth);

router
    .route("/")
    .get(antiScamController.getScammers)
    .post(upload.array("files"), antiScamController.createScammer);

router
    .route("/:id")
    .patch(upload.array("files"), antiScamController.updateScammer);

module.exports = router;
