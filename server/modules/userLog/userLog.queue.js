// src/modules/logs/log.queue.js
const Queue = require('bull');
const config = require('../../config'); // Import file config chung

// Tạo và export một hàng đợi mới tên là 'logQueue'
const logQueue = new Queue('logQueue', {
    redis: {
        host: config.redis.host,
        port: config.redis.port,
    },
});

module.exports = logQueue;