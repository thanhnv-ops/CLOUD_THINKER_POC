const {
    Shift,
    Handover,
    Bill,
    Staff,
    Stk,
    Setting,
    Workday,
} = require("../index.model");
const mongoose = require("mongoose");
const ApiError = require("../../utils/ApiError");
const { getPermissions } = require("../../utils/permission");
const { getSocket } = require("../../socket/socketHandler");
const { sendDiscordEmbed } = require("../../services/discord.service");

function convertToUTC7(isoString) {
    const date = new Date(isoString);
    const utc7OffsetMs = 7 * 60 * 60 * 1000;
    const utc7Date = new Date(date.getTime() + utc7OffsetMs);

    const hours = utc7Date.getUTCHours();
    const minutes = utc7Date.getUTCMinutes();
    const seconds = utc7Date.getUTCSeconds();

    return `${hours}:${minutes}:${seconds}`;
}

/**
 * Tính toán lại tổng số tiền (amount) và cập nhật trạng thái cho một ca làm việc.
 * Hàm này được gọi sau mỗi hành động có thể ảnh hưởng đến số dư của ca (ví dụ: xác nhận bill, hoàn tất bàn giao).
 * @param {string | mongoose.Types.ObjectId} shiftId - ID của ca làm việc cần tính toán.
 */
async function calculateTotal(id) {
    try {
        const shift = await Shift.findById(id);
        const totalTo = await Handover.aggregate([
            { $match: { toShift: shift._id, status: "complete" } },
            { $group: { _id: null, totalAmount: { $sum: "$amount" } } },
        ]);

        const totalFrom = await Handover.aggregate([
            { $match: { fromShift: shift._id, status: "complete" } },
            { $group: { _id: null, totalAmount: { $sum: "$amount" } } },
        ]);

        const totalAdditional = shift.additional.reduce((total, item) => {
            if (item.costType === "positive") {
                return total - item.amount;
            } else if (item.costType === "negative") {
                return total + item.amount;
            } else {
                return total;
            }
        }, 0);

        let crmAmount = 0;
        if (shift.status !== "active") {
            crmAmount = await Bill.aggregate([
                {
                    $match: {
                        status: 2,
                        createdAt: { $gte: shift.start, $lte: shift.end },
                    },
                },
                {
                    $group: {
                        _id: null,
                        total: { $sum: "$amount" },
                    },
                },
            ]);
        } else {
            crmAmount = await Bill.aggregate([
                {
                    $match: {
                        status: 2,
                        createdAt: { $gte: shift.start, $lte: new Date() },
                    },
                },
                {
                    $group: {
                        _id: null,
                        total: { $sum: "$amount" },
                    },
                },
            ]);
        }

        shift.amount =
            (totalTo[0] ? totalTo[0].totalAmount : 0) -
            (totalFrom[0] ? totalFrom[0].totalAmount : 0) +
            totalAdditional -
            (crmAmount[0] ? crmAmount[0].total : 0);

        if (shift.status === "complete" && shift.amount !== 0) {
            shift.status = "partial";
        }

        await shift.save();
    } catch (error) {
        console.log(error);
    }
}

/**
 * Lấy thông tin chi tiết của một ca làm việc.
 * @param {string} shiftId - ID của ca làm việc.
 * @returns {Promise<object>}
 */
const getShiftDetailById = async (shiftId) => {
    const shift = await Shift.findById(shiftId)
        .populate([
            { path: "staffId", select: "name_staff email avatar" },
            { path: "workdayId", select: "date status" },
        ])
        .lean();

    if (!shift) {
        throw new ApiError(404, "Không tìm thấy ca làm việc.");
    }

    // Chạy song song để tối ưu
    const [fromHandovers, toHandovers, billsResult] = await Promise.all([
        Handover.find({ toShift: shift._id })
            .sort({ createdAt: -1 })
            .populate([
                {
                    path: "to",
                    select: "name_staff email avatar",
                },
                {
                    path: "from",
                    select: "name_staff email avatar",
                },
                {
                    path: "stkId",
                    select: "bankId stk",
                    populate: [
                        {
                            path: "bankId",
                            select: "bankName bankCode bankAccount bankAccountName binBank name",
                        },
                    ],
                },
            ])
            .lean(),
        Handover.find({ fromShift: shift._id })
            .sort({ createdAt: -1 })
            .populate([
                {
                    path: "to",
                    select: "name_staff email avatar",
                },
                {
                    path: "from",
                    select: "name_staff email avatar",
                },
                {
                    path: "stkId",
                    select: "bankId stk",
                    populate: [
                        {
                            path: "bankId",
                            select: "bankName bankCode bankAccount bankAccountName binBank name",
                        },
                    ],
                },
            ])
            .lean(),
        Bill.aggregate([
            { $match: { shiftId: shift._id, status: 2 } },
            { $group: { _id: null, total: { $sum: "$amount" } } },
        ]),
    ]);

    shift.fromHandovers = fromHandovers;
    shift.toHandovers = toHandovers;
    shift.crmAmount = billsResult[0]?.total || 0;

    return shift;
};

/**
 * Bắt đầu một ca làm việc mới (chuyển ca).
 * @param {object} user - Người dùng thực hiện.
 * @param {string} currentShiftId - ID của ca đang hoạt động.
 * @param {object} body - Dữ liệu từ req.body.
 * @returns {Promise<{newShift: Shift, handover: Handover | null}>}
 */
const startNewShift = async (user, currentShiftId, body) => {
    // Các kiểm tra đọc có thể thực hiện trước transaction để fail-fast
    if (await Bill.findOne({ status: 1 })) {
        throw new ApiError(
            400,
            "Không thể chuyển ca khi còn thanh khoản đang chờ xử lý."
        );
    }
    if (await Handover.findOne({ status: "processing" })) {
        throw new ApiError(
            400,
            "Không thể chuyển ca khi còn bàn giao đang chờ xử lý."
        );
    }

    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { staffId: newStaffId, amount, stkId } = body;
        const staff = await Staff.findById(user.id).session(session);
        const endShift = await Shift.findById(currentShiftId).session(session);

        if (!endShift || endShift.status !== "active") {
            throw new ApiError(
                404,
                "Ca làm việc hiện tại không hợp lệ hoặc đã kết thúc."
            );
        }
        if (String(endShift.staffId) !== String(staff._id)) {
            throw new ApiError(
                403,
                "Bạn không có quyền để kết thúc ca làm việc này."
            );
        }

        const workingStaff = await Staff.findById(newStaffId).session(session);
        if (!workingStaff)
            throw new ApiError(
                404,
                "Không tìm thấy nhân viên được chọn để bắt đầu ca mới."
            );

        const permissions = await getPermissions(String(workingStaff._id));
        if (!permissions.some((p) => p.slug === "create-bill"))
            throw new ApiError(
                400,
                "Nhân viên được chọn không có quyền tạo thanh khoản."
            );
        if (Number(amount) > endShift.amount)
            throw new ApiError(400, "Số tiền bàn giao vượt quá số dư của ca.");

        // Bắt đầu các thao tác ghi dữ liệu
        const [newShift] = await Shift.create(
            [{ staffId: workingStaff._id, workdayId: endShift.workdayId }],
            { session }
        );

        endShift.end = new Date();
        endShift.status = endShift.amount > 0 ? "partial" : "complete";
        await endShift.save({ session });

        let handoverInfo = null;
        if (Number(amount) > 0 && stkId) {
            const stk = await Stk.findById(stkId).session(session);
            if (!stk)
                throw new ApiError(
                    404,
                    "Không tìm thấy tài khoản ngân hàng (STK)."
                );

            const content = `${staff.name_staff} ban giao ${workingStaff.name_staff}`;
            [handoverInfo] = await Handover.create(
                [
                    {
                        amount: Number(amount),
                        stkId: stk._id,
                        from: staff._id,
                        to: workingStaff._id,
                        fromShift: endShift._id,
                        toShift: newShift._id,
                        handoverType: "active",
                        content: content
                            .normalize("NFD")
                            .replace(/[\u0300-\u036f]/g, ""),
                    },
                ],
                { session }
            );

            handoverInfo = await Handover.findById(handoverInfo._id)
                .populate([
                    {
                        path: "from",
                        select: "name_staff email avatar",
                    },
                    {
                        path: "to",
                        select: "name_staff email avatar",
                    },
                    {
                        path: "stkId",
                        select: "bankId stk",
                        populate: [
                            {
                                path: "bankId",
                                select: "bankName bankCode binBank name logo",
                            },
                        ],
                    },
                ])
                .session(session);
        }

        await session.commitTransaction();

        // --- Side effects ---
        getSocket().emit("create-handover", {});
        // Gửi thông báo Discord
        const setting = await Setting.findOne({ uniqueId: 1 });
        if (setting && setting.discord.botToken && setting.discord.channelId2) {
            sendDiscordEmbed(
                setting.discord.botToken,
                setting.discord.channelId2,
                `Chuyển ca làm việc`,
                `Người chuyển: ${staff.name_staff}\nNgười nhận: ${
                    workingStaff.name_staff
                }. \nTừ ca: ${convertToUTC7(
                    endShift.start
                )} \nĐến ca: ${convertToUTC7(newShift.start)}`,
                "#00FF00"
            );
        }

        return { newShift, handover: handoverInfo };
    } catch (error) {
        console.log(error);
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
};

/**
 * Thêm một chi phí phát sinh vào ca làm việc.
 */
const addAdditionalCost = async (user, shiftId, body) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { amount, costType, note } = body;
        const staff = await Staff.findById(user.id).session(session);
        const shift = await Shift.findById(shiftId).session(session);

        if (!shift) throw new ApiError(404, "Không tìm thấy ca làm việc.");
        if (shift.status !== "active" && !staff.is_admin)
            throw new ApiError(
                403,
                "Chỉ admin mới có quyền thao tác trên ca đã kết thúc."
            );
        if (!staff.is_admin && String(shift.staffId) !== String(staff._id))
            throw new ApiError(
                403,
                "Bạn không có quyền thực hiện trên ca làm việc này."
            );

        if (costType === "positive") {
            // Chi ra
            shift.amount -= Number(amount);
        } else {
            // Thu vào
            shift.amount += Number(amount);
        }

        shift.additional.push({ amount, costType, note });

        // Cập nhật lại trạng thái ca nếu cần
        if (shift.status === "complete" && shift.amount !== 0)
            shift.status = "partial";
        if (shift.status === "partial" && shift.amount === 0)
            shift.status = "complete";

        await shift.save({ session });
        await session.commitTransaction();

        // --- Side effects ---
        getSocket().emit("workday", {});
        const setting = await Setting.findOne({ uniqueId: 1 });

        if (setting && setting.discord.botToken && setting.discord.channelId2) {
            sendDiscordEmbed(
                setting.discord.botToken,
                setting.discord.channelId2,
                `Thêm phát sinh`,
                `Nhân viên: ${staff.name_staff}\nSố tiền: \`${
                    costType === "positive"
                        ? `-${new Intl.NumberFormat("en-US").format(
                              Number(amount)
                          )}`
                        : `+${new Intl.NumberFormat("en-US").format(
                              Number(amount)
                          )}`
                }\` \nLý do: ${note} \nCa làm việc: ${convertToUTC7(
                    shift.start
                )}`,
                "#00FF00"
            );
        }
        return shift;
    } catch (error) {
        console.log(error);
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
};

/**
 * Xóa một chi phí phát sinh khỏi ca làm việc.
 */
const deleteAdditionalCost = async (user, shiftId, body) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { additionalId } = body;
        const staff = await Staff.findById(user.id).session(session);
        const shift = await Shift.findById(shiftId).session(session);

        if (!shift) throw new ApiError(404, "Không tìm thấy ca làm việc.");
        if (shift.status !== "active" && !staff.is_admin)
            throw new ApiError(
                403,
                "Chỉ admin mới có quyền thao tác trên ca đã kết thúc."
            );
        if (!staff.is_admin && String(shift.staffId) !== String(staff._id))
            throw new ApiError(
                403,
                "Bạn không có quyền thực hiện trên ca làm việc này."
            );

        const additional = shift.additional.id(additionalId);
        if (!additional)
            throw new ApiError(404, "Không tìm thấy chi phí phát sinh này.");

        // Hoàn lại tiền
        if (additional.costType === "positive") {
            // Chi ra -> hoàn lại -> cộng tiền
            shift.amount += additional.amount;
        } else {
            // Thu vào -> hoàn lại -> trừ tiền
            shift.amount -= additional.amount;
        }

        // Xóa chi phí khỏi mảng
        shift.additional.pull(additionalId);

        if (shift.status === "complete" && shift.amount !== 0)
            shift.status = "partial";
        if (shift.status === "partial" && shift.amount === 0)
            shift.status = "complete";

        await shift.save({ session });
        await session.commitTransaction();

        getSocket().emit("workday", {});
        // Gửi thông báo Discord

        const setting = await Setting.findOne({ uniqueId: 1 });
        if (setting && setting.discord.botToken && setting.discord.channelId2) {
            sendDiscordEmbed(
                setting.discord.botToken,
                setting.discord.channelId2,
                "Xóa phát sinh",
                `Nhân viên: ${staff.name_staff}\nSố tiền: \`${
                    additional.costType === "positive"
                        ? `-${new Intl.NumberFormat("en-US").format(
                              additional.amount
                          )}`
                        : `+${new Intl.NumberFormat("en-US").format(
                              additional.amount
                          )}`
                }\` \nLý do: ${additional.note} \nCa làm việc: ${convertToUTC7(
                    shift.start
                )}`,
                "#00FF00"
            );
        }
        return shift;
    } catch (error) {
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
};

/**
 * Hủy một ca làm việc đang hoạt động.
 */
const cancelShift = async (user, shiftId) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const staff = await Staff.findById(user.id).session(session);
        const shiftToCancel = await Shift.findById(shiftId).session(session);

        if (!shiftToCancel)
            throw new ApiError(404, "Không tìm thấy ca làm việc để hủy.");
        if (
            shiftToCancel.status !== "active" ||
            (!staff.is_admin &&
                String(shiftToCancel.staffId) !== String(staff._id))
        ) {
            throw new ApiError(
                403,
                "Không đủ quyền hoặc ca làm việc không thể hủy."
            );
        }

        const previousShift = await Shift.findOne({
            workdayId: shiftToCancel.workdayId,
            status: "partial",
        })
            .sort({ start: -1 })
            .session(session);
        if (!previousShift)
            throw new ApiError(
                404,
                "Không tìm thấy ca làm việc trước đó để hoàn tác."
            );

        if (
            await Bill.findOne({
                status: { $in: [1, 2] },
                createdAt: { $gte: shiftToCancel.start },
            }).session(session)
        ) {
            throw new ApiError(
                400,
                "Trong ca đã có thanh khoản, không thể hủy."
            );
        }
        if (
            await Handover.findOne({
                toShift: shiftToCancel._id,
                status: "complete",
            }).session(session)
        ) {
            throw new ApiError(
                400,
                "Ca làm việc đã được bàn giao tiền, không thể hủy."
            );
        }
        if (shiftToCancel.amount > 0)
            throw new ApiError(400, "Ca làm việc đang có tiền, không thể hủy.");

        await Handover.deleteMany(
            {
                toShift: shiftToCancel._id,
                status: { $in: ["processing", "cancel"] },
            },
            { session }
        );
        await shiftToCancel.deleteOne({ session });

        previousShift.status = "active";
        await previousShift.save({ session });

        await session.commitTransaction();

        getSocket().emit("workday", {});
        const workday = await Workday.findById(shiftToCancel.workdayId);
        // Gửi thông báo Discord
        const setting = await Setting.findOne({ uniqueId: 1 });

        if (setting && setting.discord.botToken && setting.discord.channelId2) {
            sendDiscordEmbed(
                setting.discord.botToken,
                setting.discord.channelId2,
                `Hủy ca làm việc (${workday.date})`,
                `Người hủy: **${staff.name_staff}** \n Ca: ${convertToUTC7(
                    shiftToCancel.start
                )}.`,
                "#00FF00"
            );
        }
        return; // Hủy thành công, không cần trả về dữ liệu
    } catch (error) {
        console.log(error);
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
};

module.exports = {
    calculateTotal,
    getShiftDetailById,
    startNewShift,
    addAdditionalCost,
    deleteAdditionalCost,
    cancelShift,
};
