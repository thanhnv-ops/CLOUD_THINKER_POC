// src/modules/publicApi/publicApi.service.js
const {
    Transaction,
    Setting,
    BankAccount,
    BoxTransaction,
    Bill,
    CryptoBoxTransaction,
    CryptoBill,
    CryptoTransaction,
    Customer,
} = require("../index.model");
const ApiError = require("../../utils/ApiError");
const qrService = require("../qr/qr.service");
const { default: axios } = require("axios");
const qs = require("qs");
const facebookService = require("../facebook/facebook.service");

// Helper function để định dạng ngày tháng sang múi giờ +7
const _formatDateUTC7 = (isoString) => {
    let date = new Date(isoString);
    date.setHours(date.getHours() + 7);

    let day = String(date.getDate()).padStart(2, "0");
    let month = String(date.getMonth() + 1).padStart(2, "0");
    let year = date.getFullYear();

    let hours = String(date.getHours()).padStart(2, "0");
    let minutes = String(date.getMinutes()).padStart(2, "0");
    let seconds = String(date.getSeconds()).padStart(2, "0");

    return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
};

/**
 * Kiểm tra và lấy thông tin giao dịch bằng checkCode.
 */
const getTransactionByCode = async (code) => {
    const transaction = await Transaction.findOne({ checkCode: code })
        .select(
            "amount content fee totalAmount status boxId bankId checkCode createdAt created_at"
        )
        .populate([
            {
                path: "bankId",
                select: "bankName bankCode bankAccount bankAccountName binBank name",
            },
            {
                path: "boxId",
                select: "amount messengerId buyer seller isEncrypted senders",
                populate: [
                    {
                        path: "buyer",
                        select: "facebookId nameCustomer avatar bankAccounts tags",
                        populate: [{ path: "tags", select: "slug name color" }],
                    },
                    {
                        path: "seller",
                        select: "facebookId nameCustomer avatar bankAccounts tags",
                        populate: [{ path: "tags", select: "slug name color" }],
                    },
                    { path: "tags", select: "slug name color" },
                    { path: "buyerTags", select: "slug name color" },
                    { path: "sellerTags", select: "slug name color" },
                ],
            },
        ])
        .lean();

    const cryptoTransaction = await CryptoTransaction.findOne({
        checkCode: code,
    })
        .select(
            "amount fee totalAmount status boxId checkCode createdAt created_at"
        )
        .populate([
            {
                path: "cryptoId",
                select: "wallet platform",
            },
            {
                path: "boxId",
                select: "amount messengerId buyer seller isEncrypted senders",
                populate: [
                    {
                        path: "buyer",
                        select: "facebookId nameCustomer avatar bankAccounts tags",
                        populate: [{ path: "tags", select: "slug name color" }],
                    },
                    {
                        path: "seller",
                        select: "facebookId nameCustomer avatar bankAccounts tags",
                        populate: [{ path: "tags", select: "slug name color" }],
                    },
                    { path: "tags", select: "slug name color" },
                    { path: "buyerTags", select: "slug name color" },
                    { path: "sellerTags", select: "slug name color" },
                ],
            },
        ])
        .lean();

    if (!transaction && !cryptoTransaction)
        throw new ApiError(404, "Không tìm thấy giao dịch.");

    const setting = await Setting.findOne({ uniqueId: 1 })
        .populate("uuidFbs")
        .lean();

    let gdtgAccounts = [];
    let numOfAccount = 0;
    if (transaction) {
        gdtgAccounts = setting.uuidFbs.filter((item) =>
            transaction.boxId?.senders.includes(item.facebookId)
        );
        transaction.createdAt = _formatDateUTC7(transaction.created_at);

        if (!transaction.checkCode) transaction.checkCode = null;

        numOfAccount = transaction.boxId?.senders.length || 0;
    }

    if (cryptoTransaction) {
        gdtgAccounts = setting.uuidFbs.filter((item) =>
            cryptoTransaction.boxId?.senders.includes(item.facebookId)
        );
        cryptoTransaction.createdAt = _formatDateUTC7(
            cryptoTransaction.created_at
        );
        numOfAccount = cryptoTransaction.boxId?.senders.length || 0;
    }

    return {
        transaction,
        cryptoTransaction,
        gdtgAccounts,
        numOfAccount,
    };
};

/**
 * Lấy danh sách các tài khoản GDTG của hệ thống.
 */
const getSystemGdtgAccounts = async () => {
    const setting = await Setting.findOne({ uniqueId: 1 })
        .populate({
            path: "uuidFbs",
            select: "nameCustomer facebookId avatar username",
        })
        .lean();
    return setting?.uuidFbs || [];
};

/**
 * Lấy danh sách các tài khoản ngân hàng của hệ thống.
 */
const getSystemBankAccounts = async () => {
    return BankAccount.find()
        .select("bankName bankCode bankAccount bankAccountName binBank name")
        .lean();
};

/**
 * Lấy thông tin Box và các giao dịch liên quan bằng messengerId.
 */
const getBoxDetailsByMessengerId = async (messengerId) => {
    const box = await BoxTransaction.findOne({ messengerId }).populate([
        {
            path: "buyer",
            select: "facebookId nameCustomer avatar bankAccounts tags",
            populate: [{ path: "tags", select: "slug name color" }],
        },
        {
            path: "seller",
            select: "facebookId nameCustomer avatar bankAccounts tags",
            populate: [{ path: "tags", select: "slug name color" }],
        },
        { path: "tags", select: "slug name color" },
        { path: "buyerTags", select: "slug name color" },
        { path: "sellerTags", select: "slug name color" },
    ]);
    const cryptoBox = await CryptoBoxTransaction.findOne({
        messengerId,
    }).populate([
        {
            path: "buyer",
            select: "facebookId nameCustomer avatar bankAccounts tags",
            populate: [{ path: "tags", select: "slug name color" }],
        },
        {
            path: "seller",
            select: "facebookId nameCustomer avatar bankAccounts tags",
            populate: [{ path: "tags", select: "slug name color" }],
        },
        { path: "tags", select: "slug name color" },
        { path: "buyerTags", select: "slug name color" },
        { path: "sellerTags", select: "slug name color" },
    ]);
    if (!box && !cryptoBox) throw new ApiError(404, "Không tìm thấy Box.");

    // Lấy song song dữ liệu để tối ưu
    let transactions = [];
    let setting = null;
    let cryptoTransactions = [];
    let transaction = null;
    let gdtgAccounts = [];
    let formattedTransactions = [];
    let formattedCryptoTransactions = [];
    let cryptoTransaction = null;
    let numOfAccount = 0;
    if (box) {
        [transactions, setting] = await Promise.all([
            Transaction.find({ boxId: box._id, status: { $nin: [3] } })
                .sort({ createdAt: -1 })
                .select(
                    "amount content fee totalAmount status boxId bankId checkCode createdAt created_at"
                )
                .populate([
                    {
                        path: "bankId",
                        select: "bankName bankCode bankAccount bankAccountName binBank name",
                    },
                ])
                .lean(),
            Setting.findOne({ uniqueId: 1 })
                .populate([
                    {
                        path: "uuidFbs",
                        select: "nameCustomer facebookId avatar username",
                    },
                ])
                .lean(),
        ]);

        transaction = await Transaction.findOne({
            boxId: box._id,
        })
            .sort({ createdAt: -1 })
            .select(
                "amount content fee totalAmount status boxId bankId checkCode createdAt created_at"
            )
            .populate([
                {
                    path: "bankId",
                    select: "bankName bankCode bankAccount bankAccountName binBank name",
                },
                {
                    path: "boxId",
                    select: "amount messengerId buyer seller isEncrypted senders",
                    populate: [
                        {
                            path: "buyer",
                            select: "facebookId nameCustomer avatar bankAccounts tags",
                            populate: [
                                { path: "tags", select: "slug name color" },
                            ],
                        },
                        {
                            path: "seller",
                            select: "facebookId nameCustomer avatar bankAccounts tags",
                            populate: [
                                { path: "tags", select: "slug name color" },
                            ],
                        },
                        { path: "tags", select: "slug name color" },
                    ],
                },
            ])
            .lean();
        transaction.createdAt = _formatDateUTC7(transaction.created_at);
        if (!transaction.checkCode) transaction.checkCode = null;

        gdtgAccounts = setting.uuidFbs.filter((item) =>
            box.senders.includes(item.facebookId)
        );
        formattedTransactions = transactions.map((t) => ({
            ...t,
            createdAt: _formatDateUTC7(t.created_at),
        }));
        numOfAccount = box.senders.length || 0;
    }

    if (cryptoBox) {
        [cryptoTransactions, setting] = await Promise.all([
            CryptoTransaction.find({
                boxId: cryptoBox._id,
                status: { $nin: [3] },
            })
                .sort({ createdAt: -1 })
                .select(
                    "amount cryptoId fee totalAmount status boxId checkCode createdAt created_at"
                )
                .populate([
                    {
                        path: "cryptoId",
                        select: "wallet platform",
                    },
                ])
                .lean(),
            Setting.findOne({ uniqueId: 1 })
                .populate([
                    {
                        path: "uuidFbs",
                        select: "nameCustomer facebookId avatar username",
                    },
                ])
                .lean(),
        ]);

        cryptoTransaction = await CryptoTransaction.findOne({
            boxId: cryptoBox._id,
        })
            .sort({ createdAt: -1 })
            .select(
                "amount cryptoId fee totalAmount status boxId checkCode createdAt created_at"
            )
            .populate([
                {
                    path: "cryptoId",
                    select: "wallet platform",
                },
                {
                    path: "boxId",
                    select: "amount messengerId buyer seller isEncrypted senders",
                    populate: [
                        {
                            path: "buyer",
                            select: "facebookId nameCustomer avatar bankAccounts tags",
                            populate: [
                                { path: "tags", select: "slug name color" },
                            ],
                        },
                        {
                            path: "seller",
                            select: "facebookId nameCustomer avatar bankAccounts tags",
                            populate: [
                                { path: "tags", select: "slug name color" },
                            ],
                        },
                        { path: "tags", select: "slug name color" },
                    ],
                },
            ])
            .lean();
        cryptoTransaction.createdAt = _formatDateUTC7(
            cryptoTransaction.created_at
        );

        gdtgAccounts = setting.uuidFbs.filter((item) =>
            cryptoBox.senders.includes(item.facebookId)
        );

        formattedCryptoTransactions = cryptoTransactions.map((t) => ({
            ...t,
            createdAt: _formatDateUTC7(t.created_at),
        }));
        numOfAccount = cryptoBox.senders.length || 0;
    }

    return {
        box,
        cryptoBox,
        gdtgAccounts,
        numOfAccount,
        transactions: formattedTransactions,
        cryptoTransactions: formattedCryptoTransactions,
        transaction,
        cryptoTransaction,
    };
};

/**
 * Tạo mã QR.
 */
const generateVietQR = async (qrData) => {
    const { bankCode, amount, content, checkCode, mode = "lite" } = qrData;
    const bank = await BankAccount.findOne({ bankCode }).lean();
    if (!bank)
        throw new ApiError(404, "Không tìm thấy ngân hàng với bankCode này.");

    let data = {
        binBank: bank.binBank,
        logo: bank.logo,
        bankAccount: bank.bankAccount,
        bankAccountName: bank.bankAccountName,
        checkCode,
        mode: mode ? mode : "lite",
    };

    if (amount) data.amount = Number(amount);
    if (content) data.content = content;
    if (checkCode) data.content = content;

    const base64 = await qrService.generateQr(data);

    return base64; // Gọi đến service qr đã có
};

/**
 * Lấy UID từ link Facebook.
 */
const getFacebookUidFromLink = async (link) => {
    try {
        let data = qs.stringify({
            link: link,
        });

        let config = {
            method: "post",
            maxBodyLength: Infinity,
            url: "https://api.tathanhan.com/getUID_V2.php",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
            },
            data: data,
        };

        const response = await axios.request(config);

        return response.data;
    } catch (error) {
        throw new ApiError(500, "Lỗi khi lấy UID từ link Facebook.");
    }
};

const _buildBoxesQueryFilter = async (queryParams) => {
    console.log(queryParams);
    const filter = {};
    const {
        messengerId,
        tags,
        status,
        uidFb,
        minAmount,
        maxAmount,
        startDate,
        endDate,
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
        if (minAmount) filter.amount.$gte = Number(minAmount);
        if (maxAmount) filter.amount.$lte = Number(maxAmount);
    }

    if (startDate || endDate) {
        filter.createdAt = {};
        if (startDate) filter.createdAt.$gte = new Date(startDate);
        if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    if (uidFb) {
        const customer = await Customer.findOne({ facebookId: uidFb }).lean();

        const id = customer ? customer._id : new mongoose.Types.ObjectId();

        filter.$or = [{ buyer: id }, { seller: id }];
    }

    return filter;
};

/**
 * Lấy danh sách các Box với phân trang và bộ lọc.
 * @param {object} queryParams - Các tham số truy vấn từ req.query.
 * @returns {Promise<mongoose.PaginateResult>}
 */
const queryBoxes = async (queryParams) => {
    const filter = await _buildBoxesQueryFilter(queryParams);
    const options = {
        select: "amount status buyer seller tags buyerTags sellerTags createdAt",
        page: queryParams.page || 1,
        limit: queryParams.limit || 10,
        sort: { createdAt: -1 },
        populate: [
            {
                path: "buyer",
                select: "nameCustomer facebookId avatar username phone buyerCount sellerCount tags",
                populate: [{ path: "tags", select: "slug name color" }],
            },
            {
                path: "seller",
                select: "nameCustomer facebookId avatar username phone buyerCount sellerCount tags",
                populate: [{ path: "tags", select: "slug name color" }],
            },
            { path: "tags", select: "slug name color" },
            { path: "buyerTags", select: "slug name color" },
            { path: "sellerTags", select: "slug name color" },
        ],
        lean: true,
    };

    const boxes = await BoxTransaction.paginate(filter, options);

    const boxIds = boxes.docs.map((d) => d._id);

    const totals = await Bill.aggregate([
        { $match: { status: 2, boxId: { $in: boxIds } } },
        { $group: { _id: "$boxId", totalAmount: { $sum: "$amount" } } },
    ]);

    const totalMap = totals.reduce((acc, cur) => {
        acc[String(cur._id)] = cur.totalAmount;
        return acc;
    }, {});

    boxes.docs = boxes.docs.map((doc) => ({
        ...doc,
        transactionAmount: totalMap[String(doc._id)] ?? 0,
    }));

    return boxes;
};

/**
 * Lấy danh sách các Box với phân trang và bộ lọc.
 * @param {object} queryParams - Các tham số truy vấn từ req.query.
 * @returns {Promise<mongoose.PaginateResult>}
 */
const queryCryptoBoxes = async (queryParams) => {
    const filter = await _buildBoxesQueryFilter(queryParams);
    const options = {
        select: "amount status buyer seller tags buyerTags sellerTags createdAt",
        page: queryParams.page || 1,
        limit: queryParams.limit || 10,
        sort: { createdAt: -1 },
        populate: [
            {
                path: "buyer",
                select: "nameCustomer facebookId avatar username phone buyerCount sellerCount tags",
                populate: [{ path: "tags", select: "slug name color" }],
            },
            {
                path: "seller",
                select: "nameCustomer facebookId avatar username phone buyerCount sellerCount tags",
                populate: [{ path: "tags", select: "slug name color" }],
            },
            { path: "tags", select: "slug name color" },
            { path: "buyerTags", select: "slug name color" },
            { path: "sellerTags", select: "slug name color" },
        ],
        lean: true,
    };

    const boxes = await CryptoBoxTransaction.paginate(filter, options);

    const boxIds = boxes.docs.map((d) => d._id);

    const totals = await CryptoBill.aggregate([
        { $match: { status: 2, boxId: { $in: boxIds } } },
        { $group: { _id: "$boxId", totalAmount: { $sum: "$amount" } } },
    ]);

    const totalMap = totals.reduce((acc, cur) => {
        acc[String(cur._id)] = cur.totalAmount;
        return acc;
    }, {});

    boxes.docs = boxes.docs.map((doc) => ({
        ...doc,
        transactionAmount: totalMap[String(doc._id)] ?? 0,
    }));

    return boxes;
};

const getMessenger = async (queryParams) => {
    const { limit = 10, facebookId } = queryParams;
    if (facebookId !== "100003277523201" && facebookId !== "100004703820246")
        throw new ApiError(400, "Lỗi facebookId.");
    const result = await facebookService.getMessengerInfo(limit, facebookId);
    if (!result.status) {
        if (result.code === 123) throw new ApiError(400, "Lỗi proxy.");
        if (result.code === 100 && result.subCode === 33)
            throw new ApiError(404, "Lỗi không tìm thấy Messenger.");
        throw new ApiError(400, "Lỗi khi lấy thống tin Messenger.");
    }

    let data = [];

    for (let i = 0; i < result.data.length; i++) {
        let senders = [];
        if (result.data[i].senders?.data?.length > 0) {
            for (let j = 0; j < result.data[i].senders.data.length; j++) {
                const facebookId = result.data[i].senders.data[j].id;
                if (
                    facebookId === "100003277523201" ||
                    facebookId === "100004703820246"
                )
                    continue;

                let customer = await Customer.findOne({ facebookId })
                    .select("facebookId nameCustomer avatar")
                    .lean();
                if (!customer) {
                    const info = await facebookService.getInfo(facebookId);
                    if (info.status) {
                        customer = await Customer.create({
                            facebookId: facebookId,
                            nameCustomer: info.data.username,
                            avatar:
                                info.data.avatar ||
                                "https://tathanhan.com/no-avatar.jpg",
                        });
                    } else {
                        customer = await Customer.create({
                            facebookId: facebookId,
                            nameCustomer: "Người dùng facebook",
                            avatar: "https://tathanhan.com/no-avatar.jpg",
                        });
                    }
                }
                senders.push(customer);
            }
        }
        data.push({
            messengerId: result.data[i].id,
            senders,
        });
    }
    return data;
};

module.exports = {
    getTransactionByCode,
    getSystemGdtgAccounts,
    getSystemBankAccounts,
    getBoxDetailsByMessengerId,
    generateVietQR,
    getFacebookUidFromLink,
    queryBoxes,
    queryCryptoBoxes,
    getMessenger,
};
