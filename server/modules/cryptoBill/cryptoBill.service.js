const mongoose = require("mongoose");
const {
    CryptoBill,
    BankApi,
    CryptoBoxTransaction,
    Customer,
    Staff,
    CryptoTransaction,
    Stk,
    Shift,
    Currency,
} = require("../index.model");
const { getSocket } = require("../../socket/socketHandler");
const ApiError = require("../../utils/ApiError");
const { getPermissions } = require("../../utils/permission");
const customerService = require("../customer/customer.service");
const config = require("../../config");
const { updateCryptoData } = require("../antiScam/antiScam.service");
const ExcelJS = require("exceljs");

// --- Các hàm service đã viết ở phần trước ---
// queryCryptoBills, getCryptoBillById, createCryptoBill, confirmCryptoBill
// ... (giữ nguyên các hàm đã có)

/**
 * Tìm hóa đơn gần nhất của một box.
 * @param {string} boxId
 * @returns {Promise<CryptoBill>}
 */
const findLatestCryptoBillByBox = async (boxId) => {
    return CryptoBill.findOne({ boxId }).sort({ createdAt: -1 }).lean();
};

/**
 * Xây dựng object filter từ query params để truy vấn cryptoBills.
 * @private
 */
const _buildCryptoBillsQueryFilter = async (queryParams) => {
    const filter = {};
    const {
        search,
        staffId,
        status,
        currency,
        minAmount,
        maxAmount,
        startDate,
        endDate,
        wallet,
        hasNotes,
        isLocked,
        isMissing,
    } = queryParams;

    if (staffId)
        filter.staffId = { $in: Array.isArray(staffId) ? staffId : [staffId] };
    if (status)
        filter.status = {
            $in: Array.isArray(status) ? status.map(Number) : [Number(status)],
        };
    if (currency)
        filter.currency = {
            $in: Array.isArray(currency) ? currency : [currency],
        };
    if (wallet) filter.wallet = { $regex: wallet, $options: "i" };

    if (minAmount || maxAmount) {
        filter.amount = {};
        if (minAmount) amountFilter.$gte = Number(minAmount * config.cryptoNum);
        if (maxAmount) amountFilter.$lte = Number(maxAmount * config.cryptoNum);
    }
    if (startDate || endDate) {
        filter.createdAt = {};
        if (startDate) filter.createdAt.$gte = new Date(startDate);
        if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    if (search) {
        let boxMatchConditions = [
            { messengerId: { $regex: search, $options: "i" } },
        ];
        if (mongoose.Types.ObjectId.isValid(search)) {
            boxMatchConditions.push({
                _id: new mongoose.Types.ObjectId(search),
            });
        }
        const customer = await Customer.findOne({
            facebookId: search.trim(),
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
        filter.$or = [
            { wallet: { $regex: search, $options: "i" } },
            { boxId: { $in: boxIds } },
        ];
    }

    if (hasNotes === "true") {
        const boxWithNotes = await CryptoBoxTransaction.find({
            notes: { $ne: [] },
        }).select("_id");
        const boxIdsWithNotes = boxWithNotes.map((box) => box._id);
        filter.boxId = { $in: boxIdsWithNotes };
    }

    if (isLocked === "true") {
        const lockedBoxes = await CryptoBoxTransaction.find({
            status: "lock",
        }).select("_id");
        const lockedBoxIds = lockedBoxes.map((box) => box._id);
        filter.boxId = { $in: lockedBoxIds };
    }

    if (isMissing === "true") {
        const startDate = new Date("2023-11-01T00:00:00.000Z");

        const isMissingBoxes = await CryptoBoxTransaction.find({
            $and: [
                {
                    $or: [{ buyer: { $exists: false } }, { buyer: null }],
                },
                {
                    $or: [{ seller: { $exists: false } }, { seller: null }],
                },
            ],
            createdAt: { $gte: startDate },
        }).select("_id");

        const isMissingBoxIds = isMissingBoxes.map((box) => box._id);
        filter.boxId = { $in: isMissingBoxIds };
    }

    return filter;
};

/**
 * Lấy danh sách CryptoBills với phân trang và bộ lọc.
 * @param {object} queryParams - Các tham số truy vấn từ req.query.
 * @returns {Promise<mongoose.PaginateResult>}
 */
const queryCryptoBills = async (queryParams) => {
    const filter = await _buildCryptoBillsQueryFilter(queryParams);
    const { page = 1, limit = 10 } = queryParams;
    const options = {
        page: Number(page),
        limit: Number(limit),
        populate: [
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
    return CryptoBill.paginate(filter, options);
};

/**
 * Lấy chi tiết một CryptoBill bằng ID.
 * @param {string} id - ID của CryptoBill.
 * @returns {Promise<CryptoBill>}
 */
const getCryptoBillById = async (id) => {
    const cryptoBill = await CryptoBill.findById(id).populate([
        {
            path: "cryptoBillId",
            select: "currency wallet amount bonus typeTransfer boxId status staffId cryptoBillId",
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
    ]);
    if (!cryptoBill) {
        throw new ApiError(404, "Không tìm thấy CryptoBill");
    }
    return cryptoBill;
};

/**
 * Tạo một CryptoBill mới (thanh khoản).
 * @param {object} user - Người dùng đang thực hiện hành động (từ req.user).
 * @param {object} cryptoBillBody - Dữ liệu của CryptoBill từ req.body.
 * @returns {Promise<{buyerCryptoBill: CryptoBill, sellerCryptoBill: CryptoBill}>}
 */
const createCryptoBill = async (user, cryptoBillBody) => {
    // 1. Khởi tạo session cho transaction
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        let { boxId, buyer, seller, updateTag } = cryptoBillBody;
        const staff = await Staff.findById(user.id).session(session);

        // 2. Kiểm tra quyền và các điều kiện nghiệp vụ
        const permissions = await getPermissions(user.id);
        if (!permissions.some((p) => p.slug === "create-crypto-bill"))
            throw new ApiError(403, "Không đủ quyền tạo thanh khoản.");

        const box = await CryptoBoxTransaction.findById(boxId).session(session);
        if (!box) throw new ApiError(404, "Không tìm thấy Box.");
        if (box.status === "lock")
            throw new ApiError(
                400,
                "Box đã bị khóa và không thể tạo thanh khoản."
            );
        if (
            await CryptoBill.findOne({ boxId: box._id, status: 1 }).session(
                session
            )
        )
            throw new ApiError(
                400,
                "Box này đang có một thanh khoản chờ xử lý."
            );

        // 3. Kiểm tra số dư (logic này nên được kiểm tra bên trong transaction để đảm bảo dữ liệu nhất quán)
        let boxAmount = box.amount;

        if (buyer) {
            buyer.amount = Math.round(Number(buyer.amount) * config.cryptoNum);
            buyer.bonus = buyer.bonus
                ? Math.round(Number(buyer.bonus) * config.cryptoNum)
                : 0;
            boxAmount -= buyer.amount + buyer.bonus;
        }
        if (seller) {
            seller.amount = Math.round(
                Number(seller.amount) * config.cryptoNum
            );
            seller.bonus = seller.bonus
                ? Math.round(Number(seller.bonus) * config.cryptoNum)
                : 0;
            boxAmount -= seller.amount + seller.bonus;
        }
        if (boxAmount < 0) throw new ApiError(400, "Số dư của box không đủ.");

        // 4. Bắt đầu các thao tác ghi dữ liệu (tất cả đều phải có { session })
        let buyerCryptoBill = null,
            sellerCryptoBill = null;
        const commonInfo = {
            boxId: box._id,
            staffId: staff._id,
            flag: box.flag,
        };

        if (buyer) {
            const currency = await Currency.findOne({
                name: buyer.currency,
            }).session(session);
            if (!currency)
                throw new ApiError(
                    400,
                    `Không tìm thấy tiền tệ ${buyer.currency}`
                );

            const buyerData = {
                ...buyer,
                typeTransfer: "buyer",
            };
            // Khi tạo với session, nó trả về một mảng
            const createdDocs = await CryptoBill.create(
                [{ ...commonInfo, ...buyerData }],
                { session }
            );
            buyerCryptoBill = createdDocs[0];
        }

        if (seller) {
            const currency = await Currency.findOne({
                name: seller.currency,
            }).session(session);
            if (!currency)
                throw new ApiError(
                    400,
                    `Không tìm thấy tiền tệ ${seller.currency}`
                );

            const sellerData = {
                ...seller,
                typeTransfer: "seller",
            };
            const createdDocs = await CryptoBill.create(
                [{ ...commonInfo, ...sellerData }],
                { session }
            );
            sellerCryptoBill = createdDocs[0];
        }

        if (buyerCryptoBill && sellerCryptoBill) {
            buyerCryptoBill.cryptoBillId = sellerCryptoBill._id;
            sellerCryptoBill.cryptoBillId = buyerCryptoBill._id;
            await buyerCryptoBill.save({ session });
            await sellerCryptoBill.save({ session });
        }

        await CryptoTransaction.updateMany(
            { boxId, status: { $in: [6, 8] } },
            { status: 7 },
            { session }
        );

        if (updateTag) {
            box.tags = [
                ...new Set(
                    updateTag.tags.map(
                        (item) => new mongoose.Types.ObjectId(item.value)
                    )
                ),
            ];
            await box.save({ session });
            if (box.buyer) {
                const ids = [
                    ...new Set(
                        updateTag.buyerTags.map(
                            (item) => new mongoose.Types.ObjectId(item.value)
                        )
                    ),
                ];
                await Customer.findByIdAndUpdate(
                    box.buyer,
                    { tags: ids },
                    { session }
                );
            }
            if (box.seller) {
                const ids = [
                    ...new Set(
                        updateTag.sellerTags.map(
                            (item) => new mongoose.Types.ObjectId(item.value)
                        )
                    ),
                ];
                await Customer.findByIdAndUpdate(
                    box.seller,
                    { tags: ids },
                    { session }
                );
            }
        }

        // 5. Nếu tất cả thao tác thành công, commit transaction
        await session.commitTransaction();

        // 6. Thực hiện các side effects (thông báo, ghi log) SAU KHI commit thành công
        getSocket().emit("create_crypto_bill", {
            buyerCryptoBill,
            sellerCryptoBill,
            box,
        });
        updateCryptoData(box.messengerId);
        return { buyerCryptoBill, sellerCryptoBill, box };
    } catch (error) {
        console.log(error);
        // 7. Nếu có bất kỳ lỗi nào, rollback tất cả các thay đổi
        await session.abortTransaction();
        // Ném lỗi ra để `catchAsync` có thể bắt và gửi response lỗi về cho client
        throw error instanceof ApiError
            ? error
            : new ApiError(500, "Lỗi server.");
    } finally {
        // 8. Luôn luôn kết thúc session
        session.endSession();
    }
};

/**
 * Xác nhận một CryptoBill và xử lý các giao dịch liên quan.
 * @param {object} user - Người dùng đang thực hiện.
 * @param {string} cryptoBillId - ID của CryptoBill cần xác nhận.
 * @returns {Promise<CryptoBill>}
 */
const confirmCryptoBill = async (user, cryptoBillId) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const staff = await Staff.findById(user.id).session(session);

        // 1. Kiểm tra quyền và ca làm việc
        const permissions = await getPermissions(user.id);
        if (!permissions.some((p) => p.slug === "create-crypto-bill"))
            throw new ApiError(403, "Không đủ quyền.");

        if (!staff) throw new ApiError(403, "Không tìm thấy nhân viên.");

        // 2. Tìm và cập nhật trạng thái CryptoBill (bước quan trọng chống race condition)
        const cryptoBill = await CryptoBill.findOneAndUpdate(
            { _id: cryptoBillId, status: 1 },
            { status: 2 },
            { new: true, session }
        ).populate("cryptoBillId");
        if (!cryptoBill)
            throw new ApiError(
                400,
                "CryptoBill không tồn tại hoặc đã được xác nhận."
            );

        // 3. Lấy và kiểm tra Box
        const box = await CryptoBoxTransaction.findById(
            cryptoBill.boxId
        ).session(session);
        if (!box) throw new ApiError(404, "Không tìm thấy Box liên quan.");
        if (box.status === "lock") throw new ApiError(400, "Box đã bị khóa.");
        if (box.amount < cryptoBill.amount + cryptoBill.bonus)
            throw new ApiError(
                400,
                "Số dư của box không đủ để thực hiện thanh khoản."
            );

        // 4. Cập nhật số dư Box
        await CryptoBoxTransaction.updateOne(
            { _id: box._id },
            { $inc: { amount: -(cryptoBill.amount + cryptoBill.bonus) } },
            { session }
        );
        const newBoxAmount =
            box.amount - (cryptoBill.amount + cryptoBill.bonus);

        // 5. Xử lý các CryptoTransactions liên quan
        if (cryptoBill.cryptoBillId?.status === 1) {
            // Trường hợp cryptoBill cặp chưa xác nhận, chỉ cần xác nhận cryptoBill này là đủ
            // Không làm gì thêm với transactions, chỉ commit
        } else {
            const result = await CryptoTransaction.aggregate([
                { $match: { boxId: box._id, status: { $in: [6, 7, 8] } } },
                { $group: { _id: null, totalAmount: { $sum: "$amount" } } },
            ]).session(session);
            const totalAvailableAmount =
                result.length > 0 ? result[0].totalAmount : 0;
            let paidAmount = totalAvailableAmount - newBoxAmount;

            const transactionsToUpdate = await CryptoTransaction.find({
                boxId: box._id,
                status: 7,
            })
                .sort({ createdAt: 1 })
                .session(session);

            if (newBoxAmount === 0) {
                await CryptoTransaction.updateMany(
                    { boxId: box._id, status: 7 },
                    { status: 2 },
                    { session }
                ); // 2: Đã thanh toán
                await CryptoBoxTransaction.updateOne(
                    { _id: box._id },
                    { status: "complete" },
                    { session }
                );
                await customerService.scheduleCustomerStatUpdate(box._id);
            } else if (paidAmount > 0) {
                const bulkOps = [];
                for (const transaction of transactionsToUpdate) {
                    paidAmount -= transaction.amount;
                    bulkOps.push({
                        updateOne: {
                            filter: { _id: transaction._id },
                            update: { status: 8 },
                        },
                    }); // 8: Đã hoàn thành 1 phần
                    if (paidAmount <= 0) break;
                }
                if (bulkOps.length > 0)
                    await CryptoTransaction.bulkWrite(bulkOps, { session });
                await CryptoTransaction.updateMany(
                    { boxId: box._id, status: 7 },
                    { status: 6 },
                    { session }
                ); // 6: Chờ thanh toán
            }
        }

        // 6. Cập nhật STK cho khách hàng
        const customer =
            cryptoBill.typeTransfer === "buyer"
                ? await Customer.findById(box.buyer).session(session)
                : await Customer.findById(box.seller).session(session);
        if (customer) {
            const bank = await BankApi.findOne({
                bankCode: cryptoBill.bankCode,
            }).session(session);
            if (bank) {
                const stk = await Stk.findOneAndUpdate(
                    { stk: cryptoBill.stk, bankId: bank._id },
                    { $setOnInsert: { stk: cryptoBill.stk, bankId: bank._id } },
                    { upsert: true, new: true, session }
                );
                await Customer.updateOne(
                    { _id: customer._id },
                    { $addToSet: { bankAccounts: stk._id } },
                    { session }
                );
            }
        }

        await session.commitTransaction();

        // --- Side effects sau khi transaction thành công ---
        const finalBoxState = await CryptoBoxTransaction.findById(box._id);
        getSocket().emit("confirm_crypto_bill", {
            cryptoBill,
            box: finalBoxState,
        });
        updateCryptoData(finalBoxState.messengerId);
        return { cryptoBill, box: finalBoxState };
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
 * Cập nhật một CryptoBill đang chờ xử lý.
 * @param {object} user - Người dùng thực hiện.
 * @param {string} cryptoBillId - ID của CryptoBill cần cập nhật.
 * @param {object} updateBody - Dữ liệu cập nhật từ req.body.
 * @returns {Promise<{buyerCryptoBill: CryptoBill, sellerCryptoBill: CryptoBill}>}
 */
const updateCryptoBill = async (user, cryptoBillId, updateBody) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const staff = await Staff.findById(user.id).session(session);

        // 1. Kiểm tra quyền và ca làm việc
        const permissions = await getPermissions(user.id);
        if (!permissions.some((p) => p.slug === "create-crypto-bill"))
            throw new ApiError(403, "Không đủ quyền.");

        // 2. Tìm CryptoBill gốc và CryptoBill liên quan (nếu có)
        const initialCryptoBill = await CryptoBill.findById(
            cryptoBillId
        ).session(session);
        if (!initialCryptoBill)
            throw new ApiError(404, "Không tìm thấy CryptoBill.");

        let buyerCryptoBill =
            initialCryptoBill.typeTransfer === "buyer"
                ? initialCryptoBill
                : null;
        let sellerCryptoBill =
            initialCryptoBill.typeTransfer === "seller"
                ? initialCryptoBill
                : null;
        if (initialCryptoBill.cryptoBillId) {
            const counterpartCryptoBill = await CryptoBill.findById(
                initialCryptoBill.cryptoBillId
            ).session(session);
            if (initialCryptoBill.typeTransfer === "buyer")
                sellerCryptoBill = counterpartCryptoBill;
            else buyerCryptoBill = counterpartCryptoBill;
        }

        // 3. Kiểm tra điều kiện có thể cập nhật
        if (
            (buyerCryptoBill && buyerCryptoBill.status !== 1) ||
            (sellerCryptoBill && sellerCryptoBill.status !== 1)
        ) {
            throw new ApiError(
                400,
                "Thanh khoản không đủ điều kiện để chỉnh sửa (có thể đã được xử lý)."
            );
        }

        const box = await CryptoBoxTransaction.findById(
            initialCryptoBill.boxId
        ).session(session);
        if (!box) throw new ApiError(404, "Không tìm thấy Box.");

        let { buyer: buyerData, seller: sellerData } = updateBody;

        let boxAmount = box.amount;

        if (buyerData) {
            buyerData.amount = Math.round(
                Number(buyerData.amount) * config.cryptoNum
            );
            buyerData.bonus = buyerData.bonus
                ? Math.round(Number(buyerData.bonus) * config.cryptoNum)
                : 0;
            boxAmount -=
                Number(buyerData.amount) +
                Number(buyerData.bonus ? buyerData.bonus : 0);
        }

        if (sellerData) {
            sellerData.amount = Math.round(
                Number(sellerData.amount) * config.cryptoNum
            );
            sellerData.bonus = sellerData.bonus
                ? Math.round(Number(sellerData.bonus) * config.cryptoNum)
                : 0;
            boxAmount -=
                Number(sellerData.amount) +
                Number(sellerData.bonus ? sellerData.bonus : 0);
        }

        if (boxAmount < 0) throw new ApiError(400, "Số tiền trong Box khóa.");

        // 4. Xử lý logic cập nhật/tạo/xóa cho buyer và seller
        if (buyerData) {
            const currency = await Currency.findOne({
                name: buyerData.currency,
            }).session(session);
            if (!currency)
                throw new ApiError(
                    400,
                    `Không tìm thấy tiền tệ ${buyerData.currency}`
                );

            if (buyerCryptoBill) {
                await buyerCryptoBill.updateOne(
                    {
                        ...buyerData,
                        typeTransfer: "buyer",
                    },
                    { session }
                );
            } else {
                buyerCryptoBill = (
                    await CryptoBill.create(
                        [
                            {
                                ...buyerData,
                                typeTransfer: "buyer",
                                boxId: box._id,
                                staffId: staff._id,
                                flag: box.flag,
                            },
                        ],
                        { session }
                    )
                )[0];
            }
        } else if (buyerCryptoBill) {
            await buyerCryptoBill.deleteOne({ session });
            buyerCryptoBill = null;
        }

        if (sellerData) {
            const currency = await Currency.findOne({
                name: sellerData.currency,
            }).session(session);
            if (!currency)
                throw new ApiError(
                    400,
                    `Không tìm thấy tiền tệ ${sellerData.currency}`
                );

            if (sellerCryptoBill) {
                await sellerCryptoBill.updateOne(
                    {
                        ...sellerData,
                        typeTransfer: "seller",
                    },
                    { session }
                );
            } else {
                sellerCryptoBill = (
                    await CryptoBill.create(
                        [
                            {
                                ...sellerData,
                                typeTransfer: "seller",
                                boxId: box._id,
                                staffId: staff._id,
                                flag: box.flag,
                            },
                        ],
                        { session }
                    )
                )[0];
            }
        } else if (sellerCryptoBill) {
            await sellerCryptoBill.deleteOne({ session });
            sellerCryptoBill = null;
        }

        if (buyerCryptoBill && sellerCryptoBill) {
            await buyerCryptoBill.updateOne(
                {
                    cryptoBillId: sellerCryptoBill._id,
                },
                { session }
            );
            await sellerCryptoBill.updateOne(
                {
                    cryptoBillId: buyerCryptoBill._id,
                },
                { session }
            );
        } else if (buyerCryptoBill) {
            await buyerCryptoBill.updateOne(
                {
                    cryptoBillId: null,
                },
                { session }
            );
        } else if (sellerCryptoBill) {
            await sellerCryptoBill.updateOne(
                {
                    cryptoBillId: null,
                },
                { session }
            );
        }

        await session.commitTransaction();

        // --- Side effects ---
        getSocket().emit("update_crypto_bill", {
            cryptoBill: initialCryptoBill,
            box,
        });

        return { cryptoBill: initialCryptoBill, box };
    } catch (error) {
        await session.abortTransaction();
        throw error instanceof ApiError
            ? error
            : new ApiError(500, "Lỗi server khi cập nhật CryptoBill.");
    } finally {
        session.endSession();
    }
};

/**
 * Hủy một CryptoBill đang chờ xử lý.
 * @param {object} user - Người dùng thực hiện.
 * @param {string} cryptoBillId - ID của CryptoBill cần hủy.
 * @returns {Promise<CryptoBill>}
 */
const cancelCryptoBill = async (user, cryptoBillId) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const staff = await Staff.findById(user.id).session(session);
        const permissions = await getPermissions(user.id);
        if (!permissions.some((p) => p.slug === "create-crypto-bill"))
            throw new ApiError(403, "Không đủ quyền.");

        const cryptoBill = await CryptoBill.findById(cryptoBillId)
            .populate("cryptoBillId")
            .session(session);
        if (!cryptoBill || cryptoBill.status !== 1)
            throw new ApiError(400, "CryptoBill không đủ điều kiện để hủy.");

        const box = await CryptoBoxTransaction.findById(
            cryptoBill.boxId
        ).session(session);
        if (!box) throw new ApiError(404, "Không tìm thấy Box.");
        if (box.status === "lock") throw new ApiError(400, "Box đã bị khóa.");

        // Nếu cryptoBill có cặp và cryptoBill cặp cũng đang chờ, chỉ cần hủy cryptoBill này là đủ
        if (cryptoBill.cryptoBillId && cryptoBill.cryptoBillId.status === 1) {
            cryptoBill.status = 3; // Trạng thái Hủy
            await cryptoBill.save({ session });
        } else {
            // Tổng hợp số tiền từ tất cả transaction có trạng thái 2, 6, 7, 8
            const result = await CryptoTransaction.aggregate([
                { $match: { boxId: box._id, status: { $in: [6, 7, 8] } } },
                { $group: { _id: null, totalAmount: { $sum: "$amount" } } },
            ]).session(session);
            const totalAmount = result.length > 0 ? result[0].totalAmount : 0;
            let paidAmount = totalAmount - box.amount; // Số tiền đã thanh toán

            // Lấy danh sách transaction có status = 7 theo thứ tự cũ nhất trước
            const transactionsToUpdate = await CryptoTransaction.find({
                boxId: box._id,
                status: 7,
            })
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
                for (const transaction of transactionsToUpdate) {
                    paidAmount -= transaction.amount;
                    bulkOps.push({
                        updateOne: {
                            filter: { _id: transaction._id },
                            update: { status: 8 },
                        },
                    });
                    if (paidAmount <= 0) break; // Dừng khi số tiền còn lại không đủ để trừ tiếp
                }

                if (bulkOps.length > 0) {
                    await CryptoTransaction.bulkWrite(bulkOps, { session });
                }

                // Đổi trạng thái tất cả các transaction còn lại từ 7 sang 6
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

            cryptoBill.status = 3;
            await cryptoBill.save({ session });
        }

        await session.commitTransaction();

        // --- Side effects ---
        getSocket().emit("cancel_cryptoBill", { cryptoBill, box });

        return { cryptoBill, box };
    } catch (error) {
        await session.abortTransaction();
        throw error instanceof ApiError
            ? error
            : new ApiError(500, "Lỗi server khi hủy CryptoBill.");
    } finally {
        session.endSession();
    }
};

/**
 * Đảo chiều một CryptoBill (buyer <-> seller).
 * @param {object} user - Người dùng thực hiện.
 * @param {string} cryptoBillId - ID của CryptoBill cần đảo.
 * @returns {Promise<CryptoBill>}
 */
const switchCryptoBills = async (user, cryptoBillId) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const staff = await Staff.findById(user.id).session(session);
        const permissions = await getPermissions(user.id);
        if (!permissions.some((p) => p.slug === "create-crypto-bill"))
            throw new ApiError(403, "Không đủ quyền.");

        const cryptoBill = await CryptoBill.findById(cryptoBillId)
            .populate("cryptoBillId")
            .session(session);
        if (!cryptoBill || cryptoBill.status !== 1)
            throw new ApiError(
                400,
                "CryptoBill không đủ điều kiện để đảo chiều."
            );

        const box = await CryptoBoxTransaction.findById(
            cryptoBill.boxId
        ).session(session);
        if (!box) throw new ApiError(404, "Không tìm thấy Box.");

        if (cryptoBill.cryptoBillId) {
            // Trường hợp có 2 cryptoBill cặp với nhau
            if (cryptoBill.cryptoBillId.status !== 1)
                throw new ApiError(
                    400,
                    "CryptoBill không đủ điều kiện để đảo chiều."
                );
            // Hoán đổi
            const typeTranfer = cryptoBill.typeTransfer;
            cryptoBill.typeTransfer = cryptoBill.cryptoBillId.typeTransfer;
            const sideCryptoBill = await CryptoBill.findById(
                cryptoBill.cryptoBillId._id
            ).session(session);
            sideCryptoBill.typeTransfer = typeTranfer;

            await Promise.all([
                sideCryptoBill.save({ session }),
                cryptoBill.save({ session }),
            ]);
        } else {
            // Trường hợp chỉ có 1 cryptoBill
            cryptoBill.typeTransfer =
                cryptoBill.typeTransfer === "buyer" ? "seller" : "buyer";
        }

        await cryptoBill.save({ session });
        await session.commitTransaction();

        // --- Side effects ---
        getSocket().emit("switch_crypto_bill", { cryptoBill, box });

        return { cryptoBill, box };
    } catch (error) {
        await session.abortTransaction();
        throw error instanceof ApiError
            ? error
            : new ApiError(500, "Lỗi server khi đảo chiều CryptoBill.");
    } finally {
        session.endSession();
    }
};

// ===== Helpers =====
function cleanText(v) {
    if (v == null) return "";
    return String(v).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "");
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
            return "Đang xử lý";
        case 2:
            return "Thành công";
        case 3:
            return "Hủy";
        default:
            return String(code ?? "");
    }
}
function applyHeaderStyle(ws) {
    const r1 = ws.getRow(1);
    r1.font = { bold: true };
    r1.alignment = { vertical: "middle", horizontal: "center" };
    r1.eachCell((cell) => {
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
    ws.views = [{ state: "frozen", ySplit: 1 }];
    ws.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: 1, column: ws.columnCount },
    };
}

// ===== Filter =====
async function buildExportCryptoBillsFilter(queryParams = {}) {
    const {
        search, // tìm theo wallet/currency
        staffId,
        status,
        currency,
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
    if (currency)
        and.push({
            currency: { $in: Array.isArray(currency) ? currency : [currency] },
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
        and.push({ createdAt: df }); // dùng timestamps.createdAt để sort/index tốt
    }

    if (search?.trim()) {
        const term = search.trim();
        const or = [
            { wallet: { $regex: term, $options: "i" } },
            { currency: { $regex: term, $options: "i" } },
        ];
        if (mongoose.Types.ObjectId.isValid(term))
            or.push({ _id: new mongoose.Types.ObjectId(term) });
        and.push({ $or: or });
    }

    return and.length ? { $and: and } : {};
}

// ===== Main Export (stream) =====
async function exportCryptoBillsToExcelStream(res, queryParams = {}) {
    const filter = await buildExportCryptoBillsFilter(queryParams);

    const query = CryptoBill.find(filter)
        .sort({ createdAt: 1 })
        .allowDiskUse(true)
        .populate([
            { path: "staffId", select: "name_staff" },
            { path: "boxId", select: "messengerId" },
        ]);

    const cursor = query.cursor({ batchSize: 500 });

    res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
        "Content-Disposition",
        `attachment; filename="crypto-bills-${Date.now()}.xlsx"`
    );
    res.setHeader("Content-Encoding", "identity");

    const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
        useSharedStrings: true,
        useStyles: true,
    });
    const ws = workbook.addWorksheet("CryptoBills");

    ws.columns = [
        { header: "Thời gian", key: "created_at", width: 20 },
        { header: "Tiền tệ", key: "currency", width: 10 },
        { header: "Ví/Wallet", key: "wallet", width: 28 },
        { header: "Số tiền", key: "amount", width: 16 },
        { header: "Tip", key: "bonus", width: 14 },
        { header: "Loại giao dịch", key: "typeTransfer", width: 14 },
        { header: "Trạng thái", key: "statusText", width: 18 },
        { header: "MessengerId", key: "messengerId", width: 24 },
        { header: "Nhân viên", key: "staffName", width: 20 },
    ];

    applyHeaderStyle(ws);
    // tối đa 8 chữ số thập phân, không dấu phân cách hàng nghìn
    ws.getColumn("amount").numFmt = "0.00######";
    ws.getColumn("bonus").numFmt = "0.00######";
    ws.getColumn("created_at").numFmt = "yyyy-mm-dd hh:mm";

    workbook.stream.pipe(res);

    const HARD_CAP = Number(process.env.EXPORT_CRYPTO_BILL_HARD_CAP || 500000);
    let count = 0;

    for await (const cb of cursor) {
        const box = cb.boxId || {};
        const staff = cb.staffId || {};

        ws.addRow({
            created_at: asDate(cb.createdAt),
            currency: cleanText(cb.currency),
            wallet: cleanText(cb.wallet),
            amount: asNumber(cb.amount / config.cryptoNum),
            bonus: asNumber(cb.bonus / config.cryptoNum),
            typeTransfer: cleanText(cb.typeTransfer),
            statusText: getStatusLabel(cb.status),
            messengerId: cleanText(box.messengerId),
            staffName: cleanText(staff.name_staff),
        }).commit();

        if (++count >= HARD_CAP) break;
    }

    await ws.commit();
    await workbook.commit();
}

module.exports = {
    queryCryptoBills,
    getCryptoBillById,
    createCryptoBill,
    confirmCryptoBill,
    updateCryptoBill,
    cancelCryptoBill,
    switchCryptoBills,
    findLatestCryptoBillByBox,
    exportCryptoBillsToExcelStream,
};
