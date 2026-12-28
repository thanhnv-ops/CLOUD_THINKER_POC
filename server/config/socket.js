const { Server } = require("socket.io");
const { verifySocketConnection } = require("../middlewares/validateSocket");
const { initSocket } = require("../socket/socketHandler");
const config = require("./index");

let io = null;

const init = (server) => {
    io = new Server(server, {
        cors: {
            origin: config.cors.origins,
            methods: ["GET", "POST"],
            allowedHeaders: config.cors.allowedHeaders,
        },
    });

    // Sử dụng middleware xác thực cho socket
    io.use(verifySocketConnection);

    // Khởi tạo các handler cho sự kiện socket
    initSocket(io);

    console.log("Socket.IO: Khởi tạo thành công.");
    return io;
};

const getIO = () => {
    if (!io) {
        throw new Error("Socket.io not initialized!");
    }
    return io;
};

module.exports = { init, getIO };
