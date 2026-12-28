const {
    Setting,
    Customer,
    Staff,
    FeeTransaction,
    CryptoFee,
} = require("../index.model");
const facebookService = require("../facebook/facebook.service");
const ApiError = require("../../utils/ApiError");

/**
 * Lấy hoặc tạo document setting duy nhất.
 * @private
 */
const _getOrCreateSetting = async (session = null) => {
    let setting = await Setting.findOne({ uniqueId: 1 }).session(session);
    if (!setting) {
        [setting] = await Setting.create([{ uniqueId: 1 }], { session });
    }
    return setting;
};

/**
 * Lấy thông tin cài đặt.
 * @param {boolean} fullDetails - true để lấy tất cả thông tin, false chỉ lấy thông tin public.
 * @returns {Promise<Setting>}
 */
const getSettings = async (fullDetails = false) => {
    const query = Setting.findOne({ uniqueId: 1 });
    if (fullDetails) {
        query.populate({
            path: "uuidFbs",
            select: "nameCustomer facebookId avatar username",
        });
    } else {
        query.select("fee cryptoFee");
    }
    return query.lean();
};

/**
 * Cập nhật các cài đặt chung.
 */
const updateSettings = async (updateBody) => {
    const {
        lockBox,
        cookie,
        uuidFbs,
        proxy,
        proxy_auth,
        numOfDay,
        isOn,
        tingeeClientId,
        tingeeSecretToken,
        discordBotToken,
        discordChannelId,
        discordChannelId2,
    } = updateBody;

    const setting = await _getOrCreateSetting();
    // Dùng vòng lặp để cập nhật các trường lồng nhau một cách an toàn
    if (typeof lockBox !== "undefined") {
        setting.lockBox = lockBox;
    }

    if (typeof cookie !== "undefined") {
        if (cookie.trim() === "") {
            setting.cookie = { value: "", status: false };
        } else {
            setting.cookie = { value: cookie, status: true };
        }
    }

    if (typeof proxy !== "undefined") {
        setting.proxy.proxy = proxy;
    }

    if (typeof proxy_auth !== "undefined") {
        setting.proxy.proxy_auth = proxy_auth;
    }

    if (typeof uuidFbs !== "undefined") {
        setting.uuidFbs = uuidFbs;
    }

    if (typeof numOfDay !== "undefined") {
        setting.lockBox.numOfDay = numOfDay;
    }

    if (typeof isOn !== "undefined") {
        setting.lockBox.isOn = isOn;
    }

    if (typeof tingeeClientId !== "undefined") {
        setting.tingee.clientId = tingeeClientId;
    }

    if (typeof tingeeSecretToken !== "undefined") {
        setting.tingee.secretToken = tingeeSecretToken;
    }

    if (typeof discordBotToken !== "undefined") {
        setting.discord.botToken = discordBotToken;
    }

    if (typeof discordChannelId !== "undefined") {
        setting.discord.channelId = discordChannelId;
    }

    if (typeof discordChannelId2 !== "undefined") {
        setting.discord.channelId2 = discordChannelId2;
    }

    await setting.save();
    return setting;
};

/**
 * Bật/tắt và cập nhật phí GDTG chung.
 */
const toggleFee = async (amount) => {
    const setting = await _getOrCreateSetting();
    setting.fee.amount = Number(amount);
    const delta = setting.fee.isOn
        ? -Number(setting.fee.amount)
        : Number(amount);
    await FeeTransaction.updateMany({}, { $inc: { feeDefault: delta } });
    setting.fee.isOn = !setting.fee.isOn;
    await setting.save();
    return setting;
};

/**
 * Bật/tắt và cập nhật phí Crypto chung.
 */
const toggleCryptoFee = async (amount) => {
    const setting = await _getOrCreateSetting();
    setting.cryptoFee.amount = Number(amount);
    const delta = setting.cryptoFee.isOn
        ? -Number(setting.cryptoFee.amount)
        : Number(amount);
    await CryptoFee.updateMany({}, { $inc: { feeDefault: delta } });
    setting.cryptoFee.isOn = !setting.cryptoFee.isOn;
    await setting.save();
    return setting;
};

/**
 * Thêm một tài khoản GDTG vào danh sách hệ thống.
 */
const addGdtgAccount = async (facebookId) => {
    const result = await facebookService.getInfo(facebookId);
    if (!result.status)
        throw new ApiError(400, "Lỗi khi lấy thông tin user bản v2.");
    let customer = await Customer.findOne({ facebookId });
    console.log(result);
    if (!customer) {
        customer = await Customer.create({
            facebookId: facebookId,
            nameCustomer: result.data.username,
            avatar: result.data.avatar || "https://tathanhan.com/no-avatar.jpg",
        });
    } else {
        customer.nameCustomer = result.data.username;
        customer.avatar =
            result.data.avatar || "https://tathanhan.com/no-avatar.jpg";
        await customer.save();
    }
    console.log(customer);
    await Setting.updateOne(
        { uniqueId: 1 },
        { $addToSet: { uuidFbs: customer._id } }
    );
    return customer;
};

/**
 * Xóa một tài khoản GDTG khỏi danh sách hệ thống.
 */
const removeGdtgAccount = async (facebookId) => {
    const customer = await Customer.findOne({ facebookId });
    if (!customer)
        throw new ApiError(
            404,
            "Không tìm thấy khách hàng với Facebook ID này."
        );
    await Setting.updateOne(
        { uniqueId: 1 },
        { $pull: { uuidFbs: customer._id } }
    );
    return customer;
};

/**
 * Chỉnh sửa thông tin một tài khoản GDTG.
 */
const editGdtgAccount = async (customerId, updateBody) => {
    const customer = await Customer.findById(customerId);
    if (!customer) throw new ApiError(404, "Không tìm thấy khách hàng.");

    const { facebookId, nameCustomer, username } = updateBody;
    if (facebookId) customer.facebookId = facebookId;
    if (nameCustomer) customer.nameCustomer = nameCustomer;
    if (username) customer.username = username;

    const result = await facebookService.getInfo(customer.facebookId);
    if (result.status) {
        customer.nameCustomer = result.data.username;
        customer.avatar =
            result.data.avatar || "https://tathanhan.com/no-avatar.jpg";
    }

    await customer.save();
    return customer;
};

module.exports = {
    getSettings,
    updateSettings,
    toggleFee,
    toggleCryptoFee,
    addGdtgAccount,
    removeGdtgAccount,
    editGdtgAccount,
};
