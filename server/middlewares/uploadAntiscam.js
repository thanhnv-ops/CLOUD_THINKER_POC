const multer = require("multer");
const storage = multer.memoryStorage(); // file sẽ nằm ở req.file/req.files với buffer
const limits = {
    // optional: giới hạn
    fileSize: 1024 * 1024 * 50, // 50MB/file
};
const fileFilter = (req, file, cb) => {
    // ví dụ cho phép ảnh+video; hoặc anh có thể siết loại file
    const ok = /^(image|video)\//.test(file.mimetype) || true; // cho hết
    if (ok) cb(null, true);
    else cb(new Error("File type not allowed"), false);
};

const upload = multer({ storage, limits, fileFilter });
module.exports = upload;
