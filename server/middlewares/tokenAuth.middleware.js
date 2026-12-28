const config = require("../config"); // 1. Import từ file config chung
const ApiError = require("../utils/ApiError"); // 2. Dùng ApiError để xử lý lỗi nhất quán

/**
 * Middleware xác thực request bằng một API Key tĩnh (Secret Token).
 * Dùng để bảo vệ các endpoint dành cho các dịch vụ nội bộ hoặc bên thứ ba.
 */
const apiKeyAuth = (req, res, next) => {
    try {
        // 3. Xử lý "Bearer" token theo chuẩn
        const authHeader = req.headers["authorization"];

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            // Ném lỗi để global error handler có thể bắt và xử lý
            throw new ApiError(
                401,
                "Unauthorized: Thiếu API Key hoặc định dạng không hợp lệ."
            );
        }

        const providedApiKey = authHeader.split(" ")[1]; // Lấy phần sau chữ "Bearer "
        const systemApiKey = config.secretToken2; // Lấy key từ file config

        // 4. So sánh key một cách an toàn
        if (!providedApiKey || providedApiKey !== systemApiKey) {
            throw new ApiError(401, "Unauthorized: API Key không hợp lệ.");
        }

        // Nếu hợp lệ, cho phép request đi tiếp
        next();
    } catch (error) {
        // Chuyển lỗi cho middleware xử lý lỗi chung
        next(error);
    }
};

module.exports = apiKeyAuth;
