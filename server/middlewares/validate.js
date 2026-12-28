// src/middleware/validate.js
const { validationResult } = require("express-validator");

/**
 * Middleware để kiểm tra kết quả validation từ express-validator.
 * Nếu có lỗi, nó sẽ trả về response 400.
 * Nếu không, nó sẽ chuyển sang middleware/controller tiếp theo.
 */
const validate = (req, res, next) => {
    // 1. Lấy kết quả validation từ request
    const errors = validationResult(req);

    // 2. Kiểm tra xem có lỗi nào không
    if (errors.isEmpty()) {
        // Nếu không có lỗi, cho phép đi tiếp
        return next();
    }

    // 3. Nếu có lỗi, trích xuất chúng ra thành một mảng
    const extractedErrors = [];
    errors.array().map((err) => extractedErrors.push(err.msg));

    // 4. Trả về lỗi 400 (Bad Request) cho client
    return res.status(400).json({
        message: extractedErrors[0] || "Dữ liệu đầu vào không hợp lệ",
        errors: extractedErrors,
    });
};

module.exports = validate;
