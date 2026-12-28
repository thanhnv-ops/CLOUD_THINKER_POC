const axios = require("axios");
const config = require("../../config");
const {
    BoxTransaction,
    Setting,
    Transaction,
    CryptoBoxTransaction,
    CryptoTransaction,
} = require("../index.model");
const { getPermissions } = require("../../utils/permission");
const ApiError = require("../../utils/ApiError");

const updateData = async (messengerId) => {
    try {
        const [box, setting] = await Promise.all([
            BoxTransaction.findOne({ messengerId })
                .select(
                    "status messengerId typeBox amount buyer seller senders isEncrypted"
                )
                .populate([
                    { path: "buyer", select: "facebookId nameCustomer avatar" },
                    {
                        path: "seller",
                        select: "facebookId nameCustomer avatar",
                    },
                ])
                .lean(),
            Setting.findOne({ uniqueId: 1 })
                .populate([
                    {
                        path: "uuidFbs",
                        select: "nameCustomer facebookId avatar",
                    },
                ])
                .lean(),
        ]);

        if (!box) {
            return {
                ok: false,
                message: "Không tìm thấy box theo messengerId.",
            };
        }

        if (box.buyer)
            box.buyer.name = box.buyer.nameCustomer ?? box.buyer.name;
        if (box.seller)
            box.seller.name = box.seller.nameCustomer ?? box.seller.name;

        let middleman = [];
        if (setting?.uuidFbs?.length && Array.isArray(box.senders)) {
            const senderSet = new Set(box.senders); // O(1) lookup
            // Tìm người có facebookId nằm trong danh sách senders
            for (const u of setting.uuidFbs) {
                if (u?.facebookId && senderSet.has(u.facebookId)) {
                    middleman.push({
                        facebookId: u.facebookId,
                        name: u.nameCustomer, // thống nhất là "name"
                        avatar: u.avatar,
                    });
                }
            }
        }
        box.middleman = middleman;

        // 4) Lấy transactions của box (trừ status = 3) + bank  (gọn, 1 lần)
        let transactions = await Transaction.find({
            boxId: box._id,
        })
            .select(
                "checkCode amount fee totalAmount status typeFee content bankId created_at"
            )
            .populate([
                {
                    path: "bankId",
                    select: "bankName bankCode bankAccount bankAccountName",
                },
            ])
            .lean();

        transactions = transactions.map((t) => {
            const bank = t.bankId
                ? {
                      bankName: t.bankId.bankName,
                      bankCode: t.bankId.bankCode,
                      stk: t.bankId.bankAccount,
                      name: t.bankId.bankAccountName,
                  }
                : null;
            const { bankId, ...rest } = t;
            return { ...rest, bank };
        });

        const data = { box, transactions };

        const response = await axios.post(
            `${config.AntiScammUrl}/v1/api/boxtransaction/normal`,
            { data },
            {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${config.AntiScammToken}`,
                },
                timeout: 10000, // thêm timeout để tránh treo
            }
        );

        return response.data;
    } catch (e) {
        console.error("updateData error:", e?.message || e);
        return { ok: false, error: e?.message || "Unexpected error" };
    }
};

const updateCryptoData = async (messengerId) => {
    try {
        // 1) Lấy box + setting song song
        const [box, setting] = await Promise.all([
            CryptoBoxTransaction.findOne({ messengerId })
                .select(
                    "status messengerId typeBox amount buyer seller senders isEncrypted"
                )
                .populate([
                    { path: "buyer", select: "facebookId nameCustomer avatar" },
                    {
                        path: "seller",
                        select: "facebookId nameCustomer avatar",
                    },
                ])
                .lean(),
            Setting.findOne({ uniqueId: 1 })
                .populate([
                    {
                        path: "uuidFbs",
                        select: "nameCustomer facebookId avatar",
                    },
                ])
                .lean(),
        ]);

        if (!box) {
            return {
                ok: false,
                message: "Không tìm thấy crypto box theo messengerId.",
            };
        }

        // 2) Chuẩn hóa tên hiển thị
        if (box.buyer)
            box.buyer.name = box.buyer.nameCustomer ?? box.buyer.name;
        if (box.seller)
            box.seller.name = box.seller.nameCustomer ?? box.seller.name;

        // 3) Xác định middleman (O(1) lookup)
        let middleman = [];
        if (setting?.uuidFbs?.length && Array.isArray(box.senders)) {
            const senderSet = new Set(box.senders);
            for (const u of setting.uuidFbs) {
                if (u?.facebookId && senderSet.has(u.facebookId)) {
                    middleman.push({
                        facebookId: u.facebookId,
                        name: u.nameCustomer,
                        avatar: u.avatar,
                    });
                }
            }
        }
        box.middleman = middleman;

        // 4) Lấy transactions + crypto trong 1 lần
        let transactions = await CryptoTransaction.find({ boxId: box._id })
            .select(
                "checkCode amount fee totalAmount status typeFee currency cryptoId created_at"
            )
            .populate([{ path: "cryptoId", select: "platform wallet" }])
            .lean();

        // Chuẩn hóa field `crypto`, bỏ `cryptoId` cho sạch dữ liệu trả về
        transactions = transactions.map((t) => {
            const crypto = t.cryptoId
                ? { platform: t.cryptoId.platform, wallet: t.cryptoId.wallet }
                : null;
            const { cryptoId, ...rest } = t;
            return { ...rest, crypto };
        });

        const data = { box, transactions };

        // 5) Gửi sang AntiScamm
        const response = await axios.post(
            `${config.AntiScammUrl}/v1/api/boxtransaction/crypto`,
            { data },
            {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${config.AntiScammToken}`,
                },
                timeout: 10000,
            }
        );

        return response.data;
    } catch (e) {
        console.error("updateCryptoData error:", e?.message || e);
        return { ok: false, error: e?.message || "Unexpected error" };
    }
};

async function buildDataByMessengerId(messengerId) {
    const [box, setting] = await Promise.all([
        BoxTransaction.findOne({ messengerId })
            .select(
                "status messengerId typeBox amount buyer seller senders isEncrypted"
            )
            .populate([
                { path: "buyer", select: "facebookId nameCustomer avatar" },
                {
                    path: "seller",
                    select: "facebookId nameCustomer avatar",
                },
            ])
            .lean(),
        Setting.findOne({ uniqueId: 1 })
            .populate([
                {
                    path: "uuidFbs",
                    select: "nameCustomer facebookId avatar",
                },
            ])
            .lean(),
    ]);

    if (!box) return null;

    if (box.buyer) box.buyer.name = box.buyer.nameCustomer ?? box.buyer.name;
    if (box.seller)
        box.seller.name = box.seller.nameCustomer ?? box.seller.name;

    let middleman = [];
    if (setting?.uuidFbs?.length && Array.isArray(box.senders)) {
        const senderSet = new Set(box.senders); // O(1) lookup
        // Tìm người có facebookId nằm trong danh sách senders
        for (const u of setting.uuidFbs) {
            if (u?.facebookId && senderSet.has(u.facebookId)) {
                middleman.push({
                    facebookId: u.facebookId,
                    name: u.nameCustomer, // thống nhất là "name"
                    avatar: u.avatar,
                });
            }
        }
    }
    box.middleman = middleman;

    // 4) Lấy transactions của box (trừ status = 3) + bank  (gọn, 1 lần)
    let transactions = await Transaction.find({
        boxId: box._id,
    })
        .select(
            "checkCode amount fee totalAmount status typeFee content bankId created_at"
        )
        .populate([
            {
                path: "bankId",
                select: "bankName bankCode bankAccount bankAccountName",
            },
        ])
        .lean();

    transactions = transactions.map((t) => {
        const bank = t.bankId
            ? {
                  bankName: t.bankId.bankName,
                  bankCode: t.bankId.bankCode,
                  stk: t.bankId.bankAccount,
                  name: t.bankId.bankAccountName,
              }
            : null;
        const { bankId, ...rest } = t;
        return { ...rest, bank };
    });

    return { box, transactions };
}

async function buildCrytoDataByMessengerId(messengerId) {
    const [box, setting] = await Promise.all([
        CryptoBoxTransaction.findOne({ messengerId })
            .select(
                "status messengerId typeBox amount buyer seller senders isEncrypted"
            )
            .populate([
                { path: "buyer", select: "facebookId nameCustomer avatar" },
                {
                    path: "seller",
                    select: "facebookId nameCustomer avatar",
                },
            ])
            .lean(),
        Setting.findOne({ uniqueId: 1 })
            .populate([
                {
                    path: "uuidFbs",
                    select: "nameCustomer facebookId avatar",
                },
            ])
            .lean(),
    ]);

    if (!box) return null;

    if (box.buyer) box.buyer.name = box.buyer.nameCustomer ?? box.buyer.name;
    if (box.seller)
        box.seller.name = box.seller.nameCustomer ?? box.seller.name;

    // 3) Xác định middleman (O(1) lookup)
    let middleman = [];
    if (setting?.uuidFbs?.length && Array.isArray(box.senders)) {
        const senderSet = new Set(box.senders);
        for (const u of setting.uuidFbs) {
            if (u?.facebookId && senderSet.has(u.facebookId)) {
                middleman.push({
                    facebookId: u.facebookId,
                    name: u.nameCustomer,
                    avatar: u.avatar,
                });
            }
        }
    }
    box.middleman = middleman;

    // 4) Lấy transactions của box (trừ status = 3) + bank  (gọn, 1 lần)
    let transactions = await CryptoTransaction.find({ boxId: box._id })
        .select(
            "checkCode amount fee totalAmount status typeFee currency cryptoId created_at"
        )
        .populate([{ path: "cryptoId", select: "platform wallet" }])
        .lean();

    // Chuẩn hóa field `crypto`, bỏ `cryptoId` cho sạch dữ liệu trả về
    transactions = transactions.map((t) => {
        const crypto = t.cryptoId
            ? { platform: t.cryptoId.platform, wallet: t.cryptoId.wallet }
            : null;
        const { cryptoId, ...rest } = t;
        return { ...rest, crypto };
    });
    return { box, transactions };
}

const updateAllData = async () => {
    try {
        const fromVN = new Date("2025-01-01T00:00:00+07:00");
        const boxes = await BoxTransaction.find({
            createdAt: { $gte: fromVN },
        })
            .select("messengerId createdAt")
            .lean();
        const messengerIds = Array.from(
            new Set(boxes.map((b) => b.messengerId).filter(Boolean))
        );
        const chunkSize = 300;
        const batches = [];
        for (let i = 0; i < messengerIds.length; i += chunkSize) {
            batches.push(messengerIds.slice(i, i + chunkSize));
        }
        let i = 0;
        for (const ids of batches) {
            i++;
            const data = await Promise.all(
                ids.map((id) => buildDataByMessengerId(id))
            );

            const response = await axios.post(
                `${config.AntiScammUrl}/v1/api/boxtransaction/bulk/normal`,
                { data },
                {
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${config.AntiScammToken}`,
                    },
                    timeout: 30000,
                }
            );

            console.log(i);
        }
    } catch (error) {
        console.error("updateAllData error:", error);
    }
};

const getScammers = async (query) => {
    try {
        const formattedFilters = new URLSearchParams();

        Object.entries(query).forEach(([key, value]) => {
            if (Array.isArray(value)) {
                value.forEach((item) =>
                    formattedFilters.append(`${key}[]`, item)
                );
            } else if (value) {
                formattedFilters.append(key, value);
            }
        });

        const response = await axios.get(
            `${
                config.AntiScammUrl
            }/v1/api/scammer/crm?${formattedFilters.toString()}`,
            {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${config.AntiScammToken}`,
                },
            }
        );

        return response.data;
    } catch (error) {
        console.error("getScammers error:", error);
        throw error;
    }
};

const createScammer = async (data = {}, files = [], user) => {
    try {
        const formData = new FormData();
        const permissions = await getPermissions(user.id);
        if (
            !permissions.some((p) => p.slug === "create-scammer") &&
            !user.is_admin
        )
            throw new ApiError(403, "Không đủ quyền tạo scammer.");

        Object.entries(data).forEach(([key, value]) => {
            if (value === undefined || value === null) return;

            if (Array.isArray(value)) {
                value.forEach((v) => formData.append(`${key}[]`, v));
            } else {
                formData.append(key, value);
            }
        });

        files.forEach((file) => {
            if (file?.buffer && file?.originalname) {
                const blob = new Blob([file.buffer], {
                    type: file.mimetype || "application/octet-stream",
                });
                formData.append("files", blob, file.originalname);
            } else {
                formData.append("files", file);
            }
        });

        for (const pair of formData.entries()) {
            console.log(pair[0], pair[1]);
        }

        const response = await axios.post(
            `${config.AntiScammUrl}/v1/api/scammer/crm`,
            formData,
            {
                headers: {
                    Authorization: `Bearer ${config.AntiScammToken}`,
                },
            }
        );

        return response.data;
    } catch (error) {
        console.error("createScammer error:", error.response?.data || error);
        throw error;
    }
};

const updateScammer = async (id, data, files = [], user) => {
    try {
        const formData = new FormData();
        const permissions = await getPermissions(user.id);
        if (
            !permissions.some((p) => p.slug === "create-scammer") &&
            !user.is_admin
        )
            throw new ApiError(403, "Không đủ quyền tạo scammer.");

        Object.entries(data).forEach(([key, value]) => {
            if (value === undefined || value === null) return;

            if (Array.isArray(value)) {
                value.forEach((v) => formData.append(`${key}[]`, v));
            } else {
                formData.append(key, value);
            }
        });

        files.forEach((file) => {
            if (file?.buffer && file?.originalname) {
                const blob = new Blob([file.buffer], {
                    type: file.mimetype || "application/octet-stream",
                });
                formData.append("files", blob, file.originalname);
            } else {
                formData.append("files", file);
            }
        });

        for (const pair of formData.entries()) {
            console.log(pair[0], pair[1]);
        }
        console.log(id);
        const response = await axios.put(
            `${config.AntiScammUrl}/v1/api/scammer/crm/${id}`,
            formData,
            {
                headers: {
                    Authorization: `Bearer ${config.AntiScammToken}`,
                },
            }
        );
        return response.data;
    } catch (error) {
        console.error("updateScammer error:", error);
        throw error;
    }
};

module.exports = {
    updateData,
    updateCryptoData,
    updateAllData,
    getScammers,
    createScammer,
    updateScammer,
};
