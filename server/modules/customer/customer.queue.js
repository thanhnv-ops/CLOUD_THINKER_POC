const { Queue } = require('bullmq');
const config = require('../../config');

const customerQueue = new Queue('customerQueue', {
    connection: {
        host: config.redis.host,
        port: config.redis.port,
    },
});

module.exports = customerQueue;