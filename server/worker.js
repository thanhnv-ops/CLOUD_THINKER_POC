const { connectDB } = require("./config/mongoose");
const { initializeCustomerWorker } = require("./modules/customer/customer.processor");
const { initializeLogWorker } = require("./modules/userLog/userLog.processor");

console.log('Khởi động tiến trình Worker...');

// Worker cần kết nối tới DB để có thể dùng Models
connectDB();

// Khởi chạy các worker
initializeLogWorker();
initializeCustomerWorker();

console.log('Tất cả các worker đã được khởi tạo.');