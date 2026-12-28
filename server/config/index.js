const dotenv = require("dotenv");
dotenv.config(); // Tải các biến từ file .env

// Lấy danh sách CORS origins từ biến môi trường, phân tách bằng dấu phẩy
const corsOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(",")
    : [];

module.exports = {
    port: process.env.PORT || 3000,
    mongodbUrl: process.env.MONGODB_URL,
    frontendUrl: process.env.FRONTEND_URL || "https://thantai.tathanhan.vn",
    accessTokenSecret: process.env.ACCESS_TOKEN_SECRET,
    secretToken2: process.env.SECRET_TOKEN2,
    cronSchedule: {
        dailyCleanup: process.env.DAILY_CLEANUP_SCHEDULE || "0 4 * * *", // 4 giờ sáng mỗi ngày
    },
    cors: {
        origins: corsOrigins,
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
        allowedHeaders: ["Content-Type", "Authorization"],
    },
    redis: {
        host: process.env.NODE_ENV === "production" ? "redis" : "127.0.0.1",
        port: 6379,
    },
    telegram: {
        token: process.env.TELEGRAM_BOT_TOKEN,
        chatId: process.env.CHAT_ID,
    },
    secretToken2: process.env.SECRET_TOKEN2,
    bcryptSaltRounds: 10,
    cryptoNum: 100000000,
    AntiScammUrl: process.env.ANTISCAMM_URL || "https://api.app.uytinmang.vn",
    AntiScammToken: process.env.ANTISCAMM_TOKEN,
};
