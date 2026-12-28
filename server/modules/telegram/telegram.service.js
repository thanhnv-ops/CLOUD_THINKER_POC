const axios = require("axios");
const config = require("../../config"); // Import file config chung

/**
 * Gửi một tin nhắn văn bản đến kênh Telegram mặc định.
 * @param {string} message - Nội dung tin nhắn cần gửi.
 * @returns {Promise<boolean>} - Trả về true nếu thành công, false nếu thất bại.
 */
const sendMessage = async (message) => {
    // Lấy token và chat ID từ file config tập trung
    const { botToken, chatId } = config.telegram;

    if (!botToken || !chatId) {
        console.error(
            "Telegram Service: Bot Token hoặc Chat ID chưa được cấu hình."
        );
        return false;
    }

    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;

    try {
        await axios.post(url, {
            chat_id: chatId,
            text: message,
            parse_mode: "Markdown",
        });
        console.log("Telegram Service: Tin nhắn đã được gửi thành công.");
        return true;
    } catch (error) {
        console.error(
            "Telegram Service: Lỗi khi gửi tin nhắn:",
            error.response?.data || error.message
        );
        return false;
    }
};

module.exports = {
    sendMessage,
};
