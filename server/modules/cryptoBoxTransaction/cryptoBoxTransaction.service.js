// src/modules/boxes/box.service.js
const {
    Staff,
    CryptoBoxTransaction,
    Customer,
    CryptoTransaction,
    CryptoBill,
    Setting,
    FeeTransaction,
    BoxTransaction,
} = require("../index.model"); // Giả sử có module staff
const config = require("../../config");

const cryptoTransactionService = require("../cryptoTransaction/cryptoTransaction.service");
const cryptoBillService = require("../cryptoBill/cryptoBill.service");
const facebookService = require("../facebook/facebook.service");
const userLogService = require("../userLog/userLog.service");
const customerService = require("../customer/customer.service");
const { getPermissions } = require("../../utils/permission");
const ApiError = require("../../utils/ApiError");
const { getSocket } = require("../../socket/socketHandler");
const mongoose = require("mongoose");
const { updateCryptoData } = require("../antiScam/antiScam.service");
/**
 * Hàm helper private để xây dựng bộ lọc truy vấn cho danh sách Box.
 * @private
 */
const _buildBoxesQueryFilter = async (queryParams) => {
    const filter = {};
    const {
        messengerId,
        tags,
        status,
        buyerFacebookId,
        sellerFacebookId,
        minAmount,
        maxAmount,
        startDate,
        endDate,
        hasNotes,
    } = queryParams;

    if (messengerId) {
        let boxMatchConditions = [
            { messengerId: { $regex: messengerId, $options: "i" } },
        ];
        const customer = await Customer.findOne({
            facebookId: messengerId,
        }).lean();
        if (customer) {
            boxMatchConditions.push({ buyer: customer._id });
            boxMatchConditions.push({ seller: customer._id });
        }
        filter.$or = boxMatchConditions;
    }

    if (status)
        filter.status = { $in: Array.isArray(status) ? status : [status] };
    if (tags && Array.isArray(tags) && tags.length > 0) {
        filter.tags = { $in: tags };
    }

    if (minAmount || maxAmount) {
        filter.amount = {};
        if (minAmount)
            filter.amount.$gte = Number(minAmount * config.cryptoNum);
        if (maxAmount)
            filter.amount.$lte = Number(maxAmount * config.cryptoNum);
    }

    if (startDate || endDate) {
        filter.createdAt = {};
        if (startDate) filter.createdAt.$gte = new Date(startDate);
        if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    if (buyerFacebookId) {
        const buyer = await Customer.findOne({
            facebookId: buyerFacebookId,
        }).lean();
        // Nếu không tìm thấy buyer, đặt điều kiện không thể xảy ra để trả về mảng rỗng
        filter.buyer = buyer ? buyer._id : new mongoose.Types.ObjectId();
    }

    if (sellerFacebookId) {
        const seller = await Customer.findOne({
            facebookId: sellerFacebookId,
        }).lean();
        filter.seller = seller ? seller._id : new mongoose.Types.ObjectId();
    }

    if (hasNotes === "true") {
        filter.notes = { $exists: true, $not: { $size: 0 } };
    }

    return filter;
};

// Helper function để tránh lặp code log
const lockAndLog = async (box, reasonDate) => {
    await CryptoBoxTransaction.updateOne({ _id: box._id }, { status: "lock" });
    // Giả sử Staff model có thể được truy cập vì nó là một module cốt lõi
    // Hoặc tốt hơn là có một staff.service.getSystemUser()
    const user = await Staff.findById(config.systemUserId);
    if (user) {
        await userLogService.createUserLog({
            userId: user._id,
            targetId: box._id,
            action: "SWITCH_CRYPTO_LOCK",
            details: `Hệ thống tự động khóa box \`${
                box.messengerId
            }\` do không hoạt động từ trước ngày ${reasonDate.toLocaleDateString(
                "vi-VN"
            )}.`,
            ipAddress: "",
            userAgent: "",
        });
    }
};

/**
 * Lấy danh sách các Box với phân trang và bộ lọc.
 * @param {object} queryParams - Các tham số truy vấn từ req.query.
 * @returns {Promise<mongoose.PaginateResult>}
 */
const queryBoxes = async (queryParams) => {
    const filter = await _buildBoxesQueryFilter(queryParams);
    const options = {
        page: queryParams.page || 1,
        limit: queryParams.limit || 10,
        sort: { createdAt: -1 },
        populate: [
            {
                path: "buyer",
                select: "nameCustomer facebookId avatar username tags phone",
            },
            {
                path: "seller",
                select: "nameCustomer facebookId avatar username tags phone",
            },
            { path: "tags", select: "slug name color" },
            { path: "buyerTags", select: "slug name color" },
            { path: "sellerTags", select: "slug name color" },
        ],
    };
    return CryptoBoxTransaction.paginate(filter, options);
};

/**
 * Lấy tất cả các Box có chứa ghi chú.
 * @returns {Promise<CryptoBoxTransaction[]>}
 */
const getBoxesWithNotes = async () => {
    return CryptoBoxTransaction.find({
        notes: { $exists: true, $not: { $size: 0 } },
    })
        .sort({ createdAt: -1 })
        .lean();
};

/**
 * Lấy thông tin người gửi (senders) cho một Box.
 * Tự động lấy thông tin từ Facebook nếu chưa có và lưu lại.
 * @param {string} boxId - ID của Box.
 * @returns {Promise<{box: CryptoBoxTransaction, senders: Customer[]}>}
 */
const getSenderInfo = async (boxId) => {
    const setting = await Setting.findOne({ uniqueId: 1 }).lean();
    if (!setting) throw new ApiError(500, "Không tìm thấy cài đặt hệ thống.");

    const box = await CryptoBoxTransaction.findById(boxId).populate([
        {
            path: "buyer",
            select: "facebookId nameCustomer avatar bankAccounts tags phone",
            populate: [{ path: "tags", select: "slug name color" }],
        },
        {
            path: "seller",
            select: "facebookId nameCustomer avatar bankAccounts tags phone",
            populate: [{ path: "tags", select: "slug name color" }],
        },
        { path: "tags", select: "slug name color" },
        { path: "buyerTags", select: "slug name color" },
        { path: "sellerTags", select: "slug name color" },
    ]);
    if (!box) throw new ApiError(404, "Không tìm thấy Box.");

    // Nếu chưa có danh sách senders và box không bị mã hóa, gọi API để lấy
    if ((!box.senders || box.senders.length === 0) && !box.isEncrypted) {
        const result = await facebookService.getMessInfo(box.messengerId);
        if (!result.status) {
            if (result.code === 123) throw new ApiError(400, "Lỗi proxy.");
            if (result.code === 100 && result.subCode === 33)
                throw new ApiError(404, "Box bị mã hóa hoặc không tìm thấy.");
        }
        if (result.status && result.data.length > 0) {
            box.senders = result.data;
            await box.save(); // Lưu lại danh sách senders mới
        }
    }

    const sendersSet = new Set(box.senders);
    if (box.buyer) sendersSet.add(box.buyer.facebookId);
    if (box.seller) sendersSet.add(box.seller.facebookId);

    const senderIds = Array.from(sendersSet);

    // Tìm thông tin customer của các senders
    const sendersInfo = await Customer.find({
        facebookId: { $in: senderIds },
        _id: { $nin: setting.uuidFbs || [] }, // Loại trừ các ID hệ thống
    }).lean();

    return { box, senders: sendersInfo };
};

/**
 * Lấy chi tiết một Box bằng ID, kèm theo tất cả dữ liệu liên quan.
 * Đây là một hàm query "nặng", chỉ dùng khi cần xem chi tiết đầy đủ.
 * @param {string} id - ID của Box.
 * @returns {Promise<{box: object, senderInfo: object[]}>}
 */
const getBoxDetailById = async (id) => {
    // 1. Lấy Box và populate các thông tin cơ bản
    const box = await CryptoBoxTransaction.findById(id).populate([
        { path: "staffId", select: "name_staff email uid_facebook avatar" },
        {
            path: "buyer",
            populate: { path: "tags", select: "slug name color" },
        },
        {
            path: "seller",
            populate: { path: "tags", select: "slug name color" },
        },
        { path: "tags", select: "slug name color" },
        { path: "buyerTags", select: "slug name color" },
        { path: "sellerTags", select: "slug name color" },
    ]);
    if (!box) throw new ApiError(404, "Không tìm thấy Box.");

    // 2. Chạy song song các query để lấy dữ liệu liên quan, tăng hiệu suất
    const [cryptoTransactions, cryptoBills, setting] = await Promise.all([
        CryptoTransaction.find({ boxId: id })
            .sort({ createdAt: -1 })
            .populate([
                {
                    path: "boxId",
                    select: "amount messengerId notes status typeBox senders buyer seller isEncrypted",
                    populate: [
                        {
                            path: "buyer",
                            select: "facebookId nameCustomer avatar bankAccounts tags phone",
                            populate: [
                                { path: "tags", select: "slug name color" },
                            ],
                        },
                        {
                            path: "seller",
                            select: "facebookId nameCustomer avatar bankAccounts tags phone",
                            populate: [
                                { path: "tags", select: "slug name color" },
                            ],
                        },
                        { path: "tags", select: "slug name color" },
                        { path: "buyerTags", select: "slug name color" },
                        { path: "sellerTags", select: "slug name color" },
                    ],
                },
                {
                    path: "staffId",
                    select: "name_staff email uid_facebook avatar",
                },
                {
                    path: "cryptoId",
                    select: "platform wallet",
                },
            ]),
        CryptoBill.find({ boxId: id })
            .sort({ createdAt: -1 })
            .populate([
                {
                    path: "staffId",
                    select: "name_staff email uid_facebook avatar",
                },
                {
                    path: "boxId",
                    select: "amount messengerId notes status typeBox senders buyer seller isEncrypted",
                    populate: [
                        {
                            path: "buyer",
                            select: "facebookId nameCustomer avatar bankAccounts tags phone",
                            populate: [
                                { path: "tags", select: "slug name color" },
                            ],
                        },
                        {
                            path: "seller",
                            select: "facebookId nameCustomer avatar bankAccounts tags phone",
                            populate: [
                                { path: "tags", select: "slug name color" },
                            ],
                        },
                        { path: "tags", select: "slug name color" },
                        { path: "buyerTags", select: "slug name color" },
                        { path: "sellerTags", select: "slug name color" },
                    ],
                },
            ]),
        Setting.findOne({ uniqueId: 1 }).lean(),
    ]);

    // 3. Xử lý logic lấy thông tin người gửi (sender)
    const sendersSet = new Set(box.senders);
    if (box.buyer) sendersSet.add(box.buyer.facebookId);
    if (box.seller) sendersSet.add(box.seller.facebookId);
    const senderIds = Array.from(sendersSet);

    const foundCustomers = await Customer.find({
        facebookId: { $in: senderIds },
        _id: { $nin: setting.uuidFbs || [] },
    }).lean();

    // Tạo một map để tra cứu customer dễ dàng
    const customerMap = new Map(foundCustomers.map((c) => [c.facebookId, c]));
    const excludedIds = ["100003277523201", "100004703820246"];
    const senderInfo = senderIds
        .filter((fbId) => !excludedIds.includes(fbId))
        .map((fbId) => customerMap.get(fbId) || { facebookId: fbId }); // Trả về object tạm nếu chưa có customer

    // 4. Gộp tất cả dữ liệu lại
    const boxObject = box.toObject();
    boxObject.transactions = cryptoTransactions;
    boxObject.bills = cryptoBills;

    return { box: boxObject, senderInfo };
};

const getBoxDetailByMessengerId = async (messengerId) => {
    // 1. Lấy Box và populate các thông tin cơ bản
    const box = await CryptoBoxTransaction.findOne({
        messengerId: messengerId,
    }).populate([
        { path: "staffId", select: "name_staff email uid_facebook avatar" },
        {
            path: "buyer",
            populate: { path: "tags", select: "slug name color" },
        },
        {
            path: "seller",
            populate: { path: "tags", select: "slug name color" },
        },
        { path: "tags", select: "slug name color" },
        { path: "buyerTags", select: "slug name color" },
        { path: "sellerTags", select: "slug name color" },
    ]);
    if (!box) throw new ApiError(404, "Không tìm thấy Box.");

    // 2. Chạy song song các query để lấy dữ liệu liên quan, tăng hiệu suất
    const [cryptoTransactions, cryptoBills, setting] = await Promise.all([
        CryptoTransaction.find({ boxId: box._id })
            .sort({ createdAt: -1 })
            .populate([
                {
                    path: "boxId",
                    select: "amount messengerId notes status typeBox senders buyer seller isEncrypted",
                    populate: [
                        {
                            path: "buyer",
                            select: "facebookId nameCustomer avatar bankAccounts tags phone",
                            populate: [
                                { path: "tags", select: "slug name color" },
                            ],
                        },
                        {
                            path: "seller",
                            select: "facebookId nameCustomer avatar bankAccounts tags phone",
                            populate: [
                                { path: "tags", select: "slug name color" },
                            ],
                        },
                        { path: "tags", select: "slug name color" },
                        { path: "buyerTags", select: "slug name color" },
                        { path: "sellerTags", select: "slug name color" },
                    ],
                },
                {
                    path: "staffId",
                    select: "name_staff email uid_facebook avatar",
                },
                {
                    path: "cryptoId",
                    select: "platform wallet",
                },
            ]),
        CryptoBill.find({ boxId: box._id })
            .sort({ createdAt: -1 })
            .populate([
                {
                    path: "staffId",
                    select: "name_staff email uid_facebook avatar",
                },
                {
                    path: "boxId",
                    select: "amount messengerId notes status typeBox senders buyer seller isEncrypted",
                    populate: [
                        {
                            path: "buyer",
                            select: "facebookId nameCustomer avatar bankAccounts tags phone",
                            populate: [
                                { path: "tags", select: "slug name color" },
                            ],
                        },
                        {
                            path: "seller",
                            select: "facebookId nameCustomer avatar bankAccounts tags phone",
                            populate: [
                                { path: "tags", select: "slug name color" },
                            ],
                        },
                        { path: "tags", select: "slug name color" },
                        { path: "buyerTags", select: "slug name color" },
                        { path: "sellerTags", select: "slug name color" },
                    ],
                },
            ]),
        Setting.findOne({ uniqueId: 1 }).lean(),
    ]);

    // 3. Xử lý logic lấy thông tin người gửi (sender)
    const sendersSet = new Set(box.senders);
    if (box.buyer) sendersSet.add(box.buyer.facebookId);
    if (box.seller) sendersSet.add(box.seller.facebookId);
    const senderIds = Array.from(sendersSet);

    const foundCustomers = await Customer.find({
        facebookId: { $in: senderIds },
        _id: { $nin: setting.uuidFbs || [] },
    }).lean();

    // Tạo một map để tra cứu customer dễ dàng
    const customerMap = new Map(foundCustomers.map((c) => [c.facebookId, c]));
    const excludedIds = ["100003277523201", "100004703820246"];
    const senderInfo = senderIds
        .filter((fbId) => !excludedIds.includes(fbId))
        .map((fbId) => customerMap.get(fbId) || { facebookId: fbId }); // Trả về object tạm nếu chưa có customer

    // 4. Gộp tất cả dữ liệu lại
    const boxObject = box.toObject();
    boxObject.transactions = cryptoTransactions;
    boxObject.bills = cryptoBills;

    return { box: boxObject, senderInfo };
};

const createDraftBox = async (data, user) => {
    const { messengerId } = data;
    const box = await CryptoBoxTransaction.create({
        messengerId,
        staffId: user.id,
        status: "draft",
    });
    return box;
};

/**
 * Hoàn tác (undo) một Box về trạng thái trước đó.
 * Logic nghiệp vụ rất phức tạp, cần được bao bọc trong cryptoTransaction.
 * @param {object} user - Người dùng thực hiện.
 * @param {string} boxId - ID của Box cần hoàn tác.
 * @param {object} reqForLog - Đối tượng req để ghi log.
 * @returns {Promise<CryptoBoxTransaction>}
 */
const undoBox = async (user, boxId, reqForLog) => {
    const permissions = await getPermissions(user.id);
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const staff = await Staff.findById(user.id).session(session);
        if (
            !permissions.some((p) => p.slug === "create-transaction") &&
            !staff.is_admin
        )
            throw new ApiError(403, "Không đủ quyền.");
        const box = await CryptoBoxTransaction.findById(boxId).session(session);

        // 1. Kiểm tra các điều kiện ban đầu
        if (!box || box.status === "lock")
            throw new ApiError(400, "Box không tìm thấy hoặc đã bị khoá.");
        if (box.status === "complete" && !staff.is_admin)
            throw new ApiError(
                403,
                "Chỉ admin mới có quyền hoàn tác box đã hoàn thành."
            );

        const cryptoTransactions = await CryptoTransaction.find({
            boxId: box._id,
            status: { $ne: 1 },
        })
            .sort({ createdAt: -1 })
            .session(session);
        if (cryptoTransactions.length === 0)
            throw new ApiError(400, "Box không có giao dịch nào để hoàn tác.");

        let logContent = `**${staff.name_staff}** đã hoàn tác box \`${box.messengerId}\`.`;
        const latestTransaction = cryptoTransactions[0];

        // 2. Phân luồng xử lý dựa trên trạng thái của giao dịch gần nhất
        if (latestTransaction.status === 8 || latestTransaction.status === 2) {
            // Đã hoàn thành hoặc hoàn thành 1 phần
            if (!staff.is_admin)
                throw new ApiError(
                    403,
                    "Không thể hoàn lại thanh khoản đã hoàn thành."
                );

            // ... Logic hoàn tác CryptoBill và cập nhật lại amount của Box ...
            const latestCryptoBill = await CryptoBill.findOne({
                boxId: box._id,
                status: { $ne: 3 },
            })
                .sort({ createdAt: -1 })
                .session(session);
            if (latestCryptoBill) {
                box.amount +=
                    latestCryptoBill.amount + (latestCryptoBill.bonus || 0);
                latestCryptoBill.status = 1; // Về trạng thái chờ xử lý
                await latestCryptoBill.save({ session });
                // Xử lý cryptoBill cặp
                if (latestCryptoBill.cryptoBillId) {
                    const counterpartCryptoBill = await CryptoBill.findById(
                        latestCryptoBill.cryptoBillId
                    ).session(session);
                    if (counterpartCryptoBill) {
                        if (counterpartCryptoBill.status === 2)
                            box.amount +=
                                counterpartCryptoBill.amount +
                                (counterpartCryptoBill.bonus || 0);
                        counterpartCryptoBill.status = 1;
                        await counterpartCryptoBill.save({ session });
                    }
                }
            }
            if (latestTransaction.status === 2) {
                box.status = "active";
                await CryptoTransaction.updateMany(
                    {
                        boxId: box._id,
                        flag: latestTransaction.flag,
                        status: { $in: [2, 6, 8] },
                    },
                    { status: 7 },
                    { session }
                );
            }

            await box.save({ session });

            // Đánh dấu tất cả các giao dịch thuộc box này về trạng thái 7
            await CryptoTransaction.updateMany(
                {
                    boxId: box._id,
                    $and: [{ status: { $in: [6, 8] } }, { status: { $ne: 3 } }],
                },
                { status: 7 },
                { session }
            );
            logContent = `**${staff.name_staff}** đã khôi phục giao dịch \`${latestTransaction.checkCode}\` *HOÀN THÀNH/HOÀN THÀNH 1 PHẦN -> ĐANG XỬ LÝ* trong box \`${box.messengerId}\`.`;
        } else if (latestTransaction.status === 7) {
            // Đang xử lý
            const cryptoBill = await CryptoBill.findOne({
                boxId: box._id,
                status: 1,
            })
                .populate([{ path: "cryptoBillId" }])
                .session(session);

            if (
                cryptoBill.cryptoBillId &&
                cryptoBill.cryptoBillId.status === 2
            ) {
                const updateCryptoBill = await CryptoBill.findById(
                    cryptoBill.cryptoBillId._id
                ).session(session);
                updateCryptoBill.status = 1;
                box.amount += updateCryptoBill.amount + updateCryptoBill.bonus;
                await box.save({ session });
                await updateCryptoBill.save({ session });
            } else {
                await CryptoBill.deleteMany(
                    {
                        boxId: box._id,
                        $and: [
                            { status: { $in: [1] } },
                            { status: { $ne: 3 } },
                        ],
                    },
                    { session }
                );

                // Tổng hợp số tiền từ tất cả cryptoTransaction có trạng thái 6, 7, 8
                const result = await CryptoTransaction.aggregate([
                    { $match: { boxId: box._id, status: { $in: [6, 7, 8] } } },
                    { $group: { _id: null, totalAmount: { $sum: "$amount" } } },
                ]).session(session);
                const totalAmount =
                    result.length > 0 ? result[0].totalAmount : 0;
                let paidAmount = totalAmount - box.amount; // Số tiền đã thanh toán

                // Lấy danh sách cryptoTransaction có status = 7 theo thứ tự cũ nhất trước
                const cryptoTransactionsToUpdate = await CryptoTransaction.find(
                    {
                        boxId: box._id,
                        status: 7,
                    }
                )
                    .sort({ createdAt: 1 })
                    .session(session);

                if (box.amount === 0) {
                    // Nếu số dư trong box là 0, tất cả giao dịch trạng thái 7 chuyển thành 2
                    await CryptoTransaction.updateMany(
                        { boxId: box._id, status: 7 },
                        { status: 2 },
                        { session }
                    );
                } else if (paidAmount > 0) {
                    // Nếu đã thanh toán nhiều hơn số dư hiện tại, cập nhật trạng thái giao dịch
                    const bulkOps = [];
                    for (const cryptoTransaction of cryptoTransactionsToUpdate) {
                        paidAmount -= cryptoTransaction.amount;
                        bulkOps.push({
                            updateOne: {
                                filter: { _id: cryptoTransaction._id },
                                update: { status: 8 },
                            },
                        });
                        if (paidAmount <= 0) break; // Dừng khi số tiền còn lại không đủ để trừ tiếp
                    }

                    if (bulkOps.length > 0) {
                        await CryptoTransaction.bulkWrite(bulkOps, { session });
                    }

                    // Đổi trạng thái tất cả các cryptoTransaction còn lại từ 7 sang 6
                    await CryptoTransaction.updateMany(
                        { boxId: box._id, status: 7 },
                        { status: 6 },
                        { session }
                    );
                } else if (paidAmount === 0) {
                    await CryptoTransaction.updateMany(
                        { boxId: box._id, status: 7 },
                        { status: 6 },
                        { session }
                    );
                }
            }
            logContent = `**${staff.name_staff}** đã khôi phục giao dịch \`${latestTransaction.checkCode}\` *ĐANG XỬ LÝ -> ĐÃ NHẬN* trong box \`${box.messengerId}\`.`;
        } else if (latestTransaction.status === 6) {
            const hasStatus8 = cryptoTransactions.some(
                (cryptoTransaction) => cryptoTransaction.status === 8
            );
            if (hasStatus8) {
                const lastestCryptoBill = await CryptoBill.findOne({
                    boxId: box._id,
                    status: { $ne: 3 },
                })
                    .sort({ createdAt: -1 })
                    .session(session);

                if (lastestCryptoBill) {
                    lastestCryptoBill.status = 1;
                    box.amount +=
                        lastestCryptoBill.amount + lastestCryptoBill.bonus;
                    await lastestCryptoBill.save({ session });

                    // Nếu cryptoBill có liên kết với một cryptoBill khác, cập nhật cryptoBill đó
                    if (lastestCryptoBill.cryptoBillId) {
                        const includedCryptoBill = await CryptoBill.findById(
                            lastestCryptoBill.cryptoBillId
                        ).session(session);
                        if (includedCryptoBill) {
                            includedCryptoBill.status = 1;
                            box.amount +=
                                includedCryptoBill.amount +
                                includedCryptoBill.bonus;
                            await includedCryptoBill.save({ session });
                        }
                    }
                }

                await box.save({ session });

                // Đánh dấu tất cả các giao dịch thuộc box này về trạng thái 7
                await CryptoTransaction.updateMany(
                    { boxId: box._id, status: { $in: [2, 6, 8], $ne: 3 } },
                    { status: 7 },
                    { session }
                );

                const firstStatus8 = cryptoTransactions.find(
                    (cryptoTransaction) => cryptoTransaction.status === 8
                );

                logContent = `**${staff.name_staff}** đã khôi phục giao dịch \`${firstStatus8.checkCode}\` *HOÀN THÀNH 1 PHẦN  -> ĐANG XỬ LÝ* trong box \`${box.messengerId}\`.`;
            } else {
                latestTransaction.status = 1;
                box.amount -= latestTransaction.amount;
                await latestTransaction.save({ session });
                await box.save({ session });

                logContent = `**${staff.name_staff}** đã khôi phục giao dịch \`${latestTransaction.checkCode}\` *ĐÃ NHẬN -> CHƯA NHẬN* trong box \`${box.messengerId}\`.`;
            }
        } else if (latestTransaction.status === 3) {
            latestTransaction.status = 1;
            latestTransaction.created_at = new Date().toISOString();

            const fees = await FeeTransaction.find({})
                .sort({ min: 1 })
                .session(session);
            const feeItem = fees.find(
                (item) =>
                    latestTransaction.amount >= item.min &&
                    latestTransaction.amount <= item.max
            );
            if (feeItem) {
                if (latestTransaction.typeFee === "buyer") {
                    latestTransaction.totalAmount -=
                        latestTransaction.fee - feeItem.feeDefault;
                    latestTransaction.fee = feeItem.feeDefault;
                } else if (latestTransaction.typeFee === "seller") {
                    latestTransaction.fee = feeItem.feeDefault;
                    latestTransaction.amount =
                        latestTransaction.totalAmount - feeItem.feeDefault;
                } else if (latestTransaction.typeFee === "split") {
                    latestTransaction.totalAmount -=
                        latestTransaction.fee / 2 - feeItem.feeDefault / 2;
                    latestTransaction.amount =
                        latestTransaction.totalAmount - feeItem.feeDefault;
                    latestTransaction.fee = feeItem.feeDefault;
                }
            }
            await latestTransaction.save({ session });

            logContent = `**${staff.name_staff}** đã khôi phục giao dịch \`${latestTransaction.checkCode}\` *HỦY -> CHƯA NHẬN* trong box \`${box.messengerId}\`.`;
        } else if (latestTransaction.status === 1) {
            if (latestTransaction.flag > 1) {
                await CryptoTransaction.findByIdAndDelete(
                    latestTransaction._id,
                    {
                        session,
                    }
                );
            }

            const hasStatus1 = cryptoTransactions.some(
                (transaction) =>
                    transaction._id !== latestTransaction._id &&
                    transaction.flag === box.flag
            );

            if (!hasStatus1) {
                await CryptoBoxTransaction.findByIdAndUpdate(
                    box._id,
                    {
                        flag: box.flag - 1,
                    },
                    {
                        session,
                    }
                );
            }
        }

        await box.save({ session });
        await session.commitTransaction();

        // --- Side effects sau khi cryptoTransaction thành công ---
        getSocket().emit("undo_crypto_box", { box });
        await userLogService.createUserLog({
            userId: staff.id,
            targetId: box._id,
            action: "UNDO_CRYPTO_BOX",
            details: logContent,
            ipAddress: reqForLog.ip,
            userAgent: reqForLog.headers["user-agent"],
        });
        await customerService.scheduleCustomerStatUpdate(box._id);
        updateCryptoData(box.messengerId);
        return box;
    } catch (error) {
        console.error(error);
        await session.abortTransaction();
        throw error instanceof ApiError
            ? error
            : new ApiError(500, "Lỗi server khi hoàn tác Box.");
    } finally {
        session.endSession();
    }
};

/**
 * Thêm một ghi chú vào Box.
 * @param {object} user - Người dùng thực hiện hành động.
 * @param {string} boxId - ID của Box.
 * @param {string} noteContent - Nội dung ghi chú.
 * @param {object} reqForLog - Đối tượng req để ghi log.
 * @returns {Promise<CryptoBoxTransaction>}
 */
const addNoteToBox = async (user, boxId, noteContent, reqForLog) => {
    const permissions = await getPermissions(user.id);
    if (!permissions.some((p) => p.slug === "note"))
        throw new ApiError(403, "Không đủ quyền thêm ghi chú.");

    const box = await CryptoBoxTransaction.findById(boxId);
    if (!box) throw new ApiError(404, "Box không tìm thấy hoặc đã bị khoá.");

    box.notes.push(noteContent);
    await box.save();

    // --- Side effects ---
    getSocket().emit("add_crypto_note", { box });
    const staff = await Staff.findById(user.id).lean();
    await userLogService.createUserLog({
        userId: user.id,
        targetId: box._id,
        action: "ADD_CRYPTO_NOTE",
        details: `**${staff.name_staff}** đã thêm ghi chú \`${noteContent}\` vào box \`${box.messengerId}\`.`,
        ipAddress: reqForLog.ip,
        userAgent: reqForLog.headers["user-agent"],
    });
    return box;
};

/**
 * Xóa một ghi chú khỏi Box.
 * @param {object} user - Người dùng thực hiện hành động.
 * @param {string} boxId - ID của Box.
 * @param {string} noteContent - Nội dung ghi chú cần xóa.
 * @param {object} reqForLog - Đối tượng req để ghi log.
 * @returns {Promise<CryptoBoxTransaction>}
 */
const deleteNoteFromBox = async (user, boxId, noteContent, reqForLog) => {
    const permissions = await getPermissions(user.id);
    if (!permissions.some((p) => p.slug === "note"))
        throw new ApiError(403, "Không đủ quyền xóa ghi chú.");

    const box = await CryptoBoxTransaction.findById(boxId);
    if (!box) throw new ApiError(404, "Box không tìm thấy hoặc đã bị khoá.");

    if (!box.notes || !box.notes.includes(noteContent)) {
        throw new ApiError(404, "Không tìm thấy ghi chú này trong Box.");
    }

    // Xóa ghi chú khỏi mảng
    box.notes = box.notes.filter((note) => note !== noteContent);
    await box.save();

    // --- Side effects ---
    getSocket().emit("delete_crypto_note", { box });
    const staff = await Staff.findById(user.id).lean();
    await userLogService.createUserLog({
        userId: user.id,
        targetId: box._id,
        action: "DELETE_CRYPTO_NOTE",
        details: `**${staff.name_staff}** đã xóa ghi chú \`${noteContent}\` khỏi box \`${box.messengerId}\`.`,
        ipAddress: reqForLog.ip,
        userAgent: reqForLog.headers["user-agent"],
    });
    return box;
};

/**
 * Cập nhật thông tin chi tiết của một Box.
 * @param {object} user - Người dùng thực hiện hành động.
 * @param {string} boxId - ID của Box.
 * @param {object} updateBody - Dữ liệu cần cập nhật.
 * @returns {Promise<CryptoBoxTransaction>}
 */
const updateBoxById = async (user, boxId, updateBody, reqForLog) => {
    const session = await mongoose.startSession();
    let committedBox = null; // khai báo ngoài để dùng sau commit

    try {
        await session.withTransaction(
            async () => {
                const box = await CryptoBoxTransaction.findById(boxId).session(
                    session
                );
                if (!box) throw new ApiError(404, "Box không tìm thấy.");

                const name = updateBody.name ?? "";
                let messengerId = updateBody.messengerId ?? "";
                const isEncrypted = updateBody.isEncrypted;
                const tags = Array.isArray(updateBody.tags)
                    ? updateBody.tags
                    : [];
                const buyerId = updateBody.buyerId ?? "";
                const sellerId = updateBody.sellerId ?? "";
                const buyerPhone = Array.isArray(updateBody.buyerPhone)
                    ? updateBody.buyerPhone
                    : [];
                const sellerPhone = Array.isArray(updateBody.sellerPhone)
                    ? updateBody.sellerPhone
                    : [];
                const buyerTags = Array.isArray(updateBody.buyerTags)
                    ? updateBody.buyerTags
                    : [];
                const sellerTags = Array.isArray(updateBody.sellerTags)
                    ? updateBody.sellerTags
                    : [];
                const buyerInternalNotes = Array.isArray(
                    updateBody.buyerInternalNotes
                )
                    ? updateBody.buyerInternalNotes
                    : [];
                const sellerInternalNotes = Array.isArray(
                    updateBody.sellerInternalNotes
                )
                    ? updateBody.sellerInternalNotes
                    : [];

                if (box.messengerId === messengerId) messengerId = "";

                const cryptoTransaction = await CryptoTransaction.findOne({
                    boxId: boxId,
                    status: { $in: [2, 6, 7, 8] },
                }).session(session);

                // tránh shadow với tham số `user`
                const actor = await Staff.findById(user.id).session(session);
                if (!actor)
                    throw new ApiError(404, "Người dùng không tìm thấy.");

                const updates = [];

                const toObjectIdSet = (arr) => {
                    const ids = (arr || [])
                        .map((i) => i?.value)
                        .filter(Boolean);
                    return [...new Set(ids)].map(
                        (v) => new mongoose.Types.ObjectId(v)
                    );
                };

                // ===== BUYER =====
                if (buyerId) {
                    const buyer = await Customer.findOne({
                        facebookId: buyerId,
                    }).session(session);

                    if (buyer) {
                        if (String(box.buyer) !== String(buyer._id)) {
                            box.buyer = buyer._id;
                            updates.push("bên mua");
                        } else {
                            await Customer.updateOne(
                                { _id: buyer._id },
                                {
                                    $set: {
                                        internalNotes: buyerInternalNotes,
                                    },
                                },
                                { session }
                            );
                            if (buyerPhone) {
                                await Customer.updateOne(
                                    { _id: buyer._id },
                                    { $set: { phone: buyerPhone } },
                                    { session }
                                );
                            }
                        }
                    } else {
                        const buyerInfo = { status: false }; // getUserInfo(buyerId) nếu cần
                        const [buyerCustomerDoc] = await Customer.create(
                            [
                                buyerInfo.status
                                    ? {
                                          facebookId: buyerId,
                                          nameCustomer: buyerInfo.data.name,
                                          avatar: buyerInfo.data.picture.data
                                              .url,
                                      }
                                    : {
                                          facebookId: buyerId,
                                          nameCustomer: "Người dùng facebook",
                                          avatar: "https://tathanhan.com/no-avatar.jpg",
                                      },
                            ],
                            { session }
                        );

                        box.buyer = buyerCustomerDoc._id;
                        await Customer.updateOne(
                            { _id: buyerCustomerDoc._id },
                            {
                                $set: {
                                    phone: buyerPhone,
                                    internalNotes: buyerInternalNotes,
                                },
                            },
                            { session }
                        );
                        updates.push("bên mua");
                    }
                }

                // ===== SELLER =====
                if (sellerId) {
                    const seller = await Customer.findOne({
                        facebookId: sellerId,
                    }).session(session);

                    if (seller) {
                        if (String(box.seller) !== String(seller._id)) {
                            box.seller = seller._id;
                            updates.push("bên bán");
                        } else {
                            await Customer.updateOne(
                                { _id: seller._id },
                                {
                                    $set: {
                                        internalNotes: sellerInternalNotes,
                                    },
                                },
                                { session }
                            );
                            if (sellerPhone) {
                                await Customer.updateOne(
                                    { _id: seller._id },
                                    { $set: { phone: sellerPhone } },
                                    { session }
                                );
                            }
                        }
                    } else {
                        const sellerInfo = { status: false };
                        const [sellerCustomerDoc] = await Customer.create(
                            [
                                sellerInfo.status
                                    ? {
                                          facebookId: sellerId,
                                          nameCustomer: sellerInfo.data.name,
                                          avatar: sellerInfo.data.picture.data
                                              .url,
                                      }
                                    : {
                                          facebookId: sellerId,
                                          nameCustomer: "Người dùng facebook",
                                          avatar: "https://tathanhan.com/no-avatar.jpg",
                                      },
                            ],
                            { session }
                        );

                        box.seller = sellerCustomerDoc._id;
                        await Customer.updateOne(
                            { _id: sellerCustomerDoc._id },
                            {
                                $set: {
                                    phone: sellerPhone,
                                    internalNotes: sellerInternalNotes,
                                },
                            },
                            { session }
                        );
                        updates.push("bên bán");
                    }
                }

                // ===== MOVE BY messengerId =====
                if (
                    !cryptoTransaction &&
                    messengerId &&
                    box.messengerId !== messengerId
                ) {
                    const oldBox = await CryptoBoxTransaction.findOne({
                        messengerId,
                    }).session(session);

                    if (!oldBox) {
                        await CryptoBoxTransaction.updateOne(
                            { _id: box._id },
                            { $set: { messengerId } },
                            { session }
                        );
                        await CryptoTransaction.updateMany(
                            { boxId: box._id },
                            { $set: { messengerId } },
                            { session }
                        );
                    } else {
                        await CryptoTransaction.updateMany(
                            { boxId: box._id },
                            { $set: { boxId: oldBox._id } },
                            { session }
                        );
                        await CryptoBoxTransaction.deleteOne(
                            { _id: box._id },
                            { session }
                        );
                        oldBox.name = name;
                        await oldBox.save({ session });
                        committedBox = oldBox;
                    }
                } else if (cryptoTransaction && messengerId) {
                    throw new ApiError(400, "Không thể sửa messenger ID");
                }

                // ===== SIMPLE FIELDS =====
                if (name && name !== box.name) {
                    box.name = name;
                    updates.push("tên");
                }
                if (
                    typeof isEncrypted !== "undefined" &&
                    isEncrypted !== box.isEncrypted
                ) {
                    box.isEncrypted = isEncrypted;
                    updates.push("mã hóa");
                }

                await box.save({ session });

                const tagIds = toObjectIdSet(tags);
                const buyerIds = toObjectIdSet(buyerTags);
                const sellerIds = toObjectIdSet(sellerTags);
                await CryptoBoxTransaction.updateOne(
                    { _id: box._id },
                    {
                        $set: {
                            tags: tagIds,
                            buyerTags: buyerIds,
                            sellerTags: sellerIds,
                        },
                    },
                    { session }
                );

                // nếu không có hợp nhất box, trả về box hiện tại
                if (!committedBox) committedBox = box;
            },
            {
                readConcern: { level: "snapshot" },
                writeConcern: { w: "majority" },
            }
        );

        // ===== SAU KHI COMMIT =====
        if (committedBox) {
            const staff = await Staff.findById(user.id); // ngoài txn
            if (staff) {
                await userLogService.createUserLog({
                    userId: user.id,
                    targetId: committedBox._id,
                    action: "UPDATE_CRYPTO_BOX",
                    details: `**${staff.name_staff}** đã cập nhật trong box \`${committedBox.messengerId}\`.`,
                    ipAddress: reqForLog.ip,
                    userAgent: reqForLog.headers["user-agent"],
                });
            }
            getSocket().emit("update_crypto_box", { box: committedBox });
        }
        updateCryptoData(committedBox.messengerId);
        return committedBox;
    } catch (err) {
        // KHÔNG abortTransaction ở đây khi dùng withTransaction; nó đã abort nếu có lỗi
        console.error(err);
        throw err instanceof ApiError
            ? err
            : new ApiError(500, "Lỗi server khi cập nhật Box.");
    } finally {
        session.endSession();
    }
};

const updateBoxByMessengerId = async (user, messId, updateBody, reqForLog) => {
    const session = await mongoose.startSession();
    let committedBox = null; // khai báo ngoài để dùng sau commit

    try {
        await session.withTransaction(
            async () => {
                const box = await CryptoBoxTransaction.findOne({ messengerId: messId }).session(
                    session
                );
                if (!box) throw new ApiError(404, "Box không tìm thấy.");

                const name = updateBody.name ?? "";
                let messengerId = updateBody.messengerId ?? "";
                const isEncrypted = updateBody.isEncrypted;
                const tags = Array.isArray(updateBody.tags)
                    ? updateBody.tags
                    : [];
                const buyerId = updateBody.buyerId ?? "";
                const sellerId = updateBody.sellerId ?? "";
                const buyerPhone = Array.isArray(updateBody.buyerPhone)
                    ? updateBody.buyerPhone
                    : [];
                const sellerPhone = Array.isArray(updateBody.sellerPhone)
                    ? updateBody.sellerPhone
                    : [];
                const buyerTags = Array.isArray(updateBody.buyerTags)
                    ? updateBody.buyerTags
                    : [];
                const sellerTags = Array.isArray(updateBody.sellerTags)
                    ? updateBody.sellerTags
                    : [];
                const buyerInternalNotes = Array.isArray(
                    updateBody.buyerInternalNotes
                )
                    ? updateBody.buyerInternalNotes
                    : [];
                const sellerInternalNotes = Array.isArray(
                    updateBody.sellerInternalNotes
                )
                    ? updateBody.sellerInternalNotes
                    : [];

                if (box.messengerId === messengerId) messengerId = "";

                const cryptoTransaction = await CryptoTransaction.findOne({
                    boxId: box._id,
                    status: { $in: [2, 6, 7, 8] },
                }).session(session);

                // tránh shadow với tham số `user`
                const actor = await Staff.findById(user.id).session(session);
                if (!actor)
                    throw new ApiError(404, "Người dùng không tìm thấy.");

                const updates = [];

                const toObjectIdSet = (arr) => {
                    const ids = (arr || [])
                        .map((i) => i?.value)
                        .filter(Boolean);
                    return [...new Set(ids)].map(
                        (v) => new mongoose.Types.ObjectId(v)
                    );
                };

                // ===== BUYER =====
                if (buyerId) {
                    const buyer = await Customer.findOne({
                        facebookId: buyerId,
                    }).session(session);

                    if (buyer) {
                        if (String(box.buyer) !== String(buyer._id)) {
                            box.buyer = buyer._id;
                            updates.push("bên mua");
                        } else {
                            await Customer.updateOne(
                                { _id: buyer._id },
                                {
                                    $set: {
                                        internalNotes: buyerInternalNotes,
                                    },
                                },
                                { session }
                            );
                            if (buyerPhone) {
                                await Customer.updateOne(
                                    { _id: buyer._id },
                                    { $set: { phone: buyerPhone } },
                                    { session }
                                );
                            }
                        }
                    } else {
                        const buyerInfo = { status: false }; // getUserInfo(buyerId) nếu cần
                        const [buyerCustomerDoc] = await Customer.create(
                            [
                                buyerInfo.status
                                    ? {
                                          facebookId: buyerId,
                                          nameCustomer: buyerInfo.data.name,
                                          avatar: buyerInfo.data.picture.data
                                              .url,
                                      }
                                    : {
                                          facebookId: buyerId,
                                          nameCustomer: "Người dùng facebook",
                                          avatar: "https://tathanhan.com/no-avatar.jpg",
                                      },
                            ],
                            { session }
                        );

                        box.buyer = buyerCustomerDoc._id;
                        await Customer.updateOne(
                            { _id: buyerCustomerDoc._id },
                            {
                                $set: {
                                    phone: buyerPhone,
                                    internalNotes: buyerInternalNotes,
                                },
                            },
                            { session }
                        );
                        updates.push("bên mua");
                    }
                }

                // ===== SELLER =====
                if (sellerId) {
                    const seller = await Customer.findOne({
                        facebookId: sellerId,
                    }).session(session);

                    if (seller) {
                        if (String(box.seller) !== String(seller._id)) {
                            box.seller = seller._id;
                            updates.push("bên bán");
                        } else {
                            await Customer.updateOne(
                                { _id: seller._id },
                                {
                                    $set: {
                                        internalNotes: sellerInternalNotes,
                                    },
                                },
                                { session }
                            );
                            if (sellerPhone) {
                                await Customer.updateOne(
                                    { _id: seller._id },
                                    { $set: { phone: sellerPhone } },
                                    { session }
                                );
                            }
                        }
                    } else {
                        const sellerInfo = { status: false };
                        const [sellerCustomerDoc] = await Customer.create(
                            [
                                sellerInfo.status
                                    ? {
                                          facebookId: sellerId,
                                          nameCustomer: sellerInfo.data.name,
                                          avatar: sellerInfo.data.picture.data
                                              .url,
                                      }
                                    : {
                                          facebookId: sellerId,
                                          nameCustomer: "Người dùng facebook",
                                          avatar: "https://tathanhan.com/no-avatar.jpg",
                                      },
                            ],
                            { session }
                        );

                        box.seller = sellerCustomerDoc._id;
                        await Customer.updateOne(
                            { _id: sellerCustomerDoc._id },
                            {
                                $set: {
                                    phone: sellerPhone,
                                    internalNotes: sellerInternalNotes,
                                },
                            },
                            { session }
                        );
                        updates.push("bên bán");
                    }
                }

                // ===== MOVE BY messengerId =====
                if (
                    !cryptoTransaction &&
                    messengerId &&
                    box.messengerId !== messengerId
                ) {
                    const oldBox = await CryptoBoxTransaction.findOne({
                        messengerId,
                    }).session(session);

                    if (!oldBox) {
                        await CryptoBoxTransaction.updateOne(
                            { _id: box._id },
                            { $set: { messengerId } },
                            { session }
                        );
                        await CryptoTransaction.updateMany(
                            { boxId: box._id },
                            { $set: { messengerId } },
                            { session }
                        );
                    } else {
                        await CryptoTransaction.updateMany(
                            { boxId: box._id },
                            { $set: { boxId: oldBox._id } },
                            { session }
                        );
                        await CryptoBoxTransaction.deleteOne(
                            { _id: box._id },
                            { session }
                        );
                        oldBox.name = name;
                        await oldBox.save({ session });
                        committedBox = oldBox;
                    }
                } else if (cryptoTransaction && messengerId) {
                    throw new ApiError(400, "Không thể sửa messenger ID");
                }

                // ===== SIMPLE FIELDS =====
                if (name && name !== box.name) {
                    box.name = name;
                    updates.push("tên");
                }
                if (
                    typeof isEncrypted !== "undefined" &&
                    isEncrypted !== box.isEncrypted
                ) {
                    box.isEncrypted = isEncrypted;
                    updates.push("mã hóa");
                }

                await box.save({ session });

                const tagIds = toObjectIdSet(tags);
                const buyerIds = toObjectIdSet(buyerTags);
                const sellerIds = toObjectIdSet(sellerTags);
                await CryptoBoxTransaction.updateOne(
                    { _id: box._id },
                    {
                        $set: {
                            tags: tagIds,
                            buyerTags: buyerIds,
                            sellerTags: sellerIds,
                        },
                    },
                    { session }
                );

                // nếu không có hợp nhất box, trả về box hiện tại
                if (!committedBox) committedBox = box;
            },
            {
                readConcern: { level: "snapshot" },
                writeConcern: { w: "majority" },
            }
        );

        // ===== SAU KHI COMMIT =====
        if (committedBox) {
            const staff = await Staff.findById(user.id); // ngoài txn
            if (staff) {
                await userLogService.createUserLog({
                    userId: user.id,
                    targetId: committedBox._id,
                    action: "UPDATE_CRYPTO_BOX",
                    details: `**${staff.name_staff}** đã cập nhật trong box \`${committedBox.messengerId}\`.`,
                    ipAddress: reqForLog.ip,
                    userAgent: reqForLog.headers["user-agent"],
                });
            }
            getSocket().emit("update_crypto_box", { box: committedBox });
        }
        updateCryptoData(committedBox.messengerId);
        return committedBox;
    } catch (err) {
        // KHÔNG abortTransaction ở đây khi dùng withTransaction; nó đã abort nếu có lỗi
        console.error(err);
        throw err instanceof ApiError
            ? err
            : new ApiError(500, "Lỗi server khi cập nhật Box.");
    } finally {
        session.endSession();
    }
};
/**
 * Tự động khóa các box không hoạt động.
 * @param {number} daysInactive
 */
const lockInactiveBoxes = async (daysInactive = 45) => {
    try {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysInactive);

        const allBoxes = await CryptoBoxTransaction.find({
            status: "active",
            amount: { $gt: 0 },
        });

        for (const box of allBoxes) {
            const boxId = box._id;

            // Gọi đến cryptoTransaction service
            const cryptoTransactions =
                await cryptoTransactionService.findTransactionsByBox(boxId);

            if (cryptoTransactions.every((t) => t.status === 3)) {
                if (
                    cryptoTransactions.length > 0 &&
                    new Date(cryptoTransactions[0].createdAt) < cutoffDate
                ) {
                    await lockAndLog(box, cutoffDate);
                }
                continue;
            }

            // Gọi đến cryptoTransaction service
            const cryptoTransactionStatus8 =
                await cryptoTransactionService.findLatestTransactionByBoxAndStatus(
                    boxId,
                    8
                );
            if (cryptoTransactionStatus8) {
                // Gọi đến cryptoBill service
                const latestCryptoBill =
                    await cryptoBillService.findLatestCryptoBillByBox(boxId);
                if (
                    latestCryptoBill &&
                    new Date(latestCryptoBill.createdAt) < cutoffDate
                ) {
                    await lockAndLog(box, cutoffDate);
                }
                continue;
            }

            if (
                cryptoTransactions.length > 0 &&
                new Date(cryptoTransactions[0].createdAt) < cutoffDate
            ) {
                await lockAndLog(box, cutoffDate);
            }
        }
    } catch (error) {
        throw error instanceof ApiError
            ? error
            : new ApiError(500, "Lỗi server.");
    }
};

/**
 * Thay đổi trạng thái khóa (lock/unlock) của một Box.
 * @param {object} user - Người dùng thực hiện hành động.
 * @param {string} boxId - ID của Box.
 * @param {object} reqForLog - Đối tượng req để ghi log.
 * @returns {Promise<CryptoBoxTransaction>}
 */

const switchBoxLock = async (user, boxId, reqForLog) => {
    const session = await mongoose.startSession();
    let committedBox = null;
    let logContent = "";

    try {
        await session.withTransaction(async () => {
            const permissions = await getPermissions(user.id); // tuỳ bạn có session hay không
            const box = await CryptoBoxTransaction.findById(boxId).session(
                session
            );
            if (!box) throw new ApiError(404, "Không tìm thấy Box.");

            const staff = await Staff.findById(user.id).lean().session(session);

            if (box.status === "lock") {
                if (!permissions.some((p) => p.slug === "unlock-box"))
                    throw new ApiError(403, "Không đủ quyền mở khóa Box.");

                const lastTransaction = await CryptoTransaction.findOne({
                    boxId: box._id,
                    status: { $ne: 3 },
                })
                    .sort({ createdAt: -1 })
                    .session(session);

                if (lastTransaction && lastTransaction.status === 2) {
                    box.status = "complete";
                    logContent = `**${staff.name_staff}** đã mở khóa box \`${box.messengerId}\` *BỊ KHÓA -> HOÀN THÀNH*.`;
                } else {
                    box.status = "active";
                    logContent = `**${staff.name_staff}** đã mở khóa box \`${box.messengerId}\` *BỊ KHOÁ -> ĐANG HOẠT ĐỘNG*.`;
                }
            } else {
                if (!permissions.some((p) => p.slug === "lock-box"))
                    throw new ApiError(403, "Không đủ quyền khóa Box.");

                logContent = `**${staff.name_staff}** đã khoá box \`${
                    box.messengerId
                }\` *${box.status.toUpperCase()} -> BỊ KHOÁ*.`;
                box.status = "lock";
            }

            await box.save({ session });

            committedBox = box; // giữ lại để xử lý sau commit
        });

        // --- Side effects: chỉ chạy sau commit ---
        if (committedBox) {
            getSocket().emit("switch_crypto_box", { box: committedBox });
            await userLogService.createUserLog({
                userId: user.id,
                targetId: committedBox._id,
                action: "SWITCH_CRYPTO_LOCK",
                details: logContent,
                ipAddress: reqForLog.ip,
                userAgent: reqForLog.headers["user-agent"],
            });
        }
        updateCryptoData(committedBox.messengerId);
        return committedBox;
    } catch (error) {
        console.error(err);
        throw error instanceof ApiError
            ? error
            : new ApiError(500, "Lỗi server.");
    } finally {
        session.endSession();
    }
};

/**
 * Lấy lại thông tin thành viên trong nhóm chat Messenger và cập nhật vào Box.
 * @param {string} boxId - ID của Box.
 * @returns {Promise<CryptoBoxTransaction>}
 */
const refreshMessengerInfo = async (boxId) => {
    const box = await CryptoBoxTransaction.findById(boxId).populate([
        { path: "staffId", select: "name_staff email uid_facebook avatar" },
        {
            path: "buyer",
            select: "facebookId nameCustomer avatar bankAccounts tags phone",
            populate: [{ path: "tags", select: "slug name color" }],
        },
        {
            path: "seller",
            select: "facebookId nameCustomer avatar bankAccounts tags phone",
            populate: [{ path: "tags", select: "slug name color" }],
        },
        { path: "tags", select: "slug name color" },
        { path: "buyerTags", select: "slug name color" },
        { path: "sellerTags", select: "slug name color" },
    ]);
    if (!box) throw new ApiError(404, "Không tìm thấy Box.");

    const normalBox = await BoxTransaction.findOne({ messengerId: box.messengerId });

    let senders = [];

    if (normalBox && normalBox.senders && normalBox.senders.length > 0) {
        const normalSenders = normalBox.senders || [];
        box.senders = normalSenders;
        await box.save();
    } else {
            
        const result = await facebookService.getMessInfo(box.messengerId);

        if (!result.status) {
            if (result.code === 123) throw new ApiError(400, "Lỗi proxy.");
            if (result.code === 100 && result.subCode === 33)
                throw new ApiError(404, "Box bị mã hóa hoặc không tìm thấy.");
        }

        senders = result.data;
        box.senders = senders;
        await box.save();
    }

    // Kiểm tra xem có phải chỉ còn các tài khoản hệ thống trong nhóm không
    const systemIds = ["100003277523201", "100004703820246"];
    const isOnlySystemUsers = senders.every((senderId) =>
        systemIds.includes(senderId)
    );
    if (senders.length > 0 && isOnlySystemUsers) {
        throw new ApiError(
            400,
            "Người dùng đã rời khỏi nhóm, chỉ còn lại tài khoản hệ thống."
        );
    }

    // Populate lại thông tin để trả về cho client
    return box;
};

const refreshMessengerInfoByMessengerId = async (messId) => {
    const box = await CryptoBoxTransaction.findOne({ messengerId: messId }).populate([
        { path: "staffId", select: "name_staff email uid_facebook avatar" },
        {
            path: "buyer",
            select: "facebookId nameCustomer avatar bankAccounts tags phone",
            populate: [{ path: "tags", select: "slug name color" }],
        },
        {
            path: "seller",
            select: "facebookId nameCustomer avatar bankAccounts tags phone",
            populate: [{ path: "tags", select: "slug name color" }],
        },
        { path: "tags", select: "slug name color" },
        { path: "buyerTags", select: "slug name color" },
        { path: "sellerTags", select: "slug name color" },
    ]);
    if (!box) throw new ApiError(404, "Không tìm thấy Box.");

    const normalBox = await BoxTransaction.findOne({ messengerId: box.messengerId });

    let senders = [];

    if (normalBox && normalBox.senders && normalBox.senders.length > 0) {
        const normalSenders = normalBox.senders || [];
        box.senders = normalSenders;
        await box.save();
    } else {
            
        const result = await facebookService.getMessInfo(box.messengerId);

        if (!result.status) {
            if (result.code === 123) throw new ApiError(400, "Lỗi proxy.");
            if (result.code === 100 && result.subCode === 33)
                throw new ApiError(404, "Box bị mã hóa hoặc không tìm thấy.");
        }

        senders = result.data;
        box.senders = senders;
        await box.save();
    }

    // Kiểm tra xem có phải chỉ còn các tài khoản hệ thống trong nhóm không
    const systemIds = ["100003277523201", "100004703820246"];
    const isOnlySystemUsers = senders.every((senderId) =>
        systemIds.includes(senderId)
    );
    if (senders.length > 0 && isOnlySystemUsers) {
        throw new ApiError(
            400,
            "Người dùng đã rời khỏi nhóm, chỉ còn lại tài khoản hệ thống."
        );
    }

    // Populate lại thông tin để trả về cho client
    return box;
};
/**
 * Lấy lại thông tin một người dùng Facebook và cập nhật vào Customer DB.
 * @param {string} facebookId - ID Facebook của người dùng.
 * @returns {Promise<Customer>}
 */
const refreshFacebookInfo = async (facebookId) => {
    const data = await facebookService.getInfo(facebookId);

    let customer = null;

    if (data.status) {
        customer = await Customer.findOne({ facebookId });
        if (!customer) {
            customer = await Customer.create({
                facebookId: facebookId,
                nameCustomer: data.data.username,
                avatar:
                    data.data.avatar || "https://tathanhan.com/no-avatar.jpg",
            });
        } else {
            customer.nameCustomer = data.data.username;
            customer.avatar =
                data.data.avatar || "https://tathanhan.com/no-avatar.jpg";
            await customer.save();
        }
    } else {
        // if (data.code === 100 && data.subCode === 33)
        //     throw new ApiError(400, "Tài khoản đã bị vô hiệu hóa");
        // if (data.code === 123) throw new ApiError(400, "Lỗi proxy.");
        // throw new ApiError(400, "Lỗi cookie hoặc token");
        throw new ApiError(400, "Lỗi khi lấy thông tin user bản v2.");
    }

    return customer;
};

module.exports = {
    lockInactiveBoxes,
    queryBoxes,
    switchBoxLock,
    refreshMessengerInfo,
    refreshFacebookInfo,
    addNoteToBox,
    deleteNoteFromBox,
    updateBoxById,
    undoBox,
    getBoxDetailById,
    getSenderInfo,
    getBoxesWithNotes,
    getBoxDetailByMessengerId,
    createDraftBox,
    updateBoxByMessengerId,
    refreshMessengerInfoByMessengerId
};
