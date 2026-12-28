// src/modules/handovers/handover.service.js
const mongoose = require("mongoose");
const {
    Handover,
    Shift,
    Staff,
    Stk,
    Setting,
    Workday,
} = require("../index.model");
const { getSocket } = require("../../socket/socketHandler");
const shiftService = require("../shift/shift.service");
const ApiError = require("../../utils/ApiError");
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
 * Lấy danh sách các bàn giao đang chờ xử lý cho một nhân viên.
 * @param {string} staffId - ID của nhân viên nhận.
 * @returns {Promise<Handover[]>}
 */
const getPendingHandoversForStaff = async (staffId) => {
    return Handover.find({ to: staffId, status: "processing" })
        .sort({ createdAt: 1 })
        .populate([
            {
                path: "from",
                select: "name_staff email uid_facebook avatar",
            },
            {
                path: "to",
                select: "name_staff email uid_facebook avatar",
            },
            {
                path: "toShift",
                populate: [
                    {
                        path: "staffId",
                        select: "name_staff email uid_facebook avatar",
                    },
                    {
                        path: "workdayId",
                        select: "date status",
                    },
                ],
            },
            {
                path: "fromShift",
                populate: [
                    {
                        path: "staffId",
                        select: "name_staff email uid_facebook avatar",
                    },
                    {
                        path: "workdayId",
                        select: "date status",
                    },
                ],
            },
        ])
        .lean();
};

/**
 * Tạo một phiên bàn giao mới.
 * @param {object} user - Người dùng thực hiện.
 * @param {object} handoverBody - Dữ liệu bàn giao.
 * @returns {Promise<Handover>}
 */
const createHandover = async (user, handoverBody) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { fromShiftId, amount, handoverType, stkId } = handoverBody;
        const staff = await Staff.findById(user.id).session(session);
        if (!staff)
            throw new ApiError(404, "Không tìm thấy nhân viên thực hiện.");

        const setting = await Setting.findOne({ uniqueId: 1 }).session(session);
        let newHandoverDoc;

        if (handoverType === "start") {
            // Logic bàn giao từ Admin vào ca
            if (!staff.is_admin)
                throw new ApiError(
                    403,
                    "Chỉ admin mới có quyền thực hiện bàn giao đầu ca."
                );
            const stk = await Stk.findById(stkId).session(session);
            if (!stk) throw new ApiError(404, "Không tìm thấy số tài khoản.");

            const workStaff = await Staff.findOne({ stks: stk._id }).session(
                session
            );
            if (!workStaff)
                throw new ApiError(
                    404,
                    "Không tìm thấy nhân viên ứng với số tài khoản này."
                );

            const toShift = await Shift.findOne({
                staffId: workStaff._id,
                status: { $in: ["active", "partial"] },
            }).session(session);
            if (!toShift)
                throw new ApiError(
                    404,
                    "Không tìm thấy ca làm việc (đang hoạt động hoặc tạm tính) của nhân viên nhận tiền."
                );

            const content = `${staff.name_staff} bàn giao ${workStaff.name_staff}`;
            [newHandoverDoc] = await Handover.create(
                [
                    {
                        amount: Number(amount),
                        stkId: stk._id,
                        from: staff._id,
                        to: workStaff._id,
                        toShift: toShift._id,
                        handoverType,
                        content: content
                            .normalize("NFD")
                            .replace(/[\u0300-\u036f]/g, ""),
                    },
                ],
                { session }
            );
        } else if (handoverType === "active" || handoverType === "end") {
            // Logic bàn giao giữa các ca hoặc kết ca về admin
            const fromShift = await Shift.findById(fromShiftId).session(
                session
            );
            if (!fromShift)
                throw new ApiError(404, "Không tìm thấy ca chuyển tiền.");
            if (String(staff._id) !== String(fromShift.staffId))
                throw new ApiError(
                    403,
                    "Bạn không có quyền tạo bàn giao từ ca này."
                );

            const handover = await Handover.findOne({
                fromShift: fromShift._id,
                status: "processing",
            }).session(session);
            if (handover)
                throw new ApiError(
                    400,
                    "Ca này đang có một bàn giao khác chờ xử lý."
                );
            if (Number(amount) > fromShift.amount || Number(amount) <= 0)
                throw new ApiError(400, "Số tiền bàn giao không hợp lệ.");

            let toStaff, toShift;
            const stk = await Stk.findById(stkId).session(session);
            if (!stk) throw new ApiError(404, "Không tìm thấy số tài khoản.");

            if (handoverType === "active") {
                if (fromShift.status === "active")
                    throw new ApiError(
                        400,
                        "Không thể tạo bàn giao do ca vẫn chưa kết thúc."
                    );
                toShift = await Shift.findOne({ status: "active" }).session(
                    session
                );
                if (!toShift)
                    throw new ApiError(
                        404,
                        "Không tìm thấy ca đang hoạt động để nhận tiền."
                    );
                toStaff = await Staff.findById(toShift.staffId).session(
                    session
                );
            } else {
                // handoverType === 'end'
                toStaff = await Staff.findOne({ is_admin: 1 }).session(session);
                if (!toStaff)
                    throw new ApiError(
                        404,
                        "Không tìm thấy tài khoản admin để nhận tiền."
                    );
            }
            if (toStaff.stks.indexOf(stk._id) === -1)
                throw new ApiError(400, "Tài khoản nhận không sở hữu STK này.");

            const content = `${staff.name_staff} ban giao ${toStaff.name_staff}`;
            [newHandoverDoc] = await Handover.create(
                [
                    {
                        amount: Number(amount),
                        stkId: stk._id,
                        from: staff._id,
                        to: toStaff._id,
                        toShift: toShift?._id,
                        fromShift: fromShift._id,
                        handoverType,
                        content: content
                            .normalize("NFD")
                            .replace(/[\u0300-\u036f]/g, ""),
                    },
                ],
                { session }
            );
        }

        await session.commitTransaction();

        // --- Side effects ---
        const finalHandover = await Handover.findById(
            newHandoverDoc._id
        ).populate([
            { path: "from", select: "name_staff" },
            { path: "to", select: "name_staff" },
            { path: "stkId", populate: { path: "bankId" } },
            { path: "fromShift", select: "start" },
            { path: "toShift", select: "start" },
        ]);

        getSocket().emit("create-handover", { newHandover: finalHandover });
        // Gửi thông báo Discord
        const fromName = finalHandover.from.name_staff;
        const toName = finalHandover.to.name_staff;
        const handoverAmount = new Intl.NumberFormat("en-US").format(
            finalHandover.amount
        );
        let detailText = `Từ ca: Admin \n Đến ca: ${convertToUTC7(
            finalHandover.toShift.start
        )}`;
        if (finalHandover.fromShift) {
            detailText = `Từ ca: ${convertToUTC7(
                finalHandover.fromShift.start
            )} \n Đến ca: ${
                finalHandover.toShift
                    ? convertToUTC7(finalHandover.toShift.start)
                    : "Admin"
            }`;
        }

        if (setting && setting.discord.botToken && setting.discord.channelId2) {
            sendDiscordEmbed(
                setting.discord.botToken,
                setting.discord.channelId2,
                `Tạo bàn giao`,
                `Người gửi: **${fromName}** \nNgười nhận: **${toName}**\nSố tiền: \`${handoverAmount}\` \n${detailText}`,
                "#00FF00"
            );
        }
        return finalHandover;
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
 * Xác nhận một phiên bàn giao.
 * @param {object} user - Người dùng thực hiện (người nhận).
 * @param {string} handoverId - ID của bàn giao.
 * @returns {Promise<Handover>}
 */
const confirmHandover = async (user, handoverId) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const handover = await Handover.findById(handoverId).session(session);
        if (!handover || handover.status !== "processing") {
            throw new ApiError(
                404,
                "Không tìm thấy bàn giao hoặc bàn giao đã được xử lý."
            );
        }

        const staff = await Staff.findById(user.id).session(session);
        if (!staff || String(staff._id) !== String(handover.to)) {
            throw new ApiError(
                403,
                "Bạn không phải là người nhận để xác nhận bàn giao này."
            );
        }

        let fromShiftId = null;
        let toShiftId = null;
        const fromStaff = await Staff.findById(handover.from).session(session);

        // Phân loại và xử lý dựa trên loại bàn giao
        if (handover.handoverType === "start") {
            const toShift = await Shift.findById(handover.toShift).session(
                session
            );
            if (!toShift)
                throw new ApiError(
                    404,
                    "Không tìm thấy ca làm việc của người nhận."
                );
            toShift.amount += handover.amount;
            if (toShift.status === "complete" && toShift.amount !== 0)
                toShift.status = "partial";
            else if (toShift.status === "partial" && toShift.amount === 0)
                toShift.status = "complete";
            await toShift.save({ session });
            toShiftId = toShift._id;
        } else if (handover.handoverType === "end") {
            const fromShift = await Shift.findById(handover.fromShift).session(
                session
            );
            if (!fromShift)
                throw new ApiError(
                    404,
                    "Không tìm thấy ca làm việc của người gửi."
                );
            if (fromShift.amount < handover.amount)
                throw new ApiError(400, "Số dư của ca gửi không đủ.");
            fromShift.amount -= handover.amount;
            if (fromShift.amount === 0) fromShift.status = "complete";
            else fromShift.status = "partial";

            const incompleteShifts = await Shift.find({
                workdayId: fromShift.workdayId,
                status: { $ne: "complete" },
            }).session(session);

            if (incompleteShifts.length === 0) {
                await Workday.findByIdAndUpdate(fromShift.workdayId, {
                    status: "complete",
                }).session(session);
            }

            await fromShift.save({ session });
            fromShiftId = fromShift._id;
        } else if (handover.handoverType === "active") {
            const toShift = await Shift.findById(handover.toShift).session(
                session
            );
            const fromShift = await Shift.findById(handover.fromShift).session(
                session
            );
            if (!toShift || !fromShift)
                throw new ApiError(
                    404,
                    "Không tìm thấy ca làm việc của người gửi hoặc người nhận."
                );
            if (fromShift.amount < handover.amount)
                throw new ApiError(400, "Số dư của ca gửi không đủ.");

            toShift.amount += handover.amount;
            if (toShift.status === "complete" && toShift.amount !== 0)
                toShift.status = "partial";
            else if (toShift.status === "partial" && toShift.amount === 0)
                toShift.status = "complete";
            await toShift.save({ session });

            fromShift.amount -= handover.amount;
            if (fromShift.amount === 0) fromShift.status = "complete";
            else fromShift.status = "partial";

            await toShift.save({ session });
            await fromShift.save({ session });
            fromShiftId = fromShift._id;
            toShiftId = toShift._id;
        }

        handover.status = "complete";
        await handover.save({ session });

        await session.commitTransaction();

        // --- Side effects (sau khi transaction thành công) ---
        const setting = await Setting.findOne({ uniqueId: 1 });
        getSocket().emit("workday", {});
        if (setting && setting.discord.botToken && setting.discord.channelId2) {
            sendDiscordEmbed(
                setting.discord.botToken,
                setting.discord.channelId2,
                `Xác nhận bàn giao`,
                `Người gửi: **${fromStaff.name_staff}** \nNgười nhận: **${
                    staff.name_staff
                }**\n Số tiền: \`${new Intl.NumberFormat("en-US").format(
                    handover.amount
                )}\`.`,
                "#00FF00"
            );
        }
        if (fromShiftId) await shiftService.calculateTotal(fromShiftId);
        if (toShiftId) await shiftService.calculateTotal(toShiftId);

        return handover;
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
 * Cập nhật thông tin một phiên bàn giao đang chờ.
 */
const updateHandover = async (user, handoverId, updateBody) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { amount, stkId } = updateBody;
        const handover = await Handover.findById(handoverId).session(session);
        if (!handover || handover.status !== "processing")
            throw new ApiError(
                404,
                "Bàn giao không tồn tại hoặc đã được xử lý."
            );
        if (String(user.id) !== String(handover.from))
            throw new ApiError(
                403,
                "Chỉ người gửi mới có quyền cập nhật bàn giao."
            );

        if (handover.fromShift) {
            const fromShift = await Shift.findById(handover.fromShift).session(
                session
            );
            if (fromShift.amount < Number(amount))
                throw new ApiError(
                    400,
                    "Số dư ca gửi không đủ cho số tiền mới."
                );
        }

        const toStaff = await Staff.findById(handover.to).session(session);
        const stk = await Stk.findById(stkId).session(session);
        if (!stk || toStaff.stks.indexOf(stk._id) === -1)
            throw new ApiError(
                404,
                "Tài khoản ngân hàng không hợp lệ hoặc không thuộc về người nhận."
            );

        handover.amount = Number(amount);
        handover.stkId = stk._id;
        await handover.save({ session });

        await session.commitTransaction();

        getSocket().emit("workday", {});

        return handover;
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
 * Hủy một phiên bàn giao đang chờ.
 */
const cancelHandover = async (user, handoverId) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const handover = await Handover.findById(handoverId).session(session);
        if (!handover || handover.status !== "processing")
            throw new ApiError(
                404,
                "Bàn giao không tồn tại hoặc đã được xử lý."
            );

        const staff = await Staff.findById(user.id).session(session);
        if (
            String(staff._id) !== String(handover.from) &&
            String(staff._id) !== String(handover.to)
        ) {
            throw new ApiError(403, "Bạn không có quyền hủy bàn giao này.");
        }

        if (handover.handoverType === "end") {
            const handovers = await Handover.find({
                fromShift: handover.fromShift,
                status: "complete",
            }).session(session);
            if (handovers.length === 0) {
                await Shift.updateOne(
                    { _id: handover.fromShift },
                    { status: "active" },
                    { session }
                );
            }
        }

        handover.status = "cancel";
        await handover.save({ session });
        const setting = await Setting.findOne({ uniqueId: 1 }).session(session);
        if (setting && setting.discord.botToken && setting.discord.channelId2) {
            const workStaff = await Staff.findById(handover.from).session(
                session
            );
            const toStaff = await Staff.findById(handover.to).session(session);
            sendDiscordEmbed(
                setting.discord.botToken,
                setting.discord.channelId2,
                `Hủy bàn giao`,
                `Người gửi: **${workStaff.name_staff}** \nNgười nhận: **${
                    toStaff.name_staff
                }**\nNgười hủy: **${
                    staff.name_staff
                }** \nSố tiền: \`${new Intl.NumberFormat("en-US").format(
                    handover.amount
                )}\`.`,
                "#00FF00"
            );
        }
        await session.commitTransaction();

        getSocket().emit("workday", {});

        return handover;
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
 * Hoàn tác một phiên bàn giao đã hoàn thành (chỉ admin).
 */
const rollbackHandover = async (user, handoverId) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const staff = await Staff.findById(user.id).session(session);
        if (!staff.is_admin)
            throw new ApiError(403, "Chỉ admin mới có quyền hoàn tác.");

        const handover = await Handover.findById(handoverId).session(session);
        if (!handover || handover.status !== "complete")
            throw new ApiError(
                404,
                "Chỉ có thể hoàn tác các bàn giao đã hoàn thành."
            );

        let fromShiftId = null;
        let toShiftId = null;

        // Logic hoàn tác (ngược lại với logic của confirmHandover)
        if (handover.handoverType === "start") {
            const toShift = await Shift.findById(handover.toShift).session(
                session
            );
            if (!toShift)
                throw new ApiError(404, "Không tìm thấy ca làm việc.");

            toShift.amount -= handover.amount;
            if (toShift.status === "complete" && toShift.amount !== 0)
                toShift.status = "partial";
            else if (toShift.status === "partial" && toShift.amount === 0)
                toShift.status = "complete";
            await toShift.save({ session });

            toShiftId = toShift._id;
        } else if (handover.handoverType === "end") {
            const fromShift = await Shift.findById(handover.fromShift).session(
                session
            );
            if (!fromShift)
                throw new ApiError(404, "Không tìm thấy ca làm việc.");

            fromShift.amount += handover.amount;
            if (fromShift.amount === 0) fromShift.status = "complete";
            else fromShift.status = "partial";

            const incompleteShifts = await Shift.find({
                workdayId: fromShift.workdayId,
                status: { $ne: "complete" },
            }).session(session);

            if (incompleteShifts.length === 0) {
                await Workday.findByIdAndUpdate(fromShift.workdayId, {
                    status: "complete",
                }).session(session);
            }

            await fromShift.save({ session });

            fromShiftId = fromShift._id;
        } else if (handover.handoverType === "active") {
            const toShift = await Shift.findById(handover.toShift).session(
                session
            );
            const fromShift = await Shift.findById(handover.fromShift).session(
                session
            );
            if (!toShift || !fromShift)
                throw new ApiError(404, "Không tìm thấy ca chuyển/nhận tiền");

            toShift.amount -= handover.amount;
            if (toShift.status === "complete" && toShift.amount !== 0)
                toShift.status = "partial";
            else if (toShift.status === "partial" && toShift.amount === 0)
                toShift.status = "complete";
            await toShift.save({ session });

            fromShift.amount += handover.amount;
            if (fromShift.amount === 0) fromShift.status = "complete";
            else fromShift.status = "partial";
            await fromShift.save({ session });

            fromShiftId = fromShift._id;
            toShiftId = toShift._id;
        }

        handover.status = "processing";
        await handover.save({ session });

        const setting = await Setting.findOne({ uniqueId: 1 });

        const workStaff = await Staff.findById(handover.from).session(session);
        if (setting && setting.discord.botToken && setting.discord.channelId2) {
            sendDiscordEmbed(
                setting.discord.botToken,
                setting.discord.channelId2,
                `Hoàn tác bàn giao`,
                `Người gửi: **${workStaff.name_staff}** \nNgười nhận: **${
                    staff.name_staff
                }**\n Số tiền: \`${new Intl.NumberFormat("en-US").format(
                    handover.amount
                )}\`.`,
                "#00FF00"
            );
        }

        await session.commitTransaction();

        // --- Side effects ---
        getSocket().emit("workday", {});
        if (fromShiftId) await shiftService.calculateTotal(fromShiftId);
        if (toShiftId) await shiftService.calculateTotal(toShiftId);
        // Thêm notification

        return handover;
    } catch (error) {
        await session.abortTransaction();
        throw error instanceof ApiError
            ? error
            : new ApiError(500, "Lỗi server.");
    } finally {
        session.endSession();
    }
};

module.exports = {
    getPendingHandoversForStaff,
    createHandover,
    confirmHandover,
    updateHandover,
    cancelHandover,
    rollbackHandover,
};
