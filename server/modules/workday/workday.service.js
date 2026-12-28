// src/modules/workdays/workday.service.js
const mongoose = require("mongoose");
const {
    Workday,
    Shift,
    Handover,
    Bill,
    Staff,
    Stk,
    Setting,
} = require("../index.model");
const { getSocket } = require("../../socket/socketHandler");
const ApiError = require("../../utils/ApiError");
const { sendDiscordEmbed } = require("../../services/discord.service");
const { getPermissions } = require("../../utils/permission");

const dateOptions = {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
};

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
 * Lấy danh sách ngày làm việc (phân trang).
 */
const queryWorkdays = async (queryParams) => {
    const { status, page = 1, limit = 5 } = queryParams;
    const filter = status ? { status } : {};
    const options = {
        page: parseInt(page),
        limit: parseInt(limit),
        sort: { createdAt: -1 },
        lean: true,
    };
    return Workday.paginate(filter, options);
};

/**
 * Lấy chi tiết một ngày làm việc theo ngày.
 */
const getWorkdayByDate = async (date) => {
    let workday = await Workday.findOne({ date });

    // Nếu không tìm thấy ngày cụ thể và ngày đó là hôm nay, thử tìm ngày đang active
    if (!workday) {
        if (
            new Intl.DateTimeFormat("en-GB", dateOptions).format(new Date()) ===
            date
        ) {
            const activeShiftWorkdayIds = await Shift.distinct("workdayId", {
                status: "active",
            });

            workday = await Workday.findOne({
                _id: { $in: activeShiftWorkdayIds },
            });

            if (!workday)
                throw new ApiError(404, "Không tìm thấy ngày làm việc.");
        } else throw new ApiError(404, "Không tìm thấy ngày làm việc.");
    }
    if (!workday) throw new ApiError(404, "Không tìm thấy ngày làm việc.");

    const shifts = await Shift.find({ workdayId: workday._id })
        .sort({ createdAt: -1 })
        .populate([
            {
                path: "staffId",
                select: "name_staff email uid_facebook avatar",
            },
        ]);

    const shiftIds = shifts.map((shift) => shift._id);

    const handovers = await Handover.find({
        $or: [{ toShift: { $in: shiftIds } }, { fromShift: { $in: shiftIds } }],
    })
        .sort({ createdAt: -1 })
        .lean();

    const activeShift = shifts.find((shift) => shift.status === "active");

    let crmAmount = 0;
    if (!activeShift) {
        crmAmount = await Bill.aggregate([
            {
                $match: {
                    status: 2,
                    createdAt: {
                        $gte: workday.createdAt,
                        $lte: shifts[0].end,
                    },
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
                    createdAt: {
                        $gte: workday.createdAt,
                        $lte: new Date(),
                    },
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

    const workdayObject = workday.toObject();
    workdayObject.shifts = shifts;
    workdayObject.handovers = handovers;
    workdayObject.crmAmount = crmAmount[0]?.total || 0;

    return workdayObject;
};

/**
 * Bắt đầu một ngày làm việc mới.
 */
const startWorkday = async (user, body) => {
    // Kiểm tra nhanh các điều kiện
    if (await Shift.findOne({ status: "active" }))
        throw new ApiError(
            400,
            "Đang có một ca làm việc khác hoạt động. Vui lòng kết thúc ca đó trước."
        );
    const date = new Date();
    const options = {
        timeZone: "Asia/Bangkok",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    };
    const currentDate = new Intl.DateTimeFormat("en-GB", options).format(date);

    if (
        await Workday.findOne({
            date: currentDate,
        })
    )
        throw new ApiError(400, "Ngày làm việc hôm nay đã được tạo.");

    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { staffId, amount, stkId } = body;
        const adminStaff = await Staff.findById(user.id).session(session);
        const workingStaff = await Staff.findById(staffId).session(session);
        if (!workingStaff)
            throw new ApiError(404, "Không tìm thấy nhân viên được chọn.");

        const permissions = await getPermissions(String(workingStaff._id));
        if (!permissions.some((p) => p.slug === "create-bill"))
            throw new ApiError(
                400,
                "Nhân viên được chọn không có quyền tạo thanh khoản."
            );

        const [workday] = await Workday.create(
            [{ date: currentDate, staffId: user.id }],
            { session }
        );
        const [shift] = await Shift.create(
            [
                {
                    staffId: workingStaff._id,
                    workdayId: workday._id,
                },
            ],
            { session }
        );
        const setting = await Setting.findOne({ uniqueId: 1 });
        let handoverInfo = null;
        if (amount && Number(amount) > 0 && stkId) {
            const stk = await Stk.findById(stkId).session(session);
            if (!stk) throw new ApiError(404, "Không tìm thấy STK.");
            const content = `${adminStaff.name_staff} ban giao ${workingStaff.name_staff}`;
            [handoverInfo] = await Handover.create(
                [
                    {
                        amount: Number(amount),
                        stkId: stk._id,
                        from: adminStaff._id,
                        to: workingStaff._id,
                        toShift: shift._id,
                        handoverType: "start",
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

            if (
                setting &&
                setting.discord.botToken &&
                setting.discord.channelId2
            ) {
                sendDiscordEmbed(
                    setting.discord.botToken,
                    setting.discord.channelId2,
                    `Tạo bàn giao (${workday.date})`,
                    `Người gửi: **${adminStaff.name_staff}** \nNgười nhận: **${
                        workingStaff.name_staff
                    }**\nSố tiền: \`${new Intl.NumberFormat("en-US").format(
                        handoverInfo.amount
                    )}\` \nTừ: Admin  \n Đến ca: ${convertToUTC7(
                        shift.start
                    )}.`,
                    "#00FF00"
                );
            }
        }

        await session.commitTransaction();

        // --- Side effects ---
        if (setting && setting.discord.botToken && setting.discord.channelId2) {
            sendDiscordEmbed(
                setting.discord.botToken,
                setting.discord.channelId2,
                `Bắt đầu ngày làm việc (${workday.date})`,
                `${adminStaff.name_staff} đã bắt đầu ngày làm việc.`,
                "#00FF00"
            );
        }
        return { workday, handover: handoverInfo };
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
 * Kết thúc ca làm việc đang hoạt động và tạo bàn giao cuối ngày cho admin.
 * @param {object} user - Người dùng thực hiện (nhân viên trong ca).
 * @param {object} body - Dữ liệu từ req.body (amount, stkId).
 * @returns {Promise<{workday: Workday, handover: Handover | null}>}
 */
const endWorkday = async (user, body) => {
    // Kiểm tra nhanh các điều kiện
    if (await Bill.findOne({ status: 1 })) {
        throw new ApiError(
            400,
            "Không thể kết thúc ca khi còn thanh khoản đang chờ xử lý."
        );
    }
    if (await Handover.findOne({ status: "processing" })) {
        throw new ApiError(
            400,
            "Không thể kết thúc ca khi còn bàn giao đang chờ xử lý."
        );
    }

    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { amount, stkId } = body;
        const staff = await Staff.findById(user.id).session(session);

        const activeShift = await Shift.findOne({ status: "active" }).session(
            session
        );
        if (!activeShift)
            throw new ApiError(
                404,
                "Không có ca làm việc nào đang hoạt động để kết thúc."
            );
        if (
            String(activeShift.staffId) !== String(staff._id) &&
            !staff.is_admin
        ) {
            throw new ApiError(
                403,
                "Bạn không có quyền kết thúc ca làm việc của người khác."
            );
        }

        const workday = await Workday.findById(activeShift.workdayId).session(
            session
        );
        if (!workday)
            throw new ApiError(404, "Không tìm thấy ngày làm việc tương ứng.");
        if (Number(amount) > activeShift.amount)
            throw new ApiError(
                400,
                "Số tiền bàn giao không hợp lệ (lớn hơn số dư ca)."
            );

        const adminStaff = await Staff.findOne({ is_admin: 1 }).session(
            session
        );
        if (!adminStaff)
            throw new ApiError(
                500,
                "Không tìm thấy tài khoản admin để nhận bàn giao."
            );

        let handoverInfo = null;

        const setting = await Setting.findOne({ uniqueId: 1 });

        // Tạo bàn giao cuối ngày nếu có số tiền > 0
        if (Number(amount) > 0 && stkId && !staff.is_admin) {
            const stk = await Stk.findById(stkId).session(session);
            const content = `${staff.name_staff} ban giao ${adminStaff.name_staff}`;
            const [handover] = await Handover.create(
                [
                    {
                        amount: Number(amount),
                        stkId: stk._id,
                        from: staff._id,
                        to: adminStaff._id,
                        fromShift: activeShift._id,
                        handoverType: "end",
                        content: content
                            .normalize("NFD")
                            .replace(/[\u0300-\u036f]/g, ""),
                    },
                ],
                { session }
            );

            handoverInfo = await Handover.findById(handover._id)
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

            if (
                setting &&
                setting.discord.botToken &&
                setting.discord.channelId2
            ) {
                sendDiscordEmbed(
                    setting.discord.botToken,
                    setting.discord.channelId2,
                    `Tạo bàn giao (${workday.date})`,
                    `Người gửi: **${staff.name_staff}** \nNgười nhận: **${
                        adminStaff.name_staff
                    }**\nSố tiền: \`${new Intl.NumberFormat("en-US").format(
                        handoverInfo.amount
                    )}\` \nTừ ca: ${convertToUTC7(
                        activeShift.start
                    )} \n Đến: Admin.`,
                    "#00FF00"
                );
            }
        }

        // Cập nhật trạng thái ca làm việc
        activeShift.end = new Date().toISOString();
        activeShift.status = activeShift.amount === 0 ? "complete" : "partial";
        await activeShift.save({ session });

        await session.commitTransaction();

        // --- Side effects ---
        getSocket().emit("create-handover", {});
        if (setting && setting.discord.botToken && setting.discord.channelId2) {
            sendDiscordEmbed(
                setting.discord.botToken,
                setting.discord.channelId2,
                `Kết thúc ngày làm việc (${workday.date})`,
                `**${staff.name_staff}** đã kết thúc ngày làm việc.`,
                "#00FF00"
            );
        }

        return { workday, handover: handoverInfo };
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

module.exports = {
    queryWorkdays,
    getWorkdayByDate,
    startWorkday,
    endWorkday,
};
