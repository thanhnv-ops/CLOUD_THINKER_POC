const mongoose = require("mongoose");
const {
    Bill,
    BankApi,
    BoxTransaction,
    Customer,
    Staff,
    Transaction,
    Stk,
    Shift,
} = require("../index.model");
const { getSocket } = require("../../socket/socketHandler");
const ApiError = require("../../utils/ApiError");
const { getPermissions } = require("../../utils/permission");
const customerService = require("../customer/customer.service");
const shiftService = require("../shift/shift.service");
const { updateData } = require("../antiScam/antiScam.service");
const ExcelJS = require("exceljs");

// --- Các hàm service đã viết ở phần trước ---
// queryBills, getBillById, createBill, confirmBill
// ... (giữ nguyên các hàm đã có)

/**
 * Tìm hóa đơn gần nhất của một box.
 * @param {string} boxId
 * @returns {Promise<Bill>}
 */
const findLatestBillByBox = async (boxId) => {
    return Bill.findOne({ boxId }).sort({ createdAt: -1 }).lean();
};

/**
 * Xây dựng object filter từ query params để truy vấn bills.
 * @private
 */
const _buildBillsQueryFilter = async (queryParams) => {
    const filter = {};
    const {
        search,
        staffId,
        status,
        bankCode,
        minAmount,
        maxAmount,
        startDate,
        endDate,
        content,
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
    if (bankCode)
        filter.bankCode = {
            $in: Array.isArray(bankCode) ? bankCode : [bankCode],
        };
    if (content) filter.content = { $regex: content, $options: "i" };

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
        const boxMatches = await BoxTransaction.find({
            $or: boxMatchConditions,
        })
            .select("_id")
            .lean();
        const boxIds = boxMatches.map((box) => box._id);
        filter.$or = [
            { content: { $regex: search, $options: "i" } },
            { boxId: { $in: boxIds } },
            { stk: { $regex: search, $options: "i" } },
        ];
    }

    if (hasNotes === "true") {
        const boxWithNotes = await BoxTransaction.find({
            notes: { $ne: [] },
        }).select("_id");
        const boxIdsWithNotes = boxWithNotes.map((box) => box._id);
        filter.boxId = { $in: boxIdsWithNotes };
    }

    if (isLocked === "true") {
        const lockedBoxes = await BoxTransaction.find({
            status: "lock",
        }).select("_id");
        const lockedBoxIds = lockedBoxes.map((box) => box._id);
        filter.boxId = { $in: lockedBoxIds };
    }

    if (isMissing === "true") {
        const startDate = new Date("2023-11-01T00:00:00.000Z");

        const isMissingBoxes = await BoxTransaction.find({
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
 * Lấy danh sách Bills với phân trang và bộ lọc.
 * @param {object} queryParams - Các tham số truy vấn từ req.query.
 * @returns {Promise<mongoose.PaginateResult>}
 */
const queryBills = async (queryParams) => {
    const filter = await _buildBillsQueryFilter(queryParams);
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
    return Bill.paginate(filter, options);
};

/**
 * Lấy chi tiết một Bill bằng ID.
 * @param {string} id - ID của Bill.
 * @returns {Promise<Bill>}
 */
const getBillById = async (id) => {
    const bill = await Bill.findById(id).populate([
        {
            path: "billId",
            select: "bankCode stk content amount bonus typeTransfer boxId linkQr status staffId billId",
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
    if (!bill) {
        throw new ApiError(404, "Không tìm thấy Bill");
    }
    return bill;
};

/**
 * Tạo một Bill mới (thanh khoản).
 * @param {object} user - Người dùng đang thực hiện hành động (từ req.user).
 * @param {object} billBody - Dữ liệu của Bill từ req.body.
 * @returns {Promise<{buyerBill: Bill, sellerBill: Bill}>}
 */
const createBill = async (user, billBody) => {
    // 1. Khởi tạo session cho transaction
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const { boxId, buyer, seller, updateTag } = billBody;
        const staff = await Staff.findById(user.id).session(session);

        // 2. Kiểm tra quyền và các điều kiện nghiệp vụ
        const permissions = await getPermissions(user.id);
        if (!permissions.some((p) => p.slug === "create-bill"))
            throw new ApiError(403, "Không đủ quyền tạo thanh khoản.");

        const shift = await Shift.findOne({ status: "active" })
            .sort({ _id: -1 })
            .session(session);
        if (!shift)
            throw new ApiError(400, "Hiện không có ca làm việc nào hoạt động.");
        if (String(shift.staffId) !== String(staff._id) && !staff.is_admin)
            throw new ApiError(
                403,
                "Bạn không có quyền thực hiện trong ca làm việc này."
            );

        const box = await BoxTransaction.findById(boxId).session(session);
        if (!box) throw new ApiError(404, "Không tìm thấy Box.");
        if (box.status === "lock")
            throw new ApiError(
                400,
                "Box đã bị khóa và không thể tạo thanh khoản."
            );
        if (await Bill.findOne({ boxId: box._id, status: 1 }).session(session))
            throw new ApiError(
                400,
                "Box này đang có một thanh khoản chờ xử lý."
            );

        // 3. Kiểm tra số dư (logic này nên được kiểm tra bên trong transaction để đảm bảo dữ liệu nhất quán)
        let boxAmount = box.amount;
        let shiftAmount = shift.amount;
        if (buyer) {
            boxAmount -= Number(buyer.amount) + Number(buyer.bonus || 0);
            shiftAmount -= Number(buyer.amount);
        }
        if (seller) {
            boxAmount -= Number(seller.amount) + Number(seller.bonus || 0);
            shiftAmount -= Number(seller.amount);
        }
        if (boxAmount < 0) throw new ApiError(400, "Số dư của box không đủ.");
        if (shiftAmount < 0)
            throw new ApiError(400, "Số dư của ca làm việc không đủ.");

        // 4. Bắt đầu các thao tác ghi dữ liệu (tất cả đều phải có { session })
        let buyerBill = null,
            sellerBill = null;
        const commonInfo = {
            boxId: box._id,
            staffId: staff._id,
            shiftId: shift._id,
            flag: box.flag,
        };

        if (buyer) {
            const bank = await BankApi.findOne({
                bankCode: buyer.bankCode,
            }).session(session);
            if (!bank)
                throw new ApiError(
                    400,
                    `Không tìm thấy ngân hàng với mã ${buyer.bankCode}`
                );

            const buyerData = {
                ...buyer,
                typeTransfer: "buyer",
                linkQr: `https://img.vietqr.io/image/${bank.binBank}-${
                    buyer.stk
                }-nCr4dtn.png?amount=${Number(
                    buyer.amount
                )}&addInfo=${encodeURIComponent(buyer.content)}&accountName=`,
            };
            // Khi tạo với session, nó trả về một mảng
            const createdDocs = await Bill.create(
                [{ ...commonInfo, ...buyerData }],
                { session }
            );
            buyerBill = createdDocs[0];
        }

        if (seller) {
            const bank = await BankApi.findOne({
                bankCode: seller.bankCode,
            }).session(session);
            if (!bank)
                throw new ApiError(
                    400,
                    `Không tìm thấy ngân hàng với mã ${seller.bankCode}`
                );

            const sellerData = {
                ...seller,
                typeTransfer: "seller",
                linkQr: `https://img.vietqr.io/image/${bank.binBank}-${
                    seller.stk
                }-nCr4dtn.png?amount=${Number(
                    seller.amount
                )}&addInfo=${encodeURIComponent(seller.content)}&accountName=`,
            };
            const createdDocs = await Bill.create(
                [{ ...commonInfo, ...sellerData }],
                { session }
            );
            sellerBill = createdDocs[0];
        }

        if (buyerBill && sellerBill) {
            buyerBill.billId = sellerBill._id;
            sellerBill.billId = buyerBill._id;
            await buyerBill.save({ session });
            await sellerBill.save({ session });
        }

        await Transaction.updateMany(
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
        getSocket().emit("create_bill", { buyerBill, sellerBill, box });
        updateData(box.messengerId);
        return { buyerBill, sellerBill, box };
    } catch (error) {
        console.log(error);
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
 * Xác nhận một Bill và xử lý các giao dịch liên quan.
 * @param {object} user - Người dùng đang thực hiện.
 * @param {string} billId - ID của Bill cần xác nhận.
 * @returns {Promise<Bill>}
 */
const confirmBill = async (user, billId) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const staff = await Staff.findById(user.id).session(session);
        const shift = await Shift.findOne({ status: "active" })
            .sort({ _id: -1 })
            .session(session);

        // 1. Kiểm tra quyền và ca làm việc
        const permissions = await getPermissions(user.id);
        if (!permissions.some((p) => p.slug === "create-bill"))
            throw new ApiError(403, "Không đủ quyền.");
        if (!shift)
            throw new ApiError(400, "Hiện không có ca làm việc nào hoạt động.");
        if (!staff) throw new ApiError(403, "Không tìm thấy nhân viên.");
        if (!staff.is_admin && String(shift.staffId) !== String(staff._id))
            throw new ApiError(
                403,
                "Bạn không có quyền thực hiện trong ca làm việc này."
            );

        // 2. Tìm và cập nhật trạng thái Bill (bước quan trọng chống race condition)
        const bill = await Bill.findOneAndUpdate(
            { _id: billId, status: 1 },
            { status: 2 },
            { new: true, session }
        ).populate("billId");
        if (!bill)
            throw new ApiError(
                400,
                "Bill không tồn tại hoặc đã được xác nhận."
            );
        if (bill.shiftId && String(shift._id) !== String(bill.shiftId))
            throw new ApiError(400, "Ca làm việc không hợp lệ.");

        // 3. Lấy và kiểm tra Box
        const box = await BoxTransaction.findById(bill.boxId).session(session);
        if (!box) throw new ApiError(404, "Không tìm thấy Box liên quan.");
        if (box.status === "lock") throw new ApiError(400, "Box đã bị khóa.");
        if (box.amount < bill.amount + bill.bonus)
            throw new ApiError(
                400,
                "Số dư của box không đủ để thực hiện thanh khoản."
            );

        // 4. Cập nhật số dư Box
        await BoxTransaction.updateOne(
            { _id: box._id },
            { $inc: { amount: -(bill.amount + bill.bonus) } },
            { session }
        );
        const newBoxAmount = box.amount - (bill.amount + bill.bonus);

        // 5. Xử lý các Transactions liên quan
        if (bill.billId?.status === 1) {
            // Trường hợp bill cặp chưa xác nhận, chỉ cần xác nhận bill này là đủ
            // Không làm gì thêm với transactions, chỉ commit
        } else {
            const result = await Transaction.aggregate([
                { $match: { boxId: box._id, status: { $in: [6, 7, 8] } } },
                { $group: { _id: null, totalAmount: { $sum: "$amount" } } },
            ]).session(session);
            const totalAvailableAmount =
                result.length > 0 ? result[0].totalAmount : 0;
            let paidAmount = totalAvailableAmount - newBoxAmount;

            const transactionsToUpdate = await Transaction.find({
                boxId: box._id,
                status: 7,
            })
                .sort({ createdAt: 1 })
                .session(session);

            if (newBoxAmount === 0) {
                await Transaction.updateMany(
                    { boxId: box._id, status: 7 },
                    { status: 2 },
                    { session }
                ); // 2: Đã thanh toán
                await BoxTransaction.updateOne(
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
                    await Transaction.bulkWrite(bulkOps, { session });
                await Transaction.updateMany(
                    { boxId: box._id, status: 7 },
                    { status: 6 },
                    { session }
                ); // 6: Chờ thanh toán
            }
        }

        // 6. Cập nhật STK cho khách hàng
        const customer =
            bill.typeTransfer === "buyer"
                ? await Customer.findById(box.buyer).session(session)
                : await Customer.findById(box.seller).session(session);
        if (customer) {
            const bank = await BankApi.findOne({
                bankCode: bill.bankCode,
            }).session(session);
            if (bank) {
                const stk = await Stk.findOneAndUpdate(
                    { stk: bill.stk, bankId: bank._id },
                    { $setOnInsert: { stk: bill.stk, bankId: bank._id } },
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
        const finalBoxState = await BoxTransaction.findById(box._id);
        getSocket().emit("confirm_bill", { bill, box: finalBoxState });

        await shiftService.calculateTotal(String(shift._id));
        updateData(finalBoxState.messengerId);
        return { bill, box: finalBoxState };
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
 * Cập nhật một Bill đang chờ xử lý.
 * @param {object} user - Người dùng thực hiện.
 * @param {string} billId - ID của Bill cần cập nhật.
 * @param {object} updateBody - Dữ liệu cập nhật từ req.body.
 * @returns {Promise<{buyerBill: Bill, sellerBill: Bill}>}
 */
const updateBill = async (user, billId, updateBody) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const staff = await Staff.findById(user.id).session(session);
        const shift = await Shift.findOne({ status: "active" }).session(
            session
        );

        // 1. Kiểm tra quyền và ca làm việc
        const permissions = await getPermissions(user.id);
        if (!permissions.some((p) => p.slug === "create-bill"))
            throw new ApiError(403, "Không đủ quyền.");
        if (!shift)
            throw new ApiError(400, "Hiện không có ca làm việc nào hoạt động.");
        if (String(shift.staffId) !== String(staff._id) && !staff.is_admin)
            throw new ApiError(403, "Bạn không ở trong ca làm việc này.");

        // 2. Tìm Bill gốc và Bill liên quan (nếu có)
        const initialBill = await Bill.findById(billId).session(session);
        if (!initialBill) throw new ApiError(404, "Không tìm thấy Bill.");

        let buyerBill =
            initialBill.typeTransfer === "buyer" ? initialBill : null;
        let sellerBill =
            initialBill.typeTransfer === "seller" ? initialBill : null;
        if (initialBill.billId) {
            const counterpartBill = await Bill.findById(
                initialBill.billId
            ).session(session);
            if (initialBill.typeTransfer === "buyer")
                sellerBill = counterpartBill;
            else buyerBill = counterpartBill;
        }

        // 3. Kiểm tra điều kiện có thể cập nhật
        if (
            (buyerBill && buyerBill.status !== 1) ||
            (sellerBill && sellerBill.status !== 1)
        ) {
            throw new ApiError(
                400,
                "Thanh khoản không đủ điều kiện để chỉnh sửa (có thể đã được xử lý)."
            );
        }

        const box = await BoxTransaction.findById(initialBill.boxId).session(
            session
        );
        if (!box) throw new ApiError(404, "Không tìm thấy Box.");

        const { buyer: buyerData, seller: sellerData } = updateBody;

        let boxAmount = box.amount;
        let shiftAmount = shift.amount;

        if (buyerData) {
            boxAmount -=
                Number(buyerData.amount) +
                Number(buyerData.bonus ? buyerData.bonus : 0);
            shiftAmount -= Number(buyerData.amount);
        }

        if (sellerData) {
            boxAmount -=
                Number(sellerData.amount) +
                Number(sellerData.bonus ? sellerData.bonus : 0);
            shiftAmount -= Number(sellerData.amount);
        }

        if (boxAmount < 0) throw new ApiError(400, "Số dư trong Box không đủ.");

        if (shiftAmount < 0)
            throw new ApiError(400, "Số dư trong ca làm việc không đủ.");

        // 4. Xử lý logic cập nhật/tạo/xóa cho buyer và seller
        if (buyerData) {
            const bank = await BankApi.findOne({
                bankCode: buyerData.bankCode,
            }).session(session);
            if (!bank)
                throw new ApiError(
                    400,
                    `Không tìm thấy ngân hàng với mã ${buyerData.bankCode}`
                );
            const linkQr = `https://img.vietqr.io/image/${bank.binBank}-${
                buyerData.stk
            }-nCr4dtn.png?amount=${Number(buyerData.amount)}&addInfo=${
                buyerData.content
            }&accountName=`;

            if (buyerBill) {
                await buyerBill.updateOne(
                    {
                        ...buyerData,
                        linkQr,
                        typeTransfer: "buyer",
                    },
                    { session }
                );
            } else {
                buyerBill = (
                    await Bill.create(
                        [
                            {
                                ...buyerData,
                                typeTransfer: "buyer",
                                linkQr,
                                boxId: box._id,
                                staffId: staff._id,
                                shiftId: shift._id,
                                flag: box.flag,
                            },
                        ],
                        { session }
                    )
                )[0];
            }
        } else if (buyerBill) {
            await buyerBill.deleteOne({ session });
            buyerBill = null;
        }

        if (sellerData) {
            const bank = await BankApi.findOne({
                bankCode: sellerData.bankCode,
            }).session(session);
            if (!bank)
                throw new ApiError(
                    400,
                    `Không tìm thấy ngân hàng với mã ${sellerData.bankCode}`
                );
            const linkQr = `https://img.vietqr.io/image/${bank.binBank}-${
                sellerData.stk
            }-nCr4dtn.png?amount=${Number(sellerData.amount)}&addInfo=${
                sellerData.content
            }&accountName=`;
            if (sellerBill) {
                await sellerBill.updateOne(
                    {
                        ...sellerData,
                        linkQr,
                        typeTransfer: "seller",
                    },
                    { session }
                );
            } else {
                sellerBill = (
                    await Bill.create(
                        [
                            {
                                ...sellerData,
                                typeTransfer: "seller",
                                linkQr,
                                boxId: box._id,
                                staffId: staff._id,
                                shiftId: shift._id,
                                flag: box.flag,
                            },
                        ],
                        { session }
                    )
                )[0];
            }
        } else if (sellerBill) {
            await sellerBill.deleteOne({ session });
            sellerBill = null;
        }

        if (buyerBill && sellerBill) {
            await buyerBill.updateOne(
                {
                    billId: sellerBill._id,
                },
                { session }
            );
            await sellerBill.updateOne(
                {
                    billId: buyerBill._id,
                },
                { session }
            );
        } else if (buyerBill) {
            await buyerBill.updateOne(
                {
                    billId: null,
                },
                { session }
            );
        } else if (sellerBill) {
            await sellerBill.updateOne(
                {
                    billId: null,
                },
                { session }
            );
        }

        await session.commitTransaction();

        // --- Side effects ---
        getSocket().emit("update_bill", { bill: initialBill, box });

        return { bill: initialBill, box };
    } catch (error) {
        console.log(error);
        await session.abortTransaction();
        throw error instanceof ApiError
            ? error
            : new ApiError(500, "Lỗi server khi cập nhật Bill.");
    } finally {
        session.endSession();
    }
};

/**
 * Hủy một Bill đang chờ xử lý.
 * @param {object} user - Người dùng thực hiện.
 * @param {string} billId - ID của Bill cần hủy.
 * @returns {Promise<Bill>}
 */
const cancelBill = async (user, billId) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const staff = await Staff.findById(user.id).session(session);
        const permissions = await getPermissions(user.id);
        if (!permissions.some((p) => p.slug === "create-bill"))
            throw new ApiError(403, "Không đủ quyền.");

        const bill = await Bill.findById(billId)
            .populate("billId")
            .session(session);
        if (!bill || bill.status !== 1)
            throw new ApiError(400, "Bill không đủ điều kiện để hủy.");

        const box = await BoxTransaction.findById(bill.boxId).session(session);
        if (!box) throw new ApiError(404, "Không tìm thấy Box.");
        if (box.status === "lock") throw new ApiError(400, "Box đã bị khóa.");

        // Nếu bill có cặp và bill cặp cũng đang chờ, chỉ cần hủy bill này là đủ
        if (bill.billId && bill.billId.status === 1) {
            bill.status = 3; // Trạng thái Hủy
            await bill.save({ session });
        } else {
            // Tổng hợp số tiền từ tất cả transaction có trạng thái 2, 6, 7, 8
            const result = await Transaction.aggregate([
                { $match: { boxId: box._id, status: { $in: [6, 7, 8] } } },
                { $group: { _id: null, totalAmount: { $sum: "$amount" } } },
            ]).session(session);
            const totalAmount = result.length > 0 ? result[0].totalAmount : 0;
            let paidAmount = totalAmount - box.amount; // Số tiền đã thanh toán

            // Lấy danh sách transaction có status = 7 theo thứ tự cũ nhất trước
            const transactionsToUpdate = await Transaction.find({
                boxId: box._id,
                status: 7,
            })
                .sort({ createdAt: 1 })
                .session(session);

            if (box.amount === 0) {
                // Nếu số dư trong box là 0, tất cả giao dịch trạng thái 7 chuyển thành 2
                await Transaction.updateMany(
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
                    await Transaction.bulkWrite(bulkOps, { session });
                }

                // Đổi trạng thái tất cả các transaction còn lại từ 7 sang 6
                await Transaction.updateMany(
                    { boxId: box._id, status: 7 },
                    { status: 6 },
                    { session }
                );
            } else if (paidAmount === 0) {
                await Transaction.updateMany(
                    { boxId: box._id, status: 7 },
                    { status: 6 },
                    { session }
                );
            }

            bill.status = 3;
            await bill.save({ session });
        }

        await session.commitTransaction();

        // --- Side effects ---
        getSocket().emit("cancel_bill", { bill, box });

        return { bill, box };
    } catch (error) {
        await session.abortTransaction();
        throw error instanceof ApiError
            ? error
            : new ApiError(500, "Lỗi server khi hủy Bill.");
    } finally {
        session.endSession();
    }
};

/**
 * Đảo chiều một Bill (buyer <-> seller).
 * @param {object} user - Người dùng thực hiện.
 * @param {string} billId - ID của Bill cần đảo.
 * @returns {Promise<Bill>}
 */
const switchBills = async (user, billId) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const staff = await Staff.findById(user.id).session(session);
        const permissions = await getPermissions(user.id);
        if (!permissions.some((p) => p.slug === "create-bill"))
            throw new ApiError(403, "Không đủ quyền.");

        const bill = await Bill.findById(billId)
            .populate("billId")
            .session(session);
        if (!bill || bill.status !== 1)
            throw new ApiError(400, "Bill không đủ điều kiện để đảo chiều.");

        const box = await BoxTransaction.findById(bill.boxId).session(session);
        if (!box) throw new ApiError(404, "Không tìm thấy Box.");

        if (bill.billId) {
            // Trường hợp có 2 bill cặp với nhau
            if (bill.billId.status !== 1)
                throw new ApiError(
                    400,
                    "Bill không đủ điều kiện để đảo chiều."
                );
            // Hoán đổi
            const typeTranfer = bill.typeTransfer;
            const content = bill.content;
            bill.typeTransfer = bill.billId.typeTransfer;
            bill.content = bill.billId.content;
            const sideBill = await Bill.findById(bill.billId._id).session(
                session
            );
            sideBill.typeTransfer = typeTranfer;
            sideBill.content = content;

            let bank = await BankApi.findOne({
                bankCode: bill.bankCode,
            }).session(session);
            bill.linkQr = `https://img.vietqr.io/image/${bank.binBank}-${bill.stk}-nCr4dtn.png?amount=${bill.amount}&addInfo=${bill.content}&accountName=`;

            bank = await BankApi.findOne({ bankCode: sideBill.bankCode });
            sideBill.linkQr = `https://img.vietqr.io/image/${bank.binBank}-${sideBill.stk}-nCr4dtn.png?amount=${sideBill.amount}&addInfo=${sideBill.content}&accountName=`;

            await Promise.all([
                sideBill.save({ session }),
                bill.save({ session }),
            ]);
        } else {
            // Trường hợp chỉ có 1 bill
            bill.typeTransfer =
                bill.typeTransfer === "buyer" ? "seller" : "buyer";
            bill.content =
                bill.typeTransfer === "buyer"
                    ? `Refund GDTG ${box.messengerId}`
                    : `Thanh Khoan GDTG ${box.messengerId}`;
            const bank = await BankApi.findOne({
                bankCode: bill.bankCode,
            }).session(session);
            bill.linkQr = `https://img.vietqr.io/image/${bank.binBank}-${bill.stk}-nCr4dtn.png?amount=${bill.amount}&addInfo=${bill.content}&accountName=`;
        }

        await bill.save({ session });
        await session.commitTransaction();

        // --- Side effects ---
        getSocket().emit("switch_bill", { bill, box });

        return { bill, box };
    } catch (error) {
        await session.abortTransaction();
        throw error instanceof ApiError
            ? error
            : new ApiError(500, "Lỗi server khi đảo chiều Bill.");
    } finally {
        session.endSession();
    }
};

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
            return String(code || "");
    }
}
function applyHeaderStyle(ws) {
    const firstRow = ws.getRow(1);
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
    ws.views = [{ state: "frozen", ySplit: 1 }];
    ws.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: 1, column: ws.columnCount },
    };
}

// ========== filter ==========
async function buildExportBillsFilter(queryParams) {
    const {
        search,
        staffId,
        status,
        bankCode,
        minAmount,
        maxAmount,
        startDate,
        endDate,
    } = queryParams;

    const filters = [];

    if (staffId)
        filters.push({
            staffId: { $in: Array.isArray(staffId) ? staffId : [staffId] },
        });

    if (status)
        filters.push({
            status: {
                $in: Array.isArray(status)
                    ? status.map(Number)
                    : [Number(status)],
            },
        });

    if (bankCode)
        filters.push({ bankCode: { $regex: bankCode, $options: "i" } });

    if (minAmount || maxAmount) {
        const f = {};
        if (minAmount) f.$gte = Number(minAmount);
        if (maxAmount) f.$lte = Number(maxAmount);
        filters.push({ amount: f });
    }

    if (startDate || endDate) {
        const df = {};
        if (startDate) df.$gte = new Date(startDate);
        if (endDate) df.$lte = new Date(endDate);
        filters.push({ createdAt: df });
    }

    if (search?.trim()) {
        const term = search.trim();
        const or = [
            { content: { $regex: term, $options: "i" } },
            { bankCode: { $regex: term, $options: "i" } },
            { stk: { $regex: term, $options: "i" } },
        ];
        if (mongoose.Types.ObjectId.isValid(term))
            or.push({ _id: new mongoose.Types.ObjectId(term) });
        filters.push({ $or: or });
    }

    return filters.length ? { $and: filters } : {};
}

// ========== main export service ==========
async function exportBillsToExcelStream(res, queryParams = {}) {
    const filter = await buildExportBillsFilter(queryParams);

    const query = Bill.find(filter)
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
        `attachment; filename="bills-${Date.now()}.xlsx"`
    );
    res.setHeader("Content-Encoding", "identity");

    const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
        useSharedStrings: true,
        useStyles: true,
    });
    const ws = workbook.addWorksheet("Bills");

    ws.columns = [
        { header: "Thời gian", key: "created_at", width: 20 },
        { header: "Ngân hàng", key: "bankCode", width: 14 },
        { header: "Số tài khoản", key: "stk", width: 20 },
        { header: "Nội dung", key: "content", width: 40 },
        { header: "Số tiền", key: "amount", width: 14 },
        { header: "Tip", key: "bonus", width: 12 },
        { header: "Loại giao dịch", key: "typeTransfer", width: 14 },
        { header: "Trạng thái", key: "statusText", width: 18 },
        { header: "MessengerId", key: "messengerId", width: 22 },
        { header: "Nhân viên", key: "staffName", width: 20 },
    ];

    applyHeaderStyle(ws);
    ws.getColumn("amount").numFmt = "#,##0";
    ws.getColumn("bonus").numFmt = "#,##0";
    ws.getColumn("created_at").numFmt = "yyyy-mm-dd hh:mm";

    workbook.stream.pipe(res);

    const HARD_CAP = Number(process.env.EXPORT_BILL_HARD_CAP || 500000);
    let count = 0;

    for await (const bill of cursor) {
        const box = bill.boxId || {};
        const staff = bill.staffId || {};

        ws.addRow({
            created_at: asDate(bill.createdAt),
            bankCode: cleanText(bill.bankCode),
            stk: cleanText(bill.stk),
            content: cleanText(bill.content),
            amount: asNumber(bill.amount),
            bonus: asNumber(bill.bonus),
            typeTransfer: cleanText(bill.typeTransfer),
            statusText: getStatusLabel(bill.status),
            messengerId: cleanText(box.messengerId),
            staffName: cleanText(staff.name_staff),
        }).commit();

        if (++count >= HARD_CAP) break;
    }

    await ws.commit();
    await workbook.commit();
}

module.exports = {
    queryBills,
    getBillById,
    createBill,
    confirmBill,
    updateBill,
    cancelBill,
    switchBills,
    findLatestBillByBox,
    exportBillsToExcelStream,
};
