const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const mongoSanitize = require("express-mongo-sanitize");
const path = require("path");
const config = require("./index");
const routes = require("../modules/index.route");
const ApiError = require("../utils/ApiError");

const app = express();

// Cấu hình CORS từ file config
app.use(
    cors({
        origin: config.cors.origins,
        methods: config.cors.methods,
        allowedHeaders: config.cors.allowedHeaders,
    })
);

app.use((req, res, next) => {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    next();
});

app.use(bodyParser.json());
app.use(express.urlencoded({ extended: true }));

// Phục vụ các file tĩnh
app.use("/images", express.static(path.join(__dirname, "../imgs")));

// Bảo mật: Chống NoSQL injection
app.use(mongoSanitize());

// Routes
app.use("/v1", routes);

app.use((req, res, next) => {
    next(new ApiError(404, "Not found"));
});

// Error handler CUỐI CÙNG
app.use((err, req, res, next) => {
    // Nếu response đã gửi header thì chuyển tiếp cho Express xử lý
    if (res.headersSent) return next(err);

    const status = err.statusCode || 500;
    const message = err.message || "Internal server error";

    res.status(status).json({ message });
});

module.exports = app;
