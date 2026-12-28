// src/index.js
const http = require("http");
const config = require("./config");
const { connectDB } = require("./config/mongoose");
const app = require("./config/express");
const socketIO = require("./config/socket");
const {
    startScheduledJobs,
    staffMonthlyStatsJob,
    staffMonthlyKPIShareJob,
} = require("./config/cron");

// Kết nối đến cơ sở dữ liệu
connectDB();

// Tạo server HTTP từ Express app
const server = http.createServer(app);

// Khởi tạo Socket.IO và gắn nó vào server
socketIO.init(server);

// Lắng nghe trên port đã cấu hình
server.listen(config.port, () => {
    console.log(`Server: Đang chạy trên cổng ${config.port}`);
});

// Khởi chạy các công việc đã lên lịch
startScheduledJobs();
staffMonthlyStatsJob.start();
staffMonthlyKPIShareJob.start();

// Xử lý các lỗi không mong muốn
const unexpectedErrorHandler = (error) => {
    console.error(error);
    process.exit(1);
};

process.on("uncaughtException", unexpectedErrorHandler);
process.on("unhandledRejection", unexpectedErrorHandler);