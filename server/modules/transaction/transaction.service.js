const mongoose = require("mongoose");
const {
    Transaction,
    BoxTransaction,
    Customer,
    Staff,
    BankAccount,
    Bill,
} = require("../index.model");
const { getSocket } = require("../../socket/socketHandler");
const userLogService = require("../userLog/userLog.service");
const qrService = require("../qr/qr.service");
const customerService = require("../customer/customer.service");
const { customAlphabet } = require("nanoid");
const ApiError = require("../../utils/ApiError");
const { getPermissions } = require("../../utils/permission");
const { saveUserLogToQueue } = require("../../utils/logQueue");
const { updateData } = require("../antiScam/antiScam.service");
const ExcelJS = require("exceljs");

/**
 * Tìm các giao dịch gần nhất của một box.
 * @param {string} boxId
 * @returns {Promise<Transaction[]>}
 */
const findTransactionsByBox = async (boxId) => {
    return Transaction.find({ boxId }).sort({ createdAt: -1 }).lean();
};

/**
 * Tìm giao dịch gần nhất của một box theo status.
 * @param {string} boxId
 * @param {number} status
 * @returns {Promise<Transaction>}
 */
const findLatestTransactionByBoxAndStatus = async (boxId, status) => {
    return Transaction.findOne({ boxId, status })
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
        if (!(await Transaction.exists({ checkCode: code }))) {
            return code;
        }
    }
    throw new ApiError(
        500,
        "Không thể tạo mã giao dịch duy nhất, vui lòng thử lại."
    );
};

/**
 * Xây dựng object filter từ query params để truy vấn transactions.
 * @private
 */
const _buildTransactionsQueryFilter = async (queryParams) => {
    const {
        search,
        staffId,
        status,
        bankId,
        minAmount,
        maxAmount,
        startDate,
        endDate,
        content,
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
    if (bankId)
        filterConditions.push({
            bankId: { $in: Array.isArray(bankId) ? bankId : [bankId] },
        });
    if (content)
        filterConditions.push({ content: { $regex: content, $options: "i" } });

    if (minAmount || maxAmount) {
        const amountFilter = {};
        if (minAmount) amountFilter.$gte = Number(minAmount);
        if (maxAmount) amountFilter.$lte = Number(maxAmount);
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
        const boxes = await BoxTransaction.find({
            notes: { $exists: true, $not: { $size: 0 } },
        })
            .select("_id")
            .lean();
        boxIdConditions.push({ $in: boxes.map((b) => b._id) });
    }

    if (isLocked === "true") {
        const boxes = await BoxTransaction.find({ status: "lock" })
            .select("_id")
            .lean();
        boxIdConditions.push({ $in: boxes.map((b) => b._id) });
    }

    if (isMissing === "true") {
        const missingInfoStartDate = new Date("2023-11-01T00:00:00.000Z"); // Lấy ngày từ config
        const boxes = await BoxTransaction.find({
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
        const boxMatches = await BoxTransaction.find({
            $or: boxMatchConditions,
        })
            .select("_id")
            .lean();
        const boxIds = boxMatches.map((box) => box._id);

        filterConditions.push({
            $or: [
                { messengerId: { $regex: searchTerm, $options: "i" } },
                { content: { $regex: searchTerm, $options: "i" } },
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
const queryTransactions = async (queryParams) => {
    const filter = await _buildTransactionsQueryFilter(queryParams);
    const options = {
        page: parseInt(queryParams.page, 10) || 1,
        limit: parseInt(queryParams.limit, 10) || 10,
        populate: [
            {
                path: "staffId",
                select: "name_staff email uid_facebook avatar",
            },
            {
                path: "bankId",
                select: "bankName bankCode bankAccount bankAccountName binBank logo name",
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
    return Transaction.paginate(filter, options);
};
/**
 * Lấy chi tiết một giao dịch bằng ID.
 */
const getTransactionById = async (id) => {
    const transaction = await Transaction.findById(id).populate([
        { path: "staffId", select: "name_staff email uid_facebook avatar" },
        {
            path: "bankId",
            select: "bankName bankCode bankAccount bankAccountName binBank logo name",
        },
    ]);
    if (!transaction) throw new ApiError(404, "Không tìm thấy giao dịch.");
    return transaction;
};

/**
 * Tạo một giao dịch mới.
 */
const createTransaction = async (user, body, reqForLog) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const {
            bankId,
            typeBox,
            amount = 0,
            content,
            messengerId,
            typeFee,
            fee = 0,
            bonus = 0,
            isEncrypted = false,
        } = body;

        const permissions = await getPermissions(user.id);
        if (!permissions.some((p) => p.slug === "create-transaction"))
            throw new ApiError(403, "Không đủ quyền.");
        if (amount <= 0 && bonus <= 0)
            throw new ApiError(400, "Số tiền hoặc bonus phải lớn hơn 0.");

        const staff = await Staff.findById(user.id).session(session);
        const bank = await BankAccount.findById(bankId).session(session);
        if (!bank)
            throw new ApiError(404, "Không tìm thấy tài khoản ngân hàng.");

        let box = await BoxTransaction.findOne({ messengerId }).session(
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
                [box] = await BoxTransaction.create(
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
                const tran = await Transaction.findOne({
                    boxId: box._id,
                    status: { $nin: [2, 3] },
                })
                    .sort({ createdAt: -1 })
                    .populate([
                        {
                            path: "bankId",
                            select: "bankName bankCode bankAccount bankAccountName binBank logo name",
                        },
                    ])
                    .session(session);
                if (tran && tran.bankId.bankCode !== bank.bankCode) {
                    throw new ApiError(
                        400,
                        `Box đang hoạt động trên ngân hàng ${tran.bankId.bankName}`
                    );
                }
            } else {
                box.status = "active";
                box.flag += 1;
                await Transaction.updateMany(
                    { boxId: box._id, status: 1 },
                    { flag: box.flag },
                    { session }
                );
                await box.save({ session });
            }
        }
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
        const qrContent = `${content} ${checkCode}`;
        const decodeQr = qrService.makeVietQRContent({
            bankId: bank.binBank,
            accountId: bank.bankAccount,
            amount: totalAmount,
            description: qrContent,
        });

        const [newTransaction] = await Transaction.create(
            [
                {
                    boxId: box._id,
                    bankId: bank._id,
                    amount: oriAmount,
                    totalAmount,
                    content,
                    fee,
                    linkQr: `https://img.vietqr.io/image/${bank.binBank}-${
                        bank.bankAccount
                    }-nCr4dtn.png?amount=${totalAmount}&addInfo=${encodeURIComponent(
                        qrContent
                    )}&accountName=${encodeURIComponent(bank.bankAccountName)}`,
                    messengerId,
                    staffId: user.id,
                    typeFee,
                    bonus,
                    checkCode,
                    decodeQr,
                    flag: box.flag || 1,
                    created_at: new Date(),
                },
            ],
            { session }
        );

        await session.commitTransaction();

        // --- Side effects ---
        const populatedTransaction = await getTransactionById(
            newTransaction._id
        );
        getSocket().emit("create_transaction", {
            transaction: populatedTransaction,
        });
        await userLogService.createUserLog({
            userId: user.id,
            targetId: newTransaction._id,
            action: "CREATE_TRANSACTION",
            details: `**${user.name_staff}** đã tạo giao dịch \`${checkCode}\` trong box \`${messengerId}\`.`,
            ipAddress: reqForLog.ip,
            userAgent: reqForLog.headers["user-agent"],
        });
        updateData(box.messengerId);
        return { transaction: populatedTransaction, box };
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
 * @param {string} transactionId - ID của giao dịch cần cập nhật.
 * @param {object} updateBody - Dữ liệu cập nhật từ req.body.
 * @param {object} reqForLog - Đối tượng req để ghi log.
 * @returns {Promise<Transaction>}
 */
const updateTransactionById = async (
    user,
    transactionId,
    updateBody,
    reqForLog
) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const {
            bankId,
            typeBox,
            amount,
            content,
            messengerId,
            typeFee,
            fee = 0,
            bonus = 0,
        } = updateBody;

        // 1. Kiểm tra quyền
        const permissions = await getPermissions(user.id);
        if (!permissions.some((p) => p.slug === "create-transaction")) {
            throw new ApiError(403, "Không đủ quyền cập nhật giao dịch.");
        }

        // 2. Tìm và kiểm tra trạng thái giao dịch
        const transactionToUpdate = await Transaction.findById(
            transactionId
        ).session(session);
        if (!transactionToUpdate) {
            throw new ApiError(404, "Không tìm thấy giao dịch.");
        }
        if (
            transactionToUpdate.status !== 1 &&
            transactionToUpdate.status !== 6
        ) {
            throw new ApiError(
                400,
                "Chỉ có thể sửa giao dịch đang ở trạng thái 'Chưa nhận' hoặc 'Đã nhận'."
            );
        }

        // 3. Tìm các đối tượng liên quan
        const staff = await Staff.findById(user.id).session(session);
        const bank = await BankAccount.findById(bankId).session(session);
        if (!bank)
            throw new ApiError(404, "Không tìm thấy tài khoản ngân hàng.");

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
        let box = await BoxTransaction.findOne({ messengerId }).session(
            session
        );
        if (box && box.status === "lock")
            throw new ApiError(400, "Box đã bị khóa.");

        if (!box) {
            [box] = await BoxTransaction.create(
                [{ messengerId, staffId: user.id, typeBox }],
                { session }
            );
        } else {
            if (box.status === "active") {
            } else {
                box.status = "active";
                box.flag += 1;
                await Transaction.updateMany(
                    { boxId: box._id, status: 1 },
                    { flag: box.flag },
                    { session }
                );
                await box.save({ session });
            }
        }

        // 6. Điều chỉnh số dư Box nếu giao dịch đã được xác nhận (quan trọng)
        if (transactionToUpdate.status === 6) {
            // Hoàn lại tiền cho box cũ
            await BoxTransaction.updateOne(
                { _id: transactionToUpdate.boxId },
                { $inc: { amount: -transactionToUpdate.amount } },
                { session }
            );
            // Cộng tiền mới vào box mới (có thể trùng box cũ)
            await BoxTransaction.updateOne(
                { _id: box._id },
                { $inc: { amount: newOriAmount } },
                { session }
            );
        }

        // 7. Cập nhật giao dịch
        const qrContent = `${content} ${transactionToUpdate.checkCode}`;
        const decodeQr = qrService.makeVietQRContent({
            bankId: bank.binBank,
            accountId: bank.bankAccount,
            amount: newTotalAmount,
            description: qrContent,
        });

        const updatedFields = {
            boxId: box._id,
            bankId: bank._id,
            amount: newOriAmount,
            content,
            fee,
            totalAmount: newTotalAmount,
            linkQr: `https://img.vietqr.io/image/${bank.binBank}-${
                bank.bankAccount
            }-nCr4dtn.png?amount=${newTotalAmount}&addInfo=${encodeURIComponent(
                qrContent
            )}&accountName=${encodeURIComponent(bank.bankAccountName)}`,
            messengerId,
            typeFee,
            bonus: Number(bonus),
            flag: box.flag,
            decodeQr,
        };

        Object.assign(transactionToUpdate, updatedFields);
        await transactionToUpdate.save({ session });

        await session.commitTransaction();

        // --- Side effects ---
        const populatedTransaction = await getTransactionById(
            transactionToUpdate._id
        ); // Query lại để có data populate
        getSocket().emit("update_transaction", {
            transaction: populatedTransaction,
        });
        await userLogService.createUserLog({
            userId: user.id,
            targetId: populatedTransaction._id,
            action: "UPDATE_TRANSACTION",
            details: `**${staff.name_staff}** đã cập nhật giao dịch \`${populatedTransaction.checkCode}\`.`,
            ipAddress: reqForLog.ip,
            userAgent: reqForLog.headers["user-agent"],
        });
        updateData(box.messengerId);
        return populatedTransaction;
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
 * Xác nhận một giao dịch.
 */
const confirmTransaction = async (user, transactionId, reqForLog) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const permissions = await getPermissions(user.id);
        if (!permissions.some((p) => p.slug === "create-transaction"))
            throw new ApiError(403, "Không đủ quyền.");

        const transaction = await Transaction.findOneAndUpdate(
            { _id: transactionId, status: 1 },
            { status: 6 },
            { new: true, session }
        );
        if (!transaction)
            throw new ApiError(
                400,
                "Giao dịch không tồn tại hoặc đã được xử lý."
            );

        const box = await BoxTransaction.findById(transaction.boxId).session(
            session
        );
        if (!box) throw new ApiError(404, "Box liên quan không tồn tại.");
        if (box.status === "lock") throw new ApiError(400, "Box đã bị khóa.");

        await BoxTransaction.updateOne(
            { _id: box._id },
            { $inc: { amount: transaction.amount } },
            { session }
        );

        const existingBill = await Bill.findOne({
            boxId: box._id,
            status: 1,
        }).session(session);
        if (existingBill) {
            await Transaction.updateOne(
                { _id: transaction._id },
                { status: 7 },
                { session }
            );
        }

        await session.commitTransaction();

        // --- Side effects ---
        const staff = await Staff.findById(user.id).lean();
        getSocket().emit("confirm_transaction", { transaction });
        await userLogService.createUserLog({
            userId: user.id,
            targetId: transaction._id,
            action: "CONFIRM_TRANSACTION",
            details: `**${staff.name_staff}** đã xác nhận GD \`${transaction.checkCode}\` *CHƯA NHẬN -> ĐÃ NHẬN*.`,
            ipAddress: reqForLog.ip,
            userAgent: reqForLog.headers["user-agent"],
        });
        updateData(box.messengerId);
        return transaction;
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
const cancelTransaction = async (user, transactionId, reqForLog) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const permissions = await getPermissions(user.id);
        if (!permissions.some((p) => p.slug === "create-transaction"))
            throw new ApiError(403, "Không đủ quyền.");

        const transaction = await Transaction.findOneAndUpdate(
            { _id: transactionId, status: 1 },
            { status: 3 },
            { new: true, session }
        );
        if (!transaction)
            throw new ApiError(
                400,
                "Giao dịch không tồn tại hoặc đã được xử lý."
            );

        const box = await BoxTransaction.findById(transaction.boxId).session(
            session
        );
        if (box && box.status === "lock")
            throw new ApiError(400, "Box đã bị khóa.");

        const transactions = await Transaction.find({
            boxId: box._id,
            status: 1,
        }).session(session);
        if (box.amount === 0 && transactions.length === 0) {
            box.status = "complete";
            await box.save({ session });
        }

        await session.commitTransaction();

        // --- Side effects ---
        const staff = await Staff.findById(user.id).lean();
        getSocket().emit("cancel_transaction", { transaction });
        await userLogService.createUserLog({
            userId: user.id,
            targetId: transaction._id,
            action: "CANCEL_TRANSACTION",
            details: `**${staff.name_staff}** đã hủy GD \`${transaction.checkCode}\` *CHƯA NHẬN -> HỦY*.`,
            ipAddress: reqForLog.ip,
            userAgent: reqForLog.headers["user-agent"],
        });
        await customerService.scheduleCustomerStatUpdate(transaction.boxId);
        updateData(box.messengerId);
        return transaction;
    } catch (error) {
        await session.abortTransaction();
        throw error instanceof ApiError
            ? error
            : new ApiError(500, "Lỗi server.");
    } finally {
        session.endSession();
    }
};

const confirmTransactionService = async (checkCode, req) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        let transaction = await Transaction.findOne({ checkCode })
            .populate([
                {
                    path: "bankId",
                    select: "bankName bankCode bankAccount",
                },
            ])
            .session(session);
        if (!transaction) throw new Error("Transaction not found");

        const user = await Staff.findById("68095ebb68524ceff7da5e00").session(
            session
        );

        if (![1, 3].includes(transaction.status)) {
            throw new Error(
                `Transaction status ${transaction.status} is not valid for confirmation`
            );
        }

        if (
            transaction.bankId.bankAccount !== req.body.vaAccountNumber ||
            transaction.totalAmount !== req.body.amount
        ) {
            throw new Error("Transaction details do not match");
        }

        if (transaction.status === 3) {
            transaction = await Transaction.findOneAndUpdate(
                { _id: transaction._id },
                { $set: { status: 1 } },
                { session, new: true }
            );

            const box = await BoxTransaction.findById(
                transaction.boxId
            ).session(session);
            if (!box) throw new Error("Box not found");

            await userLogService.createUserLog({
                userId: user._id,
                targetId: transaction._id,
                action: "UNDO_BOX",
                details: `**Hệ thống GDTG** đã hoàn tác giao dịch \`${transaction.checkCode}\` *HỦY -> CHƯA NHẬN* trong box \`${box.messengerId}\`.`,
                ipAddress: req.ip,
                userAgent: req.headers["user-agent"],
            });
        }

        transaction.status = 6;
        await transaction.save({ session });

        const box = await BoxTransaction.findById(transaction.boxId).session(
            session
        );
        if (!box) throw new Error("Box not found");
        if (box.status === "lock") throw new Error("Box is locked");

        await BoxTransaction.updateOne(
            { _id: box._id },
            { $inc: { amount: transaction.amount } },
            { session }
        );

        const existingBill = await Bill.findOne({
            boxId: box._id,
            status: 1,
        }).session(session);
        if (existingBill) {
            transaction.status = 7;
            await transaction.save({ session });
        }

        await session.commitTransaction();

        const io = getSocket();
        io.emit("confirm_transaction", { transaction });

        await userLogService.createUserLog({
            userId: user._id,
            targetId: transaction._id,
            action: "CONFIRM_TRANSACTION",
            details: `**Hệ thống GDTG** đã xác nhận giao dịch \`${transaction.checkCode}\` *CHƯA NHẬN -> ĐÃ NHẬN* trong box \`${box.messengerId}\`.`,
            ipAddress: req.ip,
            userAgent: req.headers["user-agent"],
        });
        updateData(box.messengerId);
        return {
            code: "00",
            message: "Transaction confirmed successfully",
            data: transaction,
        };
    } catch (error) {
        console.error(error);
        await session.abortTransaction();
        throw error instanceof ApiError
            ? error
            : new ApiError(500, "Lỗi server.");
    } finally {
        session.endSession();
    }
};

// ================== HELPER STYLE ==================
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

function autosizeColumns(worksheet) {
    worksheet.columns.forEach((col) => {
        let maxLength = 10;
        col.eachCell({ includeEmpty: true }, (cell) => {
            const v =
                cell.value == null
                    ? ""
                    : cell.value.richText
                    ? cell.value.richText.map((r) => r.text).join("")
                    : cell.value.toString();
            maxLength = Math.max(maxLength, v.length);
        });
        col.width = Math.min(Math.max(maxLength + 2, 12), 60);
    });
}

async function buildExportTransactionsFilter(queryParams) {
    const {
        search,
        staffId,
        status,
        bankId,
        minAmount,
        maxAmount,
        startDate,
        endDate,
        content,
        // hasNotes, isLocked, isMissing // (bạn yêu cầu bỏ logic boxId → không dùng các điều kiện này để lọc)
    } = queryParams;

    const filterConditions = [];

    if (staffId) {
        filterConditions.push({
            staffId: { $in: Array.isArray(staffId) ? staffId : [staffId] },
        });
    }

    if (status) {
        filterConditions.push({
            status: {
                $in: Array.isArray(status)
                    ? status.map(Number)
                    : [Number(status)],
            },
        });
    }

    if (bankId) {
        filterConditions.push({
            bankId: { $in: Array.isArray(bankId) ? bankId : [bankId] },
        });
    }

    if (content) {
        filterConditions.push({ content: { $regex: content, $options: "i" } });
    }

    if (minAmount || maxAmount) {
        const amountFilter = {};
        if (minAmount) amountFilter.$gte = Number(minAmount);
        if (maxAmount) amountFilter.$lte = Number(maxAmount);
        filterConditions.push({ amount: amountFilter });
    }

    if (startDate || endDate) {
        const dateFilter = {};
        if (startDate) dateFilter.$gte = new Date(startDate);
        if (endDate) dateFilter.$lte = new Date(endDate);
        filterConditions.push({ createdAt: dateFilter });
    }

    // Search: KHÔNG thêm điều kiện theo boxId
    if (search?.trim()) {
        const term = search.trim();
        const orConds = [
            { messengerId: { $regex: term, $options: "i" } },
            { content: { $regex: term, $options: "i" } },
            { checkCode: { $regex: term, $options: "i" } },
        ];
        if (mongoose.Types.ObjectId.isValid(term)) {
            orConds.push({ _id: new mongoose.Types.ObjectId(term) });
        }

        // có thể tra customer ở đây nếu muốn enrich sau này (không lọc theo boxId)
        // const customer = await Customer.findOne({ facebookId: term }).select("_id").lean();

        filterConditions.push({ $or: orConds });
    }

    return filterConditions.length ? { $and: filterConditions } : {};
}
function cleanText(v) {
    if (v == null) return "";
    const s = String(v);
    // remove control chars except \t \r \n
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
/**
 * Service: thực hiện xuất Excel và ghi thẳng vào response (stream).
 * Columns giữ nguyên theo yêu cầu của bạn.
 */
async function exportTransactionsToExcelStream(res, queryParams = {}) {
    // 1) Build filter
    const filter = await buildExportTransactionsFilter(queryParams);

    // 2) Query cursor (KHÔNG phân trang), populate để hiển thị ngân hàng/messengerId
    const query = Transaction.find(filter)
        .sort({ createdAt: 1 })
        .allowDiskUse(true)
        .populate([
            { path: "staffId", select: "name_staff" },
            {
                path: "bankId",
                select: "bankName bankCode bankAccount bankAccountName binBank name",
            },
            { path: "boxId", select: "messengerId" },
        ]);

    const cursor = query.cursor();

    // 3) Workbook streaming
    const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
        useSharedStrings: true,
        useStyles: true,
    });
    const ws = workbook.addWorksheet("Transactions");

    ws.columns = [
        { header: "Mã giao dịch", key: "checkCode", width: 24 },
        { header: "Thời gian", key: "created_at", width: 20 },
        { header: "Số tiền", key: "amount", width: 14 },
        { header: "Phí", key: "fee", width: 12 },
        { header: "Tổng tiền", key: "totalAmount", width: 14 },
        { header: "Tip", key: "bonus", width: 12 },
        { header: "Trạng thái", key: "statusText", width: 20 },
        { header: "Nội dung", key: "content", width: 40 },
        { header: "Ngân hàng", key: "bankName", width: 22 },
        { header: "Số TK", key: "bankAccount", width: 18 },
        { header: "Chủ TK", key: "bankAccountName", width: 22 },
        { header: "Nhân viên", key: "staffName", width: 20 },
        { header: "MessengerId", key: "messengerId", width: 22 },
    ];

    applyHeaderStyle(ws);
    ws.getColumn("amount").numFmt = "#,##0";
    ws.getColumn("fee").numFmt = "#,##0";
    ws.getColumn("totalAmount").numFmt = "#,##0";
    ws.getColumn("bonus").numFmt = "#,##0";
    ws.getColumn("created_at").numFmt = "yyyy-mm-dd hh:mm";

    res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
        "Content-Disposition",
        `attachment; filename="transactions-${Date.now()}.xlsx"`
    );
    res.setHeader("Content-Encoding", "identity");
    workbook.stream.pipe(res);

    const HARD_CAP = Number(process.env.EXPORT_TX_HARD_CAP || 500000);
    let count = 0;

    for await (const tx of cursor) {
        const bank = tx.bankId || {};
        const box = tx.boxId || {};

        ws.addRow({
            checkCode: cleanText(tx.checkCode),
            created_at: asDate(tx.created_at || tx.createdAt),
            amount: asNumber(tx.amount),
            fee: asNumber(tx.fee),
            totalAmount: asNumber(tx.totalAmount),
            bonus: asNumber(tx.bonus),
            statusText: getStatusLabel(tx.status),
            content: cleanText(tx.content),
            bankName: cleanText(bank.bankName || bank.name || bank.bankCode),
            bankAccount: cleanText(bank.bankAccount),
            bankAccountName: cleanText(bank.bankAccountName),
            staffName: cleanText(tx.staffId.name_staff),
            messengerId: cleanText(box.messengerId),
        }).commit();

        count++;
        if (count >= HARD_CAP) break;
    }

    autosizeColumns(ws);
    await ws.commit();
    await workbook.commit();
}

module.exports = {
    findTransactionsByBox,
    findLatestTransactionByBoxAndStatus,
    queryTransactions,
    getTransactionById,
    createTransaction,
    updateTransactionById,
    confirmTransaction,
    cancelTransaction,
    confirmTransactionService,
    exportTransactionsToExcelStream,
};
