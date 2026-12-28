const express = require("express");
const { customerController } = require("../index.controller");
const {
    getCustomersValidator,
    customerIdParamValidator,
    updateCustomerValidator,
    updateTagsForMultipleCustomersValidator,
    checkScamValidator,
    checkScamStkValidator,
} = require("./customer.validator");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/auth");
const isAdmin = require("../../middlewares/isAdmin");
const apiAuthMiddleware = require("../../middlewares/apiAuth");

const router = express.Router();

router.post(
    "/update/:facebookId",
    apiAuthMiddleware,
    customerController.updateCustomerByFacebookId
);

router.get(
    "/facebook/:id",
    customerController.getUserInfo
);

router.use(auth);

// --- Routes cho collection ---
router.get(
    "/",
    getCustomersValidator,
    validate,
    customerController.getCustomers
);

router.post("/create/:facebookId", customerController.createCustomer);

router.patch(
    "/update-tags",
    isAdmin,
    updateTagsForMultipleCustomersValidator,
    validate,
    customerController.updateTag
); // Dùng PATCH

// --- Routes cho việc kiểm tra scam ---
router.post(
    "/check-scam",
    checkScamValidator,
    validate,
    customerController.checkScam
);
router.post(
    "/check-scam/stk",
    checkScamStkValidator,
    validate,
    customerController.checkScamStk
);

// --- Routes cho một tài nguyên cụ thể ---
router
    .route("/:id")
    .get(customerIdParamValidator, validate, customerController.getCustomer)
    .patch(
  
        customerIdParamValidator,
        updateCustomerValidator,
        validate,
        customerController.updateCustomer
    );

// --- Routes hành động trên một tài nguyên cụ thể ---
router.patch(
    "/:id/toggle-whitelist",
    isAdmin,
    customerIdParamValidator,
    validate,
    customerController.toggleWhitelist
);
router.patch(
    "/:id/toggle-blacklist",
    isAdmin,
    customerIdParamValidator,
    validate,
    customerController.toggleBlacklist
);

module.exports = router;
