const { Setting } = require("../modules/index.model");
const logQueue = require("../queues/logQueue");

const saveUserLogToQueue = async (
    userId,
    targetId,
    action,
    details,
    req,
    messengerId = "",
    checkCode = ""
) => {
    const setting = await Setting.findOne({ uniqueId: 1 });
    await logQueue.add({
        userId,
        targetId,
        action,
        details,
        ipAddress: req ? req.ip : "",
        userAgent: req ? req.headers["user-agent"] : "",
        messengerId,
        setting,
        checkCode,
    });
};

module.exports = { saveUserLogToQueue };
