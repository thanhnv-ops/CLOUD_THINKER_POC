const { BankApi } = require("../index.model"); // Điều chỉnh đường dẫn nếu cần

/**
 * Truy vấn danh sách tất cả các ngân hàng.
 * @returns {Promise<BankApi[]>}
 */
const queryBanks = async () => {
    // Sử dụng .lean() để tăng tốc độ cho các query chỉ đọc (read-only)
    return BankApi.find({}).select("bankName bankCode binBank").lean();
};

module.exports = {
    queryBanks,
};
