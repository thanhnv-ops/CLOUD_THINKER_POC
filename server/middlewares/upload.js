const multer = require("multer");
const path = require("path");
const ApiError = require("../utils/ApiError");

// Cấu hình nơi lưu trữ file
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // Luôn đảm bảo thư mục này tồn tại
        cb(null, "imgs/uploads/"); // Nên lưu trong thư mục public để có thể truy cập từ bên ngoài
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        cb(
            null,
            file.fieldname +
                "-" +
                uniqueSuffix +
                path.extname(file.originalname)
        );
    },
});

// Cấu hình Multer với các tùy chọn
const upload = multer({
    storage: storage,
    limits: { fileSize: 2 * 1024 * 1024 }, // Giới hạn file 2MB
    fileFilter: (req, file, cb) => {
        const filetypes = /jpeg|jpg|png|gif/;
        const mimetype = filetypes.test(file.mimetype);
        const extname = filetypes.test(
            path.extname(file.originalname).toLowerCase()
        );

        if (mimetype && extname) {
            return cb(null, true);
        } else {
            // Thay vì new Error, dùng ApiError để controller có thể bắt lỗi một cách nhất quán
            cb(new ApiError(400, "Chỉ cho phép tải lên file hình ảnh!"));
        }
    },
});

module.exports = upload;
