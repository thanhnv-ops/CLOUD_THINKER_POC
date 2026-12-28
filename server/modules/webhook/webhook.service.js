// src/modules/webhooks/webhook.service.js
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { Setting, Staff } = require("../index.model");
const config = require("../../config");
const ApiError = require("../../utils/ApiError");
const transactionService = require("../transaction/transaction.service");

/**
 * Xử lý webhook từ Tingee, xác thực chữ ký và confirm transaction.
 * @param {object} headers - Đối tượng headers từ request.
 * @param {object} body - Đối tượng body từ request.
 * @param {object} reqForLog - Đối tượng req để ghi log.
 * @returns {Promise<{code: string, message: string}>} - Đối tượng response mà Tingee mong đợi.
 */
const handleTingeeWebhook = async (headers, body, reqForLog) => {
    const xSignature = headers["x-signature"] || headers["http_x_signature"];
    const xTimestamp =
        headers["x-request-timestamp"] || headers["http_x_request_timestamp"];

    if (!xSignature || !xTimestamp)
        return { code: "xx", message: "Thiếu header xác thực." };

    const setting = await Setting.findOne({ uniqueId: 1 }).lean();
    if (!setting?.tingee?.secretToken) {
        // Trả về theo format của Tingee
        return { code: "xx", message: "Thiếu thông tin cấu hình secretToken." };
    }

    // Tái hiện chính xác logic xác thực chữ ký của bạn
    const bodyString = JSON.stringify(body);
    const rawString = `${xTimestamp}:${bodyString}`;
    const computedSignature = crypto
        .createHmac("sha512", setting.tingee.secretToken)
        .update(rawString)
        .digest("hex");

    if (computedSignature !== xSignature) {
        console.warn("Webhook Tingee: Chữ ký không hợp lệ.");
        // Ném lỗi để controller biết và xử lý, thay vì return trực tiếp
        throw new ApiError(403, "Chữ ký không hợp lệ.", { code: "09" });
    }

    // Tái hiện chính xác logic tìm checkCode
    const content = body.content || "";
    const parts = content.split(/\s+/);
    const gdIndex = parts.findIndex((part) => part.toLowerCase() === "gd");

    if (gdIndex !== -1 && gdIndex + 2 < parts.length) {
        const checkCode = parts[gdIndex + 2].substring(0, 8);

        // Gọi đến service của transaction để xử lý, thay vì gọi trực tiếp
        // Giả sử service transaction có hàm confirmByCheckCode
        await transactionService.confirmTransactionService(
            checkCode,
            reqForLog
        );

        return { code: "00", message: "Thành công" };
    } else {
        return { code: "00", message: "Không tìm thấy mã GD trong nội dung" };
    }
};

/**
 * Xác thực một JWT token từ body và trả về thông tin user.
 * @param {string} token - JWT token.
 * @returns {Promise<Staff>}
 */
const verifyAuthToken = async (token) => {
    try {
        const decoded = jwt.verify(token, config.accessTokenSecret);
        const staff = await Staff.findById(decoded.id).lean();

        if (!staff) {
            throw new ApiError(
                404,
                "Không tìm thấy người dùng tương ứng với token này."
            );
        }

        return staff;
    } catch (error) {
        // Xử lý lỗi token hết hạn hoặc không hợp lệ
        if (
            error instanceof jwt.JsonWebTokenError ||
            error instanceof jwt.TokenExpiredError
        ) {
            throw new ApiError(403, "Token không hợp lệ hoặc đã hết hạn.");
        }
        // Ném các lỗi khác
        throw error;
    }
};

module.exports = {
    handleTingeeWebhook,
    verifyAuthToken,
};
