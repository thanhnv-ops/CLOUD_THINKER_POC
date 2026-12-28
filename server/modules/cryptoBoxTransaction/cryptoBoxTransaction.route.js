// src/modules/boxes/box.routes.js
const express = require("express");
const {
    queryBoxesValidator,
    boxIdParamValidator,
    updateBoxValidator,
    noteValidator,
    facebookIdParamValidator,
    draftBoxValidator,
} = require("./cryptoBoxTransaction.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");
const { cryptoBoxTransactionController } = require("../index.controller");

const router = express.Router();

// Tất cả các route trong module này đều yêu cầu đăng nhập
router.use(auth);

// --- Routes cho collection ---
router.get(
    "/",
    queryBoxesValidator,
    validate,
    cryptoBoxTransactionController.queryBoxes
);
router.get("/note", cryptoBoxTransactionController.getBoxesWithNotes);

router
    .route("/messenger/:id")
    .get(cryptoBoxTransactionController.getBoxDetailByMessengerId)
    .patch(
        updateBoxValidator,
        validate,
        cryptoBoxTransactionController.updateBoxByMessengerId
    );
// --- Route đặc thù không thuộc về một box cụ thể ---
// Lấy lại thông tin của một Customer qua Facebook ID
router.post(
    "/draft",
    draftBoxValidator,
    validate,
    cryptoBoxTransactionController.createDraftBox
);

router.post(
    "/:facebookId/get-messenger",
    facebookIdParamValidator,
    validate,
    cryptoBoxTransactionController.regetMessInfo
);

// --- Routes cho một tài nguyên Box cụ thể ---
router
    .route("/:id")
    .get(boxIdParamValidator, validate, cryptoBoxTransactionController.getBox)
    .patch(
        boxIdParamValidator,
        updateBoxValidator,
        validate,
        cryptoBoxTransactionController.updateBox
    );

// --- Routes cho các tài nguyên con (sub-resources) của một Box ---

router.get(
    "/:id/get-sender",
    boxIdParamValidator,
    validate,
    cryptoBoxTransactionController.getSenderInfo
);

router.post(
    "/:id/add-note",
    boxIdParamValidator,
    noteValidator,
    validate,
    cryptoBoxTransactionController.addNote
);

router.post(
    "/:id/delete-note",
    boxIdParamValidator,
    noteValidator,
    validate,
    cryptoBoxTransactionController.deleteNote
);

// --- Routes hành động (actions) trên một Box cụ thể ---
router.patch(
    "/:id/lock",
    boxIdParamValidator,
    validate,
    cryptoBoxTransactionController.switchLock
);
router.post(
    "/:id/undo",
    boxIdParamValidator,
    validate,
    cryptoBoxTransactionController.undoBox
);
router.post(
    "/:id/get-info",
    boxIdParamValidator,
    validate,
    cryptoBoxTransactionController.regetMessInfo
);

router.post(
    "/messenger/:id/get-info",
    validate,
    cryptoBoxTransactionController.regetMessInfoByMessengerId
);

module.exports = router;
