const mongoose = require("mongoose");
const {
    CryptoTransaction,
    CryptoBoxTransaction,
    Customer,
    Staff,
    BankAccount,
    CryptoBill,
    Crypto,
} = require("../index.model");
const { getSocket } = require("../../socket/socketHandler");
const userLogService = require("../userLog/userLog.service");
const qrService = require("../qr/qr.service");
const customerService = require("../customer/customer.service");
const { customAlphabet } = require("nanoid");
const ApiError = require("../../utils/ApiError");
const { getPermissions } = require("../../utils/permission");
const config = require("../../config");
const { updateCryptoData } = require("../antiScam/antiScam.service");
const ExcelJS = require("exceljs");
/**
 * Tìm các giao dịch gần nhất của một box.
 * @param {string} boxId
 * @returns {Promise<CryptoTransaction[]>}
 */
const findCryptoTransactionsByBox = async (boxId) => {
    return CryptoTransaction.find({ boxId }).sort({ createdAt: -1 }).lean();
};

/**
 * Tìm giao dịch gần nhất của một box theo status.
 * @param {string} boxId
 * @param {number} status
 * @returns {Promise<CryptoTransaction>}
 */
const findLatestCryptoTransactionByBoxAndStatus = async (boxId, status) => {
    return CryptoTransaction.findOne({ boxId, status })
        .sort({ createdAt: -1 })
        .lean();
};

/**
 * Tạo một mã checkCode duy nhất.
 * @private
 */
const _generateUniqueCheckCode = async () => {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const nanoid = customAlphabet(alphabet, 8);
    for (let i = 0; i < 5; i++) {
        // Thử tối đa 5 lần
        const code = nanoid();
        if (!(await CryptoTransaction.exists({ checkCode: code }))) {
            return code;
        }
    }
    throw new ApiError(
        500,
        "Không thể tạo mã giao dịch duy nhất, vui lòng thử lại."
    );
};

/**
 * Xây dựng object filter từ query params để truy vấn cryptoTransactions.
 * @private
 */
const _buildCryptoTransactionsQueryFilter = async (queryParams) => {
    const {
        search,
        staffId,
        status,
        cryptoId,
        minAmount,
        maxAmount,
        startDate,
        endDate,
        hasNotes,
        isLocked,
        isMissing,
    } = queryParams;

    // Sử dụng $and để kết hợp tất cả các điều kiện lọc một cách an toàn
    const filterConditions = [];

    // Các filter đơn giản
    if (staffId)
        filterConditions.push({
            staffId: { $in: Array.isArray(staffId) ? staffId : [staffId] },
        });
    if (status)
        filterConditions.push({
            status: {
                $in: Array.isArray(status)
                    ? status.map(Number)
                    : [Number(status)],
            },
        });
    if (cryptoId)
        filterConditions.push({
            cryptoId: { $in: Array.isArray(cryptoId) ? cryptoId : [cryptoId] },
        });

    if (minAmount || maxAmount) {
        const amountFilter = {};
        if (minAmount) amountFilter.$gte = Number(minAmount * config.cryptoNum);
        if (maxAmount) amountFilter.$lte = Number(maxAmount * config.cryptoNum);
        filterConditions.push({ amount: amountFilter });
    }
    if (startDate || endDate) {
        const dateFilter = {};
        if (startDate) dateFilter.$gte = new Date(startDate);
        if (endDate) dateFilter.$lte = new Date(endDate);
        filterConditions.push({ createdAt: dateFilter });
    }

    // Các filter phức tạp cần truy vấn bảng khác
    const boxIdConditions = [];

    if (hasNotes === "true") {
        const boxes = await CryptoBoxTransaction.find({
            notes: { $exists: true, $not: { $size: 0 } },
        })
            .select("_id")
            .lean();
        boxIdConditions.push({ $in: boxes.map((b) => b._id) });
    }

    if (isLocked === "true") {
        const boxes = await CryptoBoxTransaction.find({ status: "lock" })
            .select("_id")
            .lean();
        boxIdConditions.push({ $in: boxes.map((b) => b._id) });
    }

    if (isMissing === "true") {
        const missingInfoStartDate = new Date("2023-11-01T00:00:00.000Z"); // Lấy ngày từ config
        const boxes = await CryptoBoxTransaction.find({
            $and: [
                { $or: [{ buyer: { $exists: false } }, { buyer: null }] },
                { $or: [{ seller: { $exists: false } }, { seller: null }] },
            ],
            createdAt: { $gte: missingInfoStartDate },
        })
            .select("_id")
            .lean();

        boxIdConditions.push({ $in: boxes.map((b) => b._id) });
    }

    // Nếu có bất kỳ điều kiện lọc nào theo boxId, gộp chúng lại
    if (boxIdConditions.length > 0) {
        // Lấy phần giao của các mảng ID (chỉ những boxId thỏa mãn TẤT CẢ điều kiện)
        const idArrays = boxIdConditions.map((cond) => cond.$in);
        const intersection = idArrays.reduce((a, b) =>
            a.filter((c) => b.some((d) => d.equals(c)))
        );
        filterConditions.push({ boxId: { $in: intersection } });
    }

    // Xử lý filter `search` cuối cùng vì nó dùng `$or`
    if (search?.trim()) {
        const searchTerm = search.trim();
        let boxMatchConditions = [
            { messengerId: { $regex: searchTerm, $options: "i" } },
        ];
        if (mongoose.Types.ObjectId.isValid(searchTerm)) {
            boxMatchConditions.push({
                _id: new mongoose.Types.ObjectId(searchTerm),
            });
        }
        const customer = await Customer.findOne({
            facebookId: searchTerm,
        }).lean();
        if (customer) {
            boxMatchConditions.push({ buyer: customer._id });
            boxMatchConditions.push({ seller: customer._id });
        }
        const boxMatches = await CryptoBoxTransaction.find({
            $or: boxMatchConditions,
        })
            .select("_id")
            .lean();
        const boxIds = boxMatches.map((box) => box._id);

        filterConditions.push({
            $or: [
                { messengerId: { $regex: searchTerm, $options: "i" } },
                { boxId: { $in: boxIds } },
                { checkCode: { $regex: searchTerm, $options: "i" } },
            ],
        });
    }

    // Trả về object query cuối cùng
    return filterConditions.length > 0 ? { $and: filterConditions } : {};
};

/**
 * Lấy danh sách giao dịch với bộ lọc và phân trang.
 */
const queryCryptoTransactions = async (queryParams) => {
    const filter = await _buildCryptoTransactionsQueryFilter(queryParams);
    const options = {
        page: parseInt(queryParams.page, 10) || 1,
        limit: parseInt(queryParams.limit, 10) || 10,
        populate: [
            {
                path: "staffId",
                select: "name_staff email uid_facebook avatar",
            },
            {
                path: "cryptoId",
                select: "platform wallet",
            },
            {
                path: "boxId",
                select: "amount messengerId notes status typeBox senders buyer seller isEncrypted",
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
        ],
        sort: { createdAt: -1 },
        lean: true,
    };
    return CryptoTransaction.paginate(filter, options);
};
/**
 * Lấy chi tiết một giao dịch bằng ID.
 */
const getCryptoTransactionById = async (id) => {
    const cryptoTransaction = await CryptoTransaction.findById(id).populate([
        { path: "staffId", select: "name_staff email uid_facebook avatar" },
        {
            path: "cryptoId",
            select: "platform wallet",
        },
    ]);
    if (!cryptoTransaction)
        throw new ApiError(404, "Không tìm thấy giao dịch.");
    return cryptoTransaction;
};

/**
 * Tạo một giao dịch mới.
 */
const createCryptoTransaction = async (user, body, reqForLog) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        let {
            cryptoId,
            typeBox,
            amount = 0,
            messengerId,
            typeFee,
            fee = 0,
            bonus = 0,
            isEncrypted = false,
            currency = "USDT",
        } = body;

        const permissions = await getPermissions(user.id);
        if (!permissions.some((p) => p.slug === "create-crypto-transaction"))
            throw new ApiError(403, "Không đủ quyền.");
        if (amount <= 0 && bonus <= 0)
            throw new ApiError(400, "Số tiền hoặc bonus phải lớn hơn 0.");

        const crypto = await Crypto.findById(cryptoId).session(session);
        if (!crypto) throw new ApiError(404, "Không tìm thấy crypto.");

        let box = await CryptoBoxTransaction.findOne({ messengerId }).session(
            session
        );
        if (box && box.status === "lock")
            throw new ApiError(400, "Box đã bị khóa.");

        if (!box || box.status === "draft") {
            let senders = [];
            // senders = (await getMessInfo(messengerId)).data;

            if (box?.status === "draft") {
                box.typeBox = typeBox;
                box.isEncrypted = isEncrypted;
                box.status = "active";

                await box.save({ session });
            } else
                [box] = await CryptoBoxTransaction.create(
                    [
                        {
                            messengerId,
                            staffId: user.id,
                            typeBox,
                            isEncrypted,
                            senders,
                        },
                    ],
                    { session }
                );
        } else {
            if (box.status === "active") {
                const tran = await CryptoTransaction.findOne({
                    boxId: box._id,
                    status: { $nin: [2, 3] },
                })
                    .sort({ createdAt: -1 })
                    .populate([
                        {
                            path: "cryptoId",
                        },
                    ])
                    .session(session);
                if (tran && tran.cryptoId.platform !== crypto.platform) {
                    throw new ApiError(
                        400,
                        `Box đang hoạt động trên nền tảng ${tran.cryptoId.platform}`
                    );
                }
            } else {
                box.status = "active";
                box.flag += 1;
                await CryptoTransaction.updateMany(
                    { boxId: box._id, status: 1 },
                    { flag: box.flag },
                    { session }
                );
                await box.save({ session });
            }
        }

        amount = Math.round(Number(amount) * config.cryptoNum);
        fee = Math.round(Number(fee) * config.cryptoNum);
        bonus = Math.round(Number(bonus) * config.cryptoNum);

        // Tính toán số tiền
        let oriAmount = Number(amount);
        let totalAmount = Number(amount) + Number(bonus);
        if (typeFee === "buyer") totalAmount += Number(fee);
        else if (typeFee === "seller") oriAmount -= Number(fee);
        else if (typeFee === "split") {
            oriAmount -= Number(fee) / 2;
            totalAmount += Number(fee) / 2;
        }

        if (oriAmount < 0 || totalAmount < 0) {
            throw new ApiError(400, "Số tiền không hợp lệ.");
        }

        const checkCode = await _generateUniqueCheckCode();

        const [newCryptoTransaction] = await CryptoTransaction.create(
            [
                {
                    boxId: box._id,
                    amount: oriAmount,
                    totalAmount,
                    fee,
                    messengerId,
                    staffId: user.id,
                    cryptoId: crypto._id,
                    currency,
                    typeFee,
                    bonus,
                    checkCode,
                    flag: box.flag || 1,
                    created_at: new Date(),
                },
            ],
            { session }
        );

        await session.commitTransaction();

        // --- Side effects ---
        const populatedCryptoTransaction = await getCryptoTransactionById(
            newCryptoTransaction._id
        );
        getSocket().emit("create_crypto_transaction", {
            cryptoTransaction: populatedCryptoTransaction,
        });
        await userLogService.createUserLog({
            userId: user.id,
            targetId: newCryptoTransaction._id,
            action: "CREATE_CRYPTO_TRANSACTION",
            details: `**${user.name_staff}** đã tạo giao dịch \`${checkCode}\` trong box \`${messengerId}\`.`,
            ipAddress: reqForLog.ip,
            userAgent: reqForLog.headers["user-agent"],
        });
        updateCryptoData(box.messengerId);
        return { cryptoTransaction: populatedCryptoTransaction, box };
    } catch (error) {
        console.log(error);
        await session.abortTransaction();
        throw error instanceof ApiError
            ? error
            : new ApiError(500, "Lỗi server.");
    } finally {
        session.endSession();
    }
};

/**
 * Cập nhật một giao dịch. Logic yêu cầu tất cả các trường phải được cung cấp.
 * @param {object} user - Người dùng thực hiện.
 * @param {string} cryptoTransactionId - ID của giao dịch cần cập nhật.
 * @param {object} updateBody - Dữ liệu cập nhật từ req.body.
 * @param {object} reqForLog - Đối tượng req để ghi log.
 * @returns {Promise<CryptoTransaction>}
 */
const updateCryptoTransactionById = async (
    user,
    cryptoTransactionId,
    updateBody,
    reqForLog
) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        let {
            cryptoId,
            typeBox,
            amount,
            messengerId,
            typeFee,
            fee = 0,
            bonus = 0,
            currency,
        } = updateBody;

        // 1. Kiểm tra quyền
        const permissions = await getPermissions(user.id);
        if (!permissions.some((p) => p.slug === "create-crypto-transaction")) {
            throw new ApiError(403, "Không đủ quyền cập nhật giao dịch.");
        }

        // 2. Tìm và kiểm tra trạng thái giao dịch
        const cryptoTransactionToUpdate = await CryptoTransaction.findById(
            cryptoTransactionId
        ).session(session);
        if (!cryptoTransactionToUpdate) {
            throw new ApiError(404, "Không tìm thấy giao dịch.");
        }
        if (
            cryptoTransactionToUpdate.status !== 1 &&
            cryptoTransactionToUpdate.status !== 6
        ) {
            throw new ApiError(
                400,
                "Chỉ có thể sửa giao dịch đang ở trạng thái 'Chưa nhận' hoặc 'Đã nhận'."
            );
        }

        // 3. Tìm các đối tượng liên quan
        const staff = await Staff.findById(user.id).session(session);
        const crypto = await Crypto.findById(cryptoId).session(session);
        if (!crypto) throw new ApiError(404, "Không tìm thấy crypto.");

        amount = Math.round(Number(amount) * config.cryptoNum);
        fee = Math.round(Number(fee) * config.cryptoNum);
        bonus = Math.round(Number(bonus) * config.cryptoNum);

        // 4. Tính toán lại số tiền
        let newOriAmount = Number(amount);
        let newTotalAmount = Number(amount) + Number(bonus);
        if (typeFee === "buyer") newTotalAmount += Number(fee);
        else if (typeFee === "seller") newOriAmount -= Number(fee);
        else if (typeFee === "split") {
            newOriAmount -= Number(fee) / 2;
            newTotalAmount += Number(fee) / 2;
        }
        if (newOriAmount < 0 || newTotalAmount < 0)
            throw new ApiError(400, "Số tiền giao dịch phải lớn hơn 0.");

        // 5. Xử lý logic Box (tìm, tạo mới, hoặc kích hoạt lại)
        let box = await CryptoBoxTransaction.findOne({ messengerId }).session(
            session
        );
        if (box && box.status === "lock")
            throw new ApiError(400, "Box đã bị khóa.");

        if (!box) {
            [box] = await CryptoBoxTransaction.create(
                [{ messengerId, staffId: user.id, typeBox }],
                { session }
            );
        } else {
            if (box.status === "active") {
            } else {
                box.status = "active";
                box.flag += 1;
                await CryptoTransaction.updateMany(
                    { boxId: box._id, status: 1 },
                    { flag: box.flag },
                    { session }
                );
                await box.save({ session });
            }
        }

        // 6. Điều chỉnh số dư Box nếu giao dịch đã được xác nhận (quan trọng)
        if (cryptoTransactionToUpdate.status === 6) {
            // Hoàn lại tiền cho box cũ
            await CryptoBoxTransaction.updateOne(
                { _id: cryptoTransactionToUpdate.boxId },
                { $inc: { amount: -cryptoTransactionToUpdate.amount } },
                { session }
            );
            // Cộng tiền mới vào box mới (có thể trùng box cũ)
            await CryptoBoxTransaction.updateOne(
                { _id: box._id },
                { $inc: { amount: newOriAmount } },
                { session }
            );
        }

        const updatedFields = {
            boxId: box._id,
            cryptoId: crypto._id,
            currency,
            amount: newOriAmount,
            fee,
            totalAmount: newTotalAmount,
            messengerId,
            typeFee,
            bonus,
            flag: box.flag,
        };

        Object.assign(cryptoTransactionToUpdate, updatedFields);
        await cryptoTransactionToUpdate.save({ session });

        await session.commitTransaction();

        // --- Side effects ---
        const populatedCryptoTransaction = await getCryptoTransactionById(
            cryptoTransactionToUpdate._id
        ); // Query lại để có data populate
        getSocket().emit("update_crypto_transaction", {
            cryptoTransaction: populatedCryptoTransaction,
        });
        await userLogService.createUserLog({
            userId: user.id,
            targetId: populatedCryptoTransaction._id,
            action: "UPDATE_CRYPTO_TRANSACTION",
            details: `**${staff.name_staff}** đã cập nhật giao dịch \`${populatedCryptoTransaction.checkCode}\`.`,
            ipAddress: reqForLog.ip,
            userAgent: reqForLog.headers["user-agent"],
        });
        updateCryptoData(box.messengerId);
        return populatedCryptoTransaction;
    } catch (error) {
        console.log(error);
        await session.abortTransaction();
        throw error instanceof ApiError
            ? error
            : new ApiError(500, "Lỗi server.");
    } finally {
        session.endSession();
    }
};

/**
 * Xác nhận một giao dịch.
 */
const confirmCryptoTransaction = async (
    user,
    cryptoTransactionId,
    reqForLog
) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const permissions = await getPermissions(user.id);
        if (!permissions.some((p) => p.slug === "create-crypto-transaction"))
            throw new ApiError(403, "Không đủ quyền.");

        const cryptoTransaction = await CryptoTransaction.findOneAndUpdate(
            { _id: cryptoTransactionId, status: 1 },
            { status: 6 },
            { new: true, session }
        );
        if (!cryptoTransaction)
            throw new ApiError(
                400,
                "Giao dịch không tồn tại hoặc đã được xử lý."
            );

        const box = await CryptoBoxTransaction.findById(
            cryptoTransaction.boxId
        ).session(session);
        if (!box) throw new ApiError(404, "Box liên quan không tồn tại.");
        if (box.status === "lock") throw new ApiError(400, "Box đã bị khóa.");

        await CryptoBoxTransaction.updateOne(
            { _id: box._id },
            { $inc: { amount: cryptoTransaction.amount } },
            { session }
        );

        const existingCryptoBill = await CryptoBill.findOne({
            boxId: box._id,
            status: 1,
        }).session(session);
        if (existingCryptoBill) {
            await CryptoTransaction.updateOne(
                { _id: cryptoTransaction._id },
                { status: 7 },
                { session }
            );
        }

        await session.commitTransaction();

        // --- Side effects ---
        const staff = await Staff.findById(user.id).lean();
        getSocket().emit("confirm_crypto_transaction", { cryptoTransaction });
        await userLogService.createUserLog({
            userId: user.id,
            targetId: cryptoTransaction._id,
            action: "CONFIRM_CRYPTO_TRANSACTION",
            details: `**${staff.name_staff}** đã xác nhận GD \`${cryptoTransaction.checkCode}\` *CHƯA NHẬN -> ĐÃ NHẬN*.`,
            ipAddress: reqForLog.ip,
            userAgent: reqForLog.headers["user-agent"],
        });
        updateCryptoData(box.messengerId);
        return cryptoTransaction;
    } catch (error) {
        await session.abortTransaction();
        throw error instanceof ApiError
            ? error
            : new ApiError(500, "Lỗi server.");
    } finally {
        session.endSession();
    }
};

/**
 * Hủy một giao dịch.
 */
const cancelCryptoTransaction = async (
    user,
    cryptoTransactionId,
    reqForLog
) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const permissions = await getPermissions(user.id);
        if (!permissions.some((p) => p.slug === "create-crypto-transaction"))
            throw new ApiError(403, "Không đủ quyền.");

        const cryptoTransaction = await CryptoTransaction.findOneAndUpdate(
            { _id: cryptoTransactionId, status: 1 },
            { status: 3 },
            { new: true, session }
        );
        if (!cryptoTransaction)
            throw new ApiError(
                400,
                "Giao dịch không tồn tại hoặc đã được xử lý."
            );

        const box = await CryptoBoxTransaction.findById(
            cryptoTransaction.boxId
        ).session(session);
        if (box && box.status === "lock")
            throw new ApiError(400, "Box đã bị khóa.");

        await session.commitTransaction();

        // --- Side effects ---
        const staff = await Staff.findById(user.id).lean();
        getSocket().emit("cancel_crypto_transaction", { cryptoTransaction });
        await userLogService.createUserLog({
            userId: user.id,
            targetId: cryptoTransaction._id,
            action: "CANCEL_CRYPTO_TRANSACTION",
            details: `**${staff.name_staff}** đã hủy GD \`${cryptoTransaction.checkCode}\` *CHƯA NHẬN -> HỦY*.`,
            ipAddress: reqForLog.ip,
            userAgent: reqForLog.headers["user-agent"],
        });
        await customerService.scheduleCustomerStatUpdate(
            cryptoTransaction.boxId
        );
        updateCryptoData(box.messengerId);
        return cryptoTransaction;
    } catch (error) {
        await session.abortTransaction();
        throw error instanceof ApiError
            ? error
            : new ApiError(500, "Lỗi server.");
    } finally {
        session.endSession();
    }
};

function cleanText(v) {
    if (v == null) return "";
    const s = String(v);
    return s.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "");
}
function asNumber(v) {
    if (v == null || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
}
function asDate(v) {
    if (!v) return null;
    const d = new Date(v);
    if (isNaN(d)) return null;
    return new Date(d.getTime() + 7 * 60 * 60 * 1000);
}

function getStatusLabel(code) {
    switch (Number(code)) {
        case 1:
            return "Chưa nhận";
        case 2:
            return "Thành công";
        case 3:
            return "Hủy";
        case 6:
            return "Đã nhận";
        case 7:
            return "Đang xử lý";
        case 8:
            return "Hoàn thành một phần";
        default:
            return String(code || "");
    }
}

function applyHeaderStyle(worksheet) {
    const firstRow = worksheet.getRow(1);
    firstRow.font = { bold: true };
    firstRow.alignment = { vertical: "middle", horizontal: "center" };
    firstRow.eachCell((cell) => {
        cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFEFEFEF" },
        };
        cell.border = {
            top: { style: "thin" },
            left: { style: "thin" },
            bottom: { style: "thin" },
            right: { style: "thin" },
        };
    });
    worksheet.views = [{ state: "frozen", ySplit: 1 }];
    worksheet.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: 1, column: worksheet.columnCount },
    };
}

// ---- filter cho crypto (tương tự transaction, bỏ các thứ liên quan bank) ----
async function buildExportCryptoFilter(queryParams) {
    const {
        search,
        staffId,
        status,
        cryptoId,
        currency,
        typeFee,
        minAmount,
        maxAmount,
        startDate,
        endDate,
    } = queryParams;

    const and = [];

    if (staffId)
        and.push({
            staffId: { $in: Array.isArray(staffId) ? staffId : [staffId] },
        });
    if (status)
        and.push({
            status: {
                $in: Array.isArray(status)
                    ? status.map(Number)
                    : [Number(status)],
            },
        });
    if (cryptoId)
        and.push({
            cryptoId: { $in: Array.isArray(cryptoId) ? cryptoId : [cryptoId] },
        });
    if (currency)
        and.push({
            currency: { $in: Array.isArray(currency) ? currency : [currency] },
        });
    if (typeFee)
        and.push({
            typeFee: { $in: Array.isArray(typeFee) ? typeFee : [typeFee] },
        });

    if (minAmount || maxAmount) {
        const f = {};
        if (minAmount) f.$gte = Number(minAmount);
        if (maxAmount) f.$lte = Number(maxAmount);
        and.push({ amount: f });
    }

    if (startDate || endDate) {
        const df = {};
        if (startDate) df.$gte = new Date(startDate);
        if (endDate) df.$lte = new Date(endDate);
        // schema có cả created_at và timestamps(createdAt). Dùng createdAt để sort/index hiệu quả
        and.push({ createdAt: df });
    }

    if (search?.trim()) {
        const term = search.trim();
        const or = [
            { messengerId: { $regex: term, $options: "i" } },
            { checkCode: { $regex: term, $options: "i" } },
        ];
        if (mongoose.Types.ObjectId.isValid(term)) {
            or.push({ _id: new mongoose.Types.ObjectId(term) });
        }
        and.push({ $or: or });
    }

    return and.length ? { $and: and } : {};
}

/**
 * Export CryptoTransaction ra Excel (stream)
 * - Không paginate
 * - allowDiskUse(true) để tránh lỗi 32MB sort
 * - KHÔNG autosizeColumns với WorkbookWriter (tránh corrupt file)
 */
async function exportCryptoToExcelStream(res, queryParams = {}) {
    const filter = await buildExportCryptoFilter(queryParams);

    // Nếu bạn cần populate crypto/staff/box, bật các dòng tương ứng
    const query = CryptoTransaction.find(filter)
        .sort({ createdAt: 1 }) // nên có index { createdAt: -1 } / { status: 1, createdAt: -1 }
        .allowDiskUse(true)
        .populate([
            { path: "staffId", select: "name_staff" },
            { path: "cryptoId", select: "platform wallet" }, // tuỳ schema Crypto của bạn
            { path: "boxId", select: "messengerId" },
        ]);

    const cursor = query.cursor({ batchSize: 500 });

    res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
        "Content-Disposition",
        `attachment; filename="crypto-transactions-${Date.now()}.xlsx"`
    );
    res.setHeader("Content-Encoding", "identity");

    const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
        useSharedStrings: true,
        useStyles: true,
    });
    const ws = workbook.addWorksheet("CryptoTransactions");

    ws.columns = [
        { header: "Mã GD", key: "checkCode", width: 22 },
        { header: "Thời gian", key: "created_at", width: 20 }, // format dưới
        { header: "Tiền tệ", key: "currency", width: 10 },
        { header: "Số tiền", key: "amount", width: 14 },
        { header: "Phí", key: "fee", width: 12 },
        { header: "Tổng tiền", key: "totalAmount", width: 14 },
        { header: "Tip", key: "bonus", width: 12 },
        { header: "Loại phí", key: "typeFee", width: 10 }, // buyer/seller/split/free
        { header: "Trạng thái", key: "statusText", width: 20 },
        { header: "MessengerId", key: "messengerId", width: 24 },
        { header: "Nhân viên", key: "staffName", width: 20 },
        { header: "Sàn", key: "platform", width: 18 },
        { header: "Ví", key: "wallet", width: 30 },
    ];

    applyHeaderStyle(ws);
    ws.getColumn("amount").numFmt = "0.00######";
    ws.getColumn("fee").numFmt = "0.00######";
    ws.getColumn("totalAmount").numFmt = "0.00######";
    ws.getColumn("bonus").numFmt = "0.00######";
    ws.getColumn("created_at").numFmt = "yyyy-mm-dd hh:mm";

    const HARD_CAP = Number(process.env.EXPORT_CRYPTO_TX_HARD_CAP || 500000);

    workbook.stream.pipe(res);

    let count = 0;
    for await (const tx of cursor) {
        const staff = tx.staffId || {};
        const crypto = tx.cryptoId || {};
        const box = tx.boxId || {};

        ws.addRow({
            checkCode: cleanText(tx.checkCode),
            created_at: asDate(tx.created_at || tx.createdAt),
            currency: cleanText(tx.currency),
            amount: asNumber(tx.amount / config.cryptoNum),
            fee: asNumber(tx.fee / config.cryptoNum),
            totalAmount: asNumber(tx.totalAmount / config.cryptoNum),
            bonus: asNumber(tx.bonus / config.cryptoNum),
            typeFee: cleanText(tx.typeFee),
            statusText: getStatusLabel(tx.status),
            messengerId: cleanText(tx.messengerId || box.messengerId),
            staffName: cleanText(staff.name_staff),
            platform: cleanText(tx.cryptoId.platform),
            wallet: cleanText(tx.cryptoId.wallet),
        }).commit();

        if (++count >= HARD_CAP) break;
    }

    await ws.commit();
    await workbook.commit(); // không res.end() thủ công
}

module.exports = {
    findCryptoTransactionsByBox,
    findLatestCryptoTransactionByBoxAndStatus,
    queryCryptoTransactions,
    getCryptoTransactionById,
    createCryptoTransaction,
    updateCryptoTransactionById,
    confirmCryptoTransaction,
    cancelCryptoTransaction,
    exportCryptoToExcelStream,
};
