// src/modules/boxes/box.routes.js
const express = require("express");
const {
    queryBoxesValidator,
    boxIdParamValidator,
    updateBoxValidator,
    noteValidator,
    facebookIdParamValidator,
    draftBoxValidator,
} = require("./boxTransaction.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");
const { boxTransactionController } = require("../index.controller");

const router = express.Router();

// Tất cả các route trong module này đều yêu cầu đăng nhập
router.use(auth);

// --- Routes cho collection ---
router.get(
    "/",
    queryBoxesValidator,
    validate,
    boxTransactionController.queryBoxes
);
router.get("/note", boxTransactionController.getBoxesWithNotes);

// --- Routes cho một tài nguyên Box cụ thể ---
router
    .route("/messenger/:id")
    .get(boxTransactionController.getBoxDetailByMessengerId)
    .patch(
        updateBoxValidator,
        validate,
        boxTransactionController.updateBoxByMessengerId
    );

// --- Route đặc thù không thuộc về một box cụ thể ---
// Lấy lại thông tin của một Customer qua Facebook ID
router.post(
    "/:facebookId/get-fb",
    facebookIdParamValidator,
    validate,
    boxTransactionController.regetFBInfo
);

router.post(
    "/draft",
    draftBoxValidator,
    validate,
    boxTransactionController.createDraftBox
);

// --- Routes cho một tài nguyên Box cụ thể ---
router
    .route("/:id")
    .get(boxIdParamValidator, validate, boxTransactionController.getBox)
    .patch(
        boxIdParamValidator,
        updateBoxValidator,
        validate,
        boxTransactionController.updateBox
    );

// --- Routes cho các tài nguyên con (sub-resources) của một Box ---

router.get(
    "/:id/get-sender",
    boxIdParamValidator,
    validate,
    boxTransactionController.getSenderInfo
);

router.post(
    "/:id/add-note",
    boxIdParamValidator,
    noteValidator,
    validate,
    boxTransactionController.addNote
);

router.post(
    "/:id/delete-note",
    boxIdParamValidator,
    noteValidator,
    validate,
    boxTransactionController.deleteNote
);

// --- Routes hành động (actions) trên một Box cụ thể ---
router.patch(
    "/:id/lock",
    boxIdParamValidator,
    validate,
    boxTransactionController.switchLock
);
router.post(
    "/:id/undo",
    boxIdParamValidator,
    validate,
    boxTransactionController.undoBox
);
router.post(
    "/:id/get-info",
    boxIdParamValidator,
    validate,
    boxTransactionController.regetMessInfo
);

router.post(
    "/messenger/:id/get-info",
    validate,
    boxTransactionController.regetMessInfoByMessengerId
);

module.exports = router;
