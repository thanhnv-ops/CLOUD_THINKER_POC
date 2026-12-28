// src/modules/statistics/statistic.service.js
const mongoose = require("mongoose");
const {
    Transaction,
    BoxTransaction,
    Bill,
    Staff,
    BankAccount,
} = require("../index.model");
const ApiError = require("../../utils/ApiError");
const { calculateStaffMonthlyStats } = require("./staffMonthlyStats.service");
const StaffMonthlyStatModel = require("./staffMonthlyStat.model");
const { calculateStaffMonthlyKPIShare } = require("./staffMonthlyKPIShare.service");
const StaffMonthlyKPIShareModel = require("./staffMonthlyKPIShare.model");

// --- Các hàm Helper (Private) - Giữ nguyên logic gốc của bạn ---

const statusNames = {
    1: "Chưa nhận",
    2: "Thành công",
    3: "Hủy",
    6: "Đã nhận",
    7: "Đang xử lý",
    8: "Hoàn thành một phần",
};

const allStatuses = [1, 2, 3, 6, 7, 8];

function _convertToStatusMap(arr) {
    const result = {};
    allStatuses.forEach((st) => {
        result[st] = { name: statusNames[st], count: 0 };
    });
    arr.forEach((item) => {
        if (result[item._id]) {
            result[item._id].count = item.amount;
        }
    });
    return result;
}

const _billTotal = async (start, end) => {
    return Bill.aggregate([
        { $match: { status: 2, createdAt: { $gte: start, $lte: end } } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);
};

const _countBills = async (start, end) => {
    return Bill.countDocuments({
        status: 2,
        createdAt: { $gte: start, $lte: end },
    });
};

const _transactionTotal = async (start, end) => {
    const transactions = await Transaction.aggregate([
        {
            $match: {
                status: { $nin: [1, 3] },
                createdAt: { $gte: start, $lte: end },
            },
        },
        { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);
    const bills = await _billTotal(start, end);
    return (transactions[0]?.total || 0) - (bills[0]?.total || 0);
};

// --- Các hàm Service (Public) ---

/**
 * Lấy thống kê tổng quan theo tháng.
 */
const getMonthlyStats = async (queryParams) => {
    let { month, year } = queryParams;
    const today = new Date();

    const vietnamOffset = 7 * 60 * 60 * 1000; // 7 giờ tính bằng mili giây
    const todayVietnam = new Date(today.getTime() + vietnamOffset);

    // Nếu không có param, mặc định là tháng hiện tại
    month = month ? parseInt(month) : todayVietnam.getMonth() + 1;
    year = year ? parseInt(year) : todayVietnam.getFullYear();

    // Tính startOfMonth và endOfMonth theo giờ local (không cần trừ thêm)
    const startOfMonth = new Date(year, month - 1, 1, 0, 0, 0);
    const endOfMonth = new Date(year, month, 1, 0, 0, 0);
    const startOfMonthUTC = new Date(startOfMonth.getTime() - vietnamOffset);
    const endOfMonthUTC = new Date(endOfMonth.getTime() - vietnamOffset);

    // Tháng trước
    const lastMonth = month === 1 ? 12 : month - 1;
    const lastYear = month === 1 ? year - 1 : year;
    const startOfLastMonth = new Date(lastYear, lastMonth - 1, 1, 0, 0, 0);
    const endOfLastMonth = new Date(lastYear, lastMonth, 1, 0, 0, 0);
    const startOfLastMonthUTC = new Date(
        startOfLastMonth.getTime() - vietnamOffset
    );
    const endOfLastMonthUTC = new Date(
        endOfLastMonth.getTime() - vietnamOffset
    );

    // Tính số ngày đã qua trong tháng
    let daysPassedThisMonth;
    if (
        month === todayVietnam.getMonth() + 1 &&
        year === todayVietnam.getFullYear()
    ) {
        daysPassedThisMonth = todayVietnam.getDate(); // Đã đúng giờ Việt Nam
    } else {
        daysPassedThisMonth = new Date(year, month, 0).getDate(); // Tổng ngày trong tháng
    }

    const daysInLastMonth = new Date(lastYear, lastMonth, 0).getDate();

    // Thống kê tổng trong tháng hiện tại
    const currentMonthStats = await Transaction.aggregate([
        {
            $match: {
                createdAt: { $gte: startOfMonthUTC, $lt: endOfMonthUTC },
                status: { $exists: true, $nin: [3, "3", 1, "1"] },
            },
        },
        {
            $group: {
                _id: null,
                totalAmount: { $sum: "$amount" },
                totalFee: { $sum: "$fee" },
                totalTransactions: { $sum: 1 },
            },
        },
    ]);

    // Thống kê tổng trong tháng trước
    const lastMonthStats = await Transaction.aggregate([
        {
            $match: {
                createdAt: {
                    $gte: startOfLastMonthUTC,
                    $lt: endOfLastMonthUTC,
                },
                status: { $exists: true, $nin: [3, "3", 1, "1"] },
            },
        },
        {
            $group: {
                _id: null,
                totalAmount: { $sum: "$amount" },
                totalFee: { $sum: "$fee" },
                totalTransactions: { $sum: 1 },
            },
        },
    ]);

    // Lấy dữ liệu của tháng này và tháng trước
    const totalAmountThisMonth = currentMonthStats[0]?.totalAmount || 0;
    const totalAmountLastMonth = lastMonthStats[0]?.totalAmount || 0;

    const totalFeeThisMonth = currentMonthStats[0]?.totalFee || 0;
    const totalFeeLastMonth = lastMonthStats[0]?.totalFee || 0;

    const totalTransactionsThisMonth =
        currentMonthStats[0]?.totalTransactions || 0;
    const totalTransactionsLastMonth =
        lastMonthStats[0]?.totalTransactions || 0;

    // Tính trung bình mỗi ngày (tháng này chỉ tính đến ngày hiện tại)
    const avgPerDayAmountThisMonth = totalAmountThisMonth / daysPassedThisMonth;
    const avgPerDayAmountLastMonth = totalAmountLastMonth / daysInLastMonth;

    const avgPerDayFeeThisMonth = totalFeeThisMonth / daysPassedThisMonth;
    const avgPerDayFeeLastMonth = totalFeeLastMonth / daysInLastMonth;

    const avgPerDayTransactionsThisMonth =
        totalTransactionsThisMonth / daysPassedThisMonth;
    const avgPerDayTransactionsLastMonth =
        totalTransactionsLastMonth / daysInLastMonth;

    // Tính % thay đổi so với tháng trước
    const percentChangeAmount =
        avgPerDayAmountLastMonth !== 0
            ? ((avgPerDayAmountThisMonth - avgPerDayAmountLastMonth) /
                  avgPerDayAmountLastMonth) *
              100
            : 0;

    const percentChangeFee =
        avgPerDayFeeLastMonth !== 0
            ? ((avgPerDayFeeThisMonth - avgPerDayFeeLastMonth) /
                  avgPerDayFeeLastMonth) *
              100
            : 0;

    const percentChangeTransactions =
        avgPerDayTransactionsLastMonth !== 0
            ? ((avgPerDayTransactionsThisMonth -
                  avgPerDayTransactionsLastMonth) /
                  avgPerDayTransactionsLastMonth) *
              100
            : 0;

    // Trả về một object chứa dữ liệu thay vì res.json()
    return {
        month: month,
        year: year,
        totalStats: {
            totalAmount: totalAmountThisMonth,
            totalFee: totalFeeThisMonth,
            totalTransactions: totalTransactionsThisMonth,
            percentChangeAmount: Math.round(percentChangeAmount),
            percentChangeFee: Math.round(percentChangeFee),
            percentChangeTransactions: Math.round(percentChangeTransactions),
        },
        lastMonthStats: {
            totalAmount: totalAmountLastMonth,
            totalFee: totalFeeLastMonth,
            totalTransactions: totalTransactionsLastMonth,
        },
    };
};

/**
 * Lấy thống kê tổng giao dịch theo ngày, tháng hiện tại và tháng trước.
 */
const getTotalTransactionStats = async (queryParams) => {
    let { day, month, year } = queryParams;
    const today = new Date();

    day = day ? parseInt(day) : today.getDate();
    month = month ? parseInt(month) : today.getMonth() + 1;
    year = year ? parseInt(year) : today.getFullYear();

    const startOfDayVN = new Date(year, month - 1, day, 0, 0, 0); // Bắt đầu ngày 00:00:00 giờ Việt Nam
    const endOfDayVN = new Date(year, month - 1, day, 23, 59, 59); // Kết thúc ngày 23:59:59 giờ Việt Nam
    const startOfDayUTC = new Date(startOfDayVN.getTime() - 7 * 60 * 60 * 1000);
    const endOfDayUTC = new Date(endOfDayVN.getTime() - 7 * 60 * 60 * 1000);

    const startOfMonth = new Date(year, month - 1, 1, 0, 0, 0);
    const endOfMonth = new Date(year, month, 1, 0, 0, 0);
    const startOfMonthUTC = new Date(
        startOfMonth.getTime() - 7 * 60 * 60 * 1000
    );
    const endOfMonthUTC = new Date(endOfMonth.getTime() - 7 * 60 * 60 * 1000);

    const lastMonth = month === 1 ? 12 : month - 1;
    const lastYear = month === 1 ? year - 1 : year;
    const startOfLastMonth = new Date(lastYear, lastMonth - 1, 1, 0, 0, 0);
    const endOfLastMonth = new Date(lastYear, lastMonth, 1, 0, 0, 0);
    const startOfLastMonthUTC = new Date(
        startOfLastMonth.getTime() - 7 * 60 * 60 * 1000
    );
    const endOfLastMonthUTC = new Date(
        endOfLastMonth.getTime() - 7 * 60 * 60 * 1000
    );

    const results = await Transaction.aggregate([
        {
            $facet: {
                today: [
                    {
                        $match: {
                            createdAt: {
                                $gte: startOfDayUTC,
                                $lt: endOfDayUTC,
                            },
                        },
                    },
                    {
                        $group: {
                            _id: "$status",
                            amount: { $sum: 1 },
                        },
                    },
                ],
                currentMonth: [
                    {
                        $match: {
                            createdAt: {
                                $gte: startOfMonthUTC,
                                $lt: endOfMonthUTC,
                            },
                        },
                    },
                    {
                        $group: {
                            _id: "$status",
                            amount: { $sum: 1 },
                        },
                    },
                ],
                lastMonth: [
                    {
                        $match: {
                            createdAt: {
                                $gte: startOfLastMonthUTC,
                                $lt: endOfLastMonthUTC,
                            },
                        },
                    },
                    {
                        $group: {
                            _id: "$status",
                            amount: { $sum: 1 },
                        },
                    },
                ],
            },
        },
    ]);

    const [stats] = results;

    const responseData = {
        today: _convertToStatusMap(stats.today || []),
        currentMonth: _convertToStatusMap(stats.currentMonth || []),
        lastMonth: _convertToStatusMap(stats.lastMonth || []),
    };

    return {
        data: responseData,
    };
};

/**
 * Lấy thống kê chi tiết theo ngày, bao gồm tổng quan và theo từng ngân hàng.
 */
const getDailyStats = async (queryParams) => {
    let { day, month, year } = queryParams;
    const today = new Date();

    // Nếu không có param, mặc định là ngày hiện tại theo giờ Việt Nam (UTC+7)
    day = day ? parseInt(day) : today.getDate();
    month = month ? parseInt(month) : today.getMonth() + 1;
    year = year ? parseInt(year) : today.getFullYear();

    // ✅ Chuyển mốc thời gian về múi giờ Việt Nam (UTC+7)
    const startOfDayVN = new Date(year, month - 1, day, 0, 0, 0); // Bắt đầu ngày 00:00:00 giờ Việt Nam
    const endOfDayVN = new Date(year, month - 1, day, 23, 59, 59); // Kết thúc ngày 23:59:59 giờ Việt Nam
    const startOfDayUTC = new Date(startOfDayVN.getTime() - 7 * 60 * 60 * 1000);
    const endOfDayUTC = new Date(endOfDayVN.getTime() - 7 * 60 * 60 * 1000);

    // ✅ Tổng tất cả giao dịch trong ngày theo giờ Việt Nam
    const totalStats = await Transaction.aggregate([
        {
            $match: {
                createdAt: { $gte: startOfDayUTC, $lt: endOfDayUTC },
                status: { $exists: true, $nin: [3, "3", 1, "1"] },
            },
        },
        {
            $group: {
                _id: null,
                totalAmount: { $sum: "$amount" },
                totalFee: { $sum: "$fee" },
                totalTransactions: { $sum: 1 },
            },
        },
    ]);

    // ✅ Thống kê theo từng ngân hàng trong ngày
    const bankStats = await Transaction.aggregate([
        {
            $match: {
                createdAt: { $gte: startOfDayUTC, $lt: endOfDayUTC },
                status: { $exists: true, $nin: [3, "3", 1, "1"] },
            },
        },
        {
            $group: {
                _id: "$bankId",
                totalAmount: { $sum: "$amount" },
                totalFee: { $sum: "$fee" },
                totalTransactions: { $sum: 1 },
            },
        },
        {
            $lookup: {
                from: "bankaccounts",
                localField: "_id",
                foreignField: "_id",
                as: "bankInfo",
            },
        },
        {
            $unwind: {
                path: "$bankInfo",
                preserveNullAndEmptyArrays: true,
            },
        },
        {
            $project: {
                _id: 0,
                bankId: "$bankInfo._id",
                bankCode: "$bankInfo.bankCode",
                bankName: "$bankInfo.bankName",
                totalAmount: 1,
                totalFee: 1,
                totalTransactions: 1,
            },
        },
    ]);

    const allBanks = await BankAccount.find({});

    const bankStatsMap = new Map();
    bankStats.forEach((stat) => {
        if (!stat.bankId) return;
        bankStatsMap.set(stat.bankId.toString(), stat);
    });

    allBanks.forEach((bank) => {
        const key = bank._id.toString();
        if (!bankStatsMap.has(key)) {
            bankStats.push({
                bankId: bank._id,
                bankCode: bank.bankCode || "",
                bankName: bank.bankName || "",
                totalAmount: 0,
                totalFee: 0,
                totalTransactions: 0,
            });
        }
    });
    return {
        day,
        month,
        year,
        totalStats: totalStats[0] || {
            totalAmount: 0,
            totalFee: 0,
            totalTransactions: 0,
        },
        bankStats,
    };
};

/**
 * Lấy tổng số dư của hệ thống và phân loại theo ngân hàng.
 */
const getSystemBalance = async () => {
    const totalAmount = await BoxTransaction.aggregate([
        {
            $match: { amount: { $gt: 0 } }, // Lọc các box có amount > 0
        },
        {
            $group: {
                _id: null, // Gom tất cả thành một nhóm
                totalAmount: { $sum: "$amount" }, // Tính tổng amount
            },
        },
    ]);

    const boxes = await BoxTransaction.find({ amount: { $gt: 0 } });

    const updatedBoxes = await Promise.all(
        boxes.map(async (box) => {
            const transaction = await Transaction.findOne({
                boxId: box._id,
                status: { $in: [6, 7, 8] },
            })
                .sort({ createdAt: -1 })
                .populate([
                    {
                        path: "bankId",
                        select: "bankName bankCode bankAccount bankAccountName binBank",
                    },
                ]);

            return {
                _id: box._id,
                bankId: transaction ? transaction.bankId._id.toString() : null,
                bankName: transaction ? transaction.bankId.bankName : null,
                amount: box.amount,
            };
        })
    );

    // Nhóm và tính tổng amount theo bankId, đồng thời lưu cả bankName
    const amountByBank = updatedBoxes.reduce((acc, box) => {
        if (box.bankId) {
            const bankIdStr = box.bankId.toString();
            if (!acc[bankIdStr]) {
                acc[bankIdStr] = {
                    bankId: bankIdStr,
                    bankName: box.bankName,
                    totalAmount: 0,
                };
            }
            acc[bankIdStr].totalAmount += box.amount;
        }
        return acc;
    }, {});

    // Chuyển object về mảng để dễ đọc
    const resultArray = Object.values(amountByBank);
    return {
        data: resultArray,
        total: totalAmount[0]?.totalAmount || 0,
    };
};

/**
 * Lấy thống kê theo tháng của một nhân viên cụ thể.
 */
// const getStaffMonthlyStats = async (queryParams, requestingUser) => {
//     let { staffId, month, year } = queryParams;
//     const user = await Staff.findById(requestingUser.id).lean();
//     if (requestingUser.id !== staffId && !user.is_admin) {
//         throw new ApiError(
//             403,
//             "Không đủ quyền xem thống kê của nhân viên khác."
//         );
//     }
//     const staffObjectId = new mongoose.Types.ObjectId(staffId);

//     const today = new Date();

//     const vietnamOffset = 7 * 60 * 60 * 1000; // 7 giờ tính bằng mili giây
//     const todayVietnam = new Date(today.getTime() + vietnamOffset);

//     // Nếu không có param, mặc định là tháng hiện tại
//     month = month ? parseInt(month) : todayVietnam.getMonth() + 1;
//     year = year ? parseInt(year) : todayVietnam.getFullYear();

//     // Tính startOfMonth và endOfMonth theo giờ local (không cần trừ thêm)
//     const startOfMonth = new Date(year, month - 1, 1, 0, 0, 0);
//     const endOfMonth = new Date(year, month, 1, 0, 0, 0);
//     const startOfMonthUTC = new Date(startOfMonth.getTime() - vietnamOffset);
//     const endOfMonthUTC = new Date(endOfMonth.getTime() - vietnamOffset);

//     // Tháng trước
//     const lastMonth = month === 1 ? 12 : month - 1;
//     const lastYear = month === 1 ? year - 1 : year;
//     const startOfLastMonth = new Date(lastYear, lastMonth - 1, 1, 0, 0, 0);
//     const endOfLastMonth = new Date(lastYear, lastMonth, 1, 0, 0, 0);
//     const startOfLastMonthUTC = new Date(
//         startOfLastMonth.getTime() - vietnamOffset
//     );
//     const endOfLastMonthUTC = new Date(
//         endOfLastMonth.getTime() - vietnamOffset
//     );

//     // Tính số ngày đã qua trong tháng
//     let daysPassedThisMonth;
//     if (
//         month === todayVietnam.getMonth() + 1 &&
//         year === todayVietnam.getFullYear()
//     ) {
//         daysPassedThisMonth = todayVietnam.getDate(); // Đã đúng giờ Việt Nam
//     } else {
//         daysPassedThisMonth = new Date(year, month, 0).getDate(); // Tổng ngày trong tháng
//     }

//     const daysInLastMonth = new Date(lastYear, lastMonth, 0).getDate();

//     // 🔹 Thống kê tháng hiện tại
//     const currentMonthStats = await Transaction.aggregate([
//         {
//             $match: {
//                 staffId: staffObjectId,
//                 createdAt: { $gte: startOfMonthUTC, $lt: endOfMonthUTC },
//                 status: { $exists: true, $nin: [3, "3", 1, "1"] },
//             },
//         },
//         {
//             $group: {
//                 _id: null,
//                 totalAmount: { $sum: "$amount" },
//                 totalFee: { $sum: "$fee" },
//                 totalTransactions: { $sum: 1 },
//             },
//         },
//     ]);

//     // 🔹 Thống kê tháng trước
//     const lastMonthStats = await Transaction.aggregate([
//         {
//             $match: {
//                 staffId: staffObjectId,
//                 createdAt: {
//                     $gte: startOfLastMonthUTC,
//                     $lt: endOfLastMonthUTC,
//                 },
//                 status: { $exists: true, $nin: [3, "3", 1, "1"] },
//             },
//         },
//         {
//             $group: {
//                 _id: null,
//                 totalAmount: { $sum: "$amount" },
//                 totalFee: { $sum: "$fee" },
//                 totalTransactions: { $sum: 1 },
//             },
//         },
//     ]);

//     // 🔹 Thống kê theo ngày
//     const dailyStats = await Transaction.aggregate([
//         {
//             $addFields: {
//                 createdAtVN: {
//                     $dateAdd: {
//                         startDate: "$createdAt",
//                         unit: "hour",
//                         amount: 7, // Chuyển từ UTC sang UTC+7
//                     },
//                 },
//             },
//         },
//         {
//             $match: {
//                 staffId: staffObjectId,
//                 createdAtVN: { $gte: startOfMonth, $lt: endOfMonth },
//                 status: { $exists: true, $nin: [3, "3", 1, "1"] },
//             },
//         },
//         {
//             $group: {
//                 _id: { $dayOfMonth: "$createdAtVN" }, // Lấy ngày theo giờ Việt Nam
//                 totalAmount: { $sum: "$amount" },
//                 totalFee: { $sum: "$fee" },
//                 totalTransactions: { $sum: 1 },
//             },
//         },
//         { $sort: { _id: 1 } },
//     ]);

//     const billStats = await Bill.aggregate([
//         {
//             $addFields: {
//                 createdAtVN: {
//                     $dateAdd: {
//                         startDate: "$createdAt",
//                         unit: "hour",
//                         amount: 7, // Chuyển từ UTC sang UTC+7
//                     },
//                 },
//             },
//         },
//         {
//             $match: {
//                 staffId: staffObjectId,
//                 createdAtVN: { $gte: startOfMonth, $lt: endOfMonth },
//                 status: { $exists: true, $nin: [3, "3", 1, "1"] },
//             },
//         },
//         {
//             $group: {
//                 _id: { $dayOfMonth: "$createdAtVN" }, // Lấy ngày theo giờ Việt Nam
//                 totalBillAmount: { $sum: "$amount" },
//                 totalBill: { $sum: 1 },
//             },
//         },
//         { $sort: { _id: 1 } },
//     ]);

//     const dailyStatsMap = new Map(dailyStats.map((item) => [item._id, item]));
//     const billStatsMap = new Map(billStats.map((item) => [item._id, item]));

//     const allDays = new Set([...dailyStatsMap.keys(), ...billStatsMap.keys()]);
//     const mergedStats = [];

//     for (const day of allDays) {
//         mergedStats.push({
//             day,
//             totalAmount: dailyStatsMap.get(day)?.totalAmount || 0,
//             totalFee: dailyStatsMap.get(day)?.totalFee || 0,
//             totalTransactions: dailyStatsMap.get(day)?.totalTransactions || 0,
//             totalBillAmount: billStatsMap.get(day)?.totalBillAmount || 0,
//             totalBill: billStatsMap.get(day)?.totalBill || 0,
//         });
//     }

//     mergedStats.sort((a, b) => a.day - b.day);

//     // Lấy dữ liệu của tháng này và tháng trước
//     const totalAmountThisMonth = currentMonthStats[0]?.totalAmount || 0;
//     const totalAmountLastMonth = lastMonthStats[0]?.totalAmount || 0;

//     const totalFeeThisMonth = currentMonthStats[0]?.totalFee || 0;
//     const totalFeeLastMonth = lastMonthStats[0]?.totalFee || 0;

//     const totalTransactionsThisMonth =
//         currentMonthStats[0]?.totalTransactions || 0;
//     const totalTransactionsLastMonth =
//         lastMonthStats[0]?.totalTransactions || 0;

//     // 🔹 Tính trung bình mỗi ngày
//     const avgPerDayAmountThisMonth = totalAmountThisMonth / daysPassedThisMonth;
//     const avgPerDayAmountLastMonth = totalAmountLastMonth / daysInLastMonth;

//     const avgPerDayFeeThisMonth = totalFeeThisMonth / daysPassedThisMonth;
//     const avgPerDayFeeLastMonth = totalFeeLastMonth / daysInLastMonth;

//     const avgPerDayTransactionsThisMonth =
//         totalTransactionsThisMonth / daysPassedThisMonth;
//     const avgPerDayTransactionsLastMonth =
//         totalTransactionsLastMonth / daysInLastMonth;

//     // 🔹 Tính phần trăm thay đổi
//     const percentChangeAmount =
//         avgPerDayAmountLastMonth !== 0
//             ? ((avgPerDayAmountThisMonth - avgPerDayAmountLastMonth) /
//                   avgPerDayAmountLastMonth) *
//               100
//             : 0;

//     const percentChangeFee =
//         avgPerDayFeeLastMonth !== 0
//             ? ((avgPerDayFeeThisMonth - avgPerDayFeeLastMonth) /
//                   avgPerDayFeeLastMonth) *
//               100
//             : 0;

//     const percentChangeTransactions =
//         avgPerDayTransactionsLastMonth !== 0
//             ? ((avgPerDayTransactionsThisMonth -
//                   avgPerDayTransactionsLastMonth) /
//                   avgPerDayTransactionsLastMonth) *
//               100
//             : 0;

//     const staffInfo = await Staff.findById(staffId)
//         .select(
//             "name_staff email uid_facebook avatar is_admin permission_bank roles phone_staff bankaccount"
//         )
//         .populate([
//             {
//                 path: "bankaccount",
//                 select: "bankId stk",
//                 populate: {
//                     path: "bankId",
//                     select: "bankName bankCode bankAccount bankAccountName binBank",
//                 },
//             },
//         ]);

//     if (!staffInfo) {
//         return res.status(404).json({ message: "Nhân viên không tồn tại" });
//     }
//     return {
//         staff: staffInfo,
//         month,
//         year,
//         totalStats: {
//             totalAmount: totalAmountThisMonth,
//             totalFee: totalFeeThisMonth,
//             totalTransactions: totalTransactionsThisMonth,
//             percentChangeAmount: Math.round(percentChangeAmount),
//             percentChangeFee: Math.round(percentChangeFee),
//             percentChangeTransactions: Math.round(percentChangeTransactions),
//         },
//         lastMonthStats: {
//             totalAmount: totalAmountLastMonth,
//             totalFee: totalFeeLastMonth,
//             totalTransactions: totalTransactionsLastMonth,
//         },
//         dailyStats: mergedStats,
//     };
// };

const getStaffMonthlyStats = async (queryParams, requestingUser) => {
    let { staffId, month, year } = queryParams;

    // ===== AUTH (giữ nguyên) =====
    const user = await Staff.findById(requestingUser.id).lean();
    if (requestingUser.id !== staffId && !user.is_admin) {
        throw new ApiError(403, "Không đủ quyền xem thống kê của nhân viên khác.");
    }

    const today = new Date();
    const vietnamOffset = 7 * 60 * 60 * 1000;
    const todayVietnam = new Date(today.getTime() + vietnamOffset);

    month = month ? parseInt(month) : todayVietnam.getMonth() + 1;
    year = year ? parseInt(year) : todayVietnam.getFullYear();

    // ===== 1️⃣ LẤY CACHE =====
    const cachedStat = await StaffMonthlyStatModel.findOne({
        staffId,
        month,
        year,
    }).lean();

    // ===== STAFF INFO (giữ nguyên populate) =====
    const staffInfo = await Staff.findById(staffId)
        .select(
            "name_staff email uid_facebook avatar is_admin permission_bank roles phone_staff bankaccount"
        )
        .populate([
            {
                path: "bankaccount",
                select: "bankId stk",
                populate: {
                    path: "bankId",
                    select: "bankName bankCode bankAccount bankAccountName binBank",
                },
            },
        ]);

    if (!staffInfo) {
        throw new ApiError(404, "Nhân viên không tồn tại");
    }

    // ===== 2️⃣ NẾU CÓ CACHE → TRẢ ĐÚNG FORMAT CŨ =====
    if (cachedStat) {
        return {
            staff: staffInfo,
            month,
            year,
            totalStats: cachedStat.totalStats,
            lastMonthStats: cachedStat.lastMonthStats,
            dailyStats: cachedStat.dailyStats,
        };
    }

    // ===== 3️⃣ FALLBACK: CHƯA CÓ CACHE → TÍNH REALTIME (GỌI LẠI SERVICE CŨ) =====
    // ⚠️ đoạn này bạn có thể:
    // - copy nguyên logic cũ
    // - hoặc gọi calculateStaffMonthlyStats(staffId, month, year)

    const realtimeData = await calculateStaffMonthlyStats(staffId, month, year);

    // 👉 optional: ghi cache luôn để request sau nhanh
    await StaffMonthlyStatModel.findOneAndUpdate(
        { staffId, month, year },
        realtimeData,
        { upsert: true }
    );

    return {
        staff: staffInfo,
        month,
        year,
        totalStats: realtimeData.totalStats,
        lastMonthStats: realtimeData.lastMonthStats,
        dailyStats: realtimeData.dailyStats,
    };
};

const getStaffDailyBankStats = async (queryParams, requestingUser) => {
    let { staffId, day, month, year } = queryParams;
    const user = await Staff.findById(requestingUser.id);
    if (requestingUser.id !== staffId && user.is_admin === 0) {
        throw new ApiError(
            403,
            "Không đủ quyền xem thống kê của nhân viên khác."
        );
    }
    const staffObjectId = new mongoose.Types.ObjectId(staffId);

    const today = new Date();

    // Nếu không có param, mặc định là ngày hiện tại theo giờ Việt Nam (UTC+7)
    day = day ? parseInt(day) : today.getDate();
    month = month ? parseInt(month) : today.getMonth() + 1;
    year = year ? parseInt(year) : today.getFullYear();

    // ✅ Xác định khoảng thời gian từ 00:00:00 đến 23:59:59 theo giờ Việt Nam
    const startOfDayVN = new Date(year, month - 1, day, 0, 0, 0);
    const endOfDayVN = new Date(year, month - 1, day, 23, 59, 59);
    const startOfDayUTC = new Date(startOfDayVN.getTime() - 7 * 60 * 60 * 1000);
    const endOfDayUTC = new Date(endOfDayVN.getTime() - 7 * 60 * 60 * 1000);
    // 🔹 **Tổng tất cả giao dịch trong ngày của nhân viên**
    const totalStats = await Transaction.aggregate([
        {
            $match: {
                staffId: staffObjectId,
                createdAt: { $gte: startOfDayUTC, $lt: endOfDayUTC },
                status: { $exists: true, $nin: [3, "3", 1, "1"] },
            },
        },
        {
            $group: {
                _id: null,
                totalAmount: { $sum: "$amount" },
                totalFee: { $sum: "$fee" },
                totalTransactions: { $sum: 1 },
            },
        },
    ]);

    // 🔹 **Thống kê giao dịch của nhân viên theo ngân hàng trong ngày**
    const bankStats = await Transaction.aggregate([
        {
            $match: {
                staffId: staffObjectId,
                createdAt: { $gte: startOfDayUTC, $lt: endOfDayUTC },
                status: { $exists: true, $nin: [3, "3", 1, "1"] },
            },
        },
        {
            $group: {
                _id: "$bankId",
                totalAmount: { $sum: "$amount" },
                totalFee: { $sum: "$fee" },
                totalTransactions: { $sum: 1 },
            },
        },
        {
            $lookup: {
                from: "bankaccounts",
                localField: "_id",
                foreignField: "_id",
                as: "bankInfo",
            },
        },
        {
            $unwind: {
                path: "$bankInfo",
                preserveNullAndEmptyArrays: true,
            },
        },
        {
            $project: {
                _id: 0,
                bankId: "$bankInfo._id",
                bankCode: "$bankInfo.bankCode",
                bankName: "$bankInfo.bankName",
                totalAmount: 1,
                totalFee: 1,
                totalTransactions: 1,
            },
        },
    ]);

    // 🔹 **Lấy danh sách tất cả ngân hàng** để hiển thị ngân hàng không có giao dịch
    const allBanks = await BankAccount.find({});
    const bankStatsMap = new Map();
    bankStats.forEach((stat) => {
        if (!stat.bankId) return;
        bankStatsMap.set(stat.bankId.toString(), stat);
    });

    allBanks.forEach((bank) => {
        const key = bank._id.toString();
        if (!bankStatsMap.has(key)) {
            bankStats.push({
                bankId: bank._id,
                bankCode: bank.bankCode || "",
                bankName: bank.bankName || "",
                totalAmount: 0,
                totalFee: 0,
                totalTransactions: 0,
            });
        }
    });

    // ✅ **Lấy thông tin nhân viên**
    const staffInfo = await Staff.findById(staffId).select(
        "name_staff email uid_facebook avatar is_admin permission_bank roles phone_staff"
    );

    if (!staffInfo) {
        throw new ApiError(404, "Nhân viên không tồn tại");
    }

    return {
        staff: staffInfo,
        day,
        month,
        year,
        totalStats: totalStats[0] || {
            totalAmount: 0,
            totalFee: 0,
            totalTransactions: 0,
        },
        bankStats,
    };
};

/**
 * Lấy thống kê trạng thái giao dịch của nhân viên.
 */
const getStaffTransactionStats = async (queryParams, requestingUser) => {
    let { staffId, day, month, year } = queryParams;

    const user = await Staff.findById(requestingUser.id);
    if (requestingUser.id !== staffId && user.is_admin === 0)
        throw new ApiError(
            403,
            "Không đủ quyền xem thống kê của nhân viên khác."
        );

    const staffObjectId = new mongoose.Types.ObjectId(staffId);

    const today = new Date();

    // Nếu không có param, mặc định là ngày hiện tại theo giờ Việt Nam (UTC+7)
    day = day ? parseInt(day) : today.getDate();
    month = month ? parseInt(month) : today.getMonth() + 1;
    year = year ? parseInt(year) : today.getFullYear();

    // ✅ Xác định khoảng thời gian từ 00:00:00 đến 23:59:59 theo giờ Việt Nam
    const startOfDayVN = new Date(year, month - 1, day, 0, 0, 0);
    const endOfDayVN = new Date(year, month - 1, day, 23, 59, 59);
    const startOfDayUTC = new Date(startOfDayVN.getTime() - 7 * 60 * 60 * 1000);
    const endOfDayUTC = new Date(endOfDayVN.getTime() - 7 * 60 * 60 * 1000);

    const startOfMonth = new Date(year, month - 1, 1, 0, 0, 0);
    const endOfMonth = new Date(year, month, 1, 0, 0, 0);
    const startOfMonthUTC = new Date(
        startOfMonth.getTime() - 7 * 60 * 60 * 1000
    );
    const endOfMonthUTC = new Date(endOfMonth.getTime() - 7 * 60 * 60 * 1000);

    const lastMonth = month === 1 ? 12 : month - 1;
    const lastYear = month === 1 ? year - 1 : year;
    const startOfLastMonth = new Date(lastYear, lastMonth - 1, 1, 0, 0, 0);
    const endOfLastMonth = new Date(lastYear, lastMonth, 1, 0, 0, 0);
    const startOfLastMonthUTC = new Date(
        startOfLastMonth.getTime() - 7 * 60 * 60 * 1000
    );
    const endOfLastMonthUTC = new Date(
        endOfLastMonth.getTime() - 7 * 60 * 60 * 1000
    );

    // Tạo object match chung cho staffId (nếu có)
    // Nếu không có staffId, thì không lọc staffId (tức là lấy tất cả)
    const staffMatch = { staffId: staffObjectId };

    // Sử dụng \$facet để gom 3 truy vấn trong 1 pipeline
    const results = await Transaction.aggregate([
        {
            $facet: {
                today: [
                    {
                        $match: {
                            ...staffMatch,
                            createdAt: {
                                $gte: startOfDayUTC,
                                $lt: endOfDayUTC,
                            },
                        },
                    },
                    {
                        $group: {
                            _id: "$status",
                            amount: { $sum: 1 },
                        },
                    },
                ],
                currentMonth: [
                    {
                        $match: {
                            ...staffMatch,
                            createdAt: {
                                $gte: startOfMonthUTC,
                                $lt: endOfMonthUTC,
                            },
                        },
                    },
                    {
                        $group: {
                            _id: "$status",
                            amount: { $sum: 1 },
                        },
                    },
                ],
                lastMonth: [
                    {
                        $match: {
                            ...staffMatch,
                            createdAt: {
                                $gte: startOfLastMonthUTC,
                                $lt: endOfLastMonthUTC,
                            },
                        },
                    },
                    {
                        $group: {
                            _id: "$status",
                            amount: { $sum: 1 },
                        },
                    },
                ],
            },
        },
    ]);

    const [stats] = results;

    const transationBonus = await Transaction.aggregate([
        {
            $match: {
                staffId: staffObjectId,
                status: { $in: [2, 6, 7] },
                createdAt: { $gte: startOfMonthUTC, $lte: endOfMonthUTC },
            },
        },
        {
            $group: {
                _id: null,
                totalBonus: { $sum: "$bonus" },
            },
        },
    ]);

    const billBonus = await Bill.aggregate([
        {
            $match: {
                staffId: staffObjectId,
                status: 2,
                createdAt: { $gte: startOfMonthUTC, $lte: endOfMonthUTC },
            },
        },
        {
            $group: {
                _id: null,
                totalBonus: { $sum: "$bonus" },
            },
        },
    ]);

    const lastTransationBonus = await Transaction.aggregate([
        {
            $match: {
                staffId: staffObjectId,
                status: { $in: [2, 6, 7] },
                createdAt: {
                    $gte: startOfLastMonthUTC,
                    $lte: endOfLastMonthUTC,
                },
            },
        },
        {
            $group: {
                _id: null,
                totalBonus: { $sum: "$bonus" },
            },
        },
    ]);

    const lastBillBonus = await Bill.aggregate([
        {
            $match: {
                staffId: staffObjectId,
                status: 2,
                createdAt: {
                    $gte: startOfLastMonthUTC,
                    $lte: endOfLastMonthUTC,
                },
            },
        },
        {
            $group: {
                _id: null,
                totalBonus: { $sum: "$bonus" },
            },
        },
    ]);

    const responseData = {
        today: _convertToStatusMap(stats.today || []),
        currentMonth: _convertToStatusMap(stats.currentMonth || []),
        lastMonth: _convertToStatusMap(stats.lastMonth || []),
        bonus: [
            {
                name: "GDTG",
                value:
                    transationBonus.length > 0
                        ? transationBonus[0].totalBonus
                        : 0,
            },
            {
                name: "Thanh khoản",
                value: billBonus.length > 0 ? billBonus[0].totalBonus : 0,
            },
        ],
        lastBonus: [
            {
                name: "GDTG",
                value:
                    lastTransationBonus.length > 0
                        ? lastTransationBonus[0].totalBonus
                        : 0,
            },
            {
                name: "Thanh khoản",
                value:
                    lastBillBonus.length > 0 ? lastBillBonus[0].totalBonus : 0,
            },
        ],
    };
    return {
        data: responseData,
    };
};

/**
 * Lấy thống kê về Bill.
 */
const getStatisticBill = async (queryParams) => {
    let { day, month, year } = queryParams;
    const today = new Date();

    day = day ? parseInt(day) : today.getDate();
    month = month ? parseInt(month) : today.getMonth() + 1;
    year = year ? parseInt(year) : today.getFullYear();

    const startOfDayVN = new Date(year, month - 1, day, 0, 0, 0);
    const endOfDayVN = new Date(year, month - 1, day, 23, 59, 59);
    const startOfDayUTC = new Date(startOfDayVN.getTime() - 7 * 60 * 60 * 1000);
    const endOfDayUTC = new Date(endOfDayVN.getTime() - 7 * 60 * 60 * 1000);
    const startOfMonth = new Date(year, month - 1, 1, 0, 0, 0);
    const endOfMonth = new Date(year, month, 1, 0, 0, 0);
    const startOfMonthUTC = new Date(
        startOfMonth.getTime() - 7 * 60 * 60 * 1000
    );
    const endOfMonthUTC = new Date(endOfMonth.getTime() - 7 * 60 * 60 * 1000);

    // ✅ Xác định tháng trước
    const lastMonth = month === 1 ? 12 : month - 1;
    const lastYear = month === 1 ? year - 1 : year;
    const startOfLastMonth = new Date(lastYear, lastMonth - 1, 1, 0, 0, 0);
    const endOfLastMonth = new Date(lastYear, lastMonth, 1, 0, 0, 0);

    const startOfLastMonthUTC = new Date(
        startOfLastMonth.getTime() - 7 * 60 * 60 * 1000
    );
    const endOfLastMonthUTC = new Date(
        endOfLastMonth.getTime() - 7 * 60 * 60 * 1000
    );

    const [
        totalBillToday,
        totalBillMonth,
        totalBillLastMonth,
        countBillToday,
        countBillMonth,
        countBillLastMonth,
        transactionDiffToday,
        transactionDiffMonth,
        transactionDiffLastMonth,
    ] = await Promise.all([
        _billTotal(startOfDayUTC, endOfDayUTC),
        _billTotal(startOfMonthUTC, endOfMonthUTC),
        _billTotal(startOfLastMonthUTC, endOfLastMonthUTC),
        _countBills(startOfDayUTC, endOfDayUTC),
        _countBills(startOfMonthUTC, endOfMonthUTC),
        _countBills(startOfLastMonthUTC, endOfLastMonthUTC),
        _transactionTotal(startOfDayUTC, endOfDayUTC),
        _transactionTotal(startOfMonthUTC, endOfMonthUTC),
        _transactionTotal(startOfLastMonthUTC, endOfLastMonthUTC),
    ]);

    return {
        date: `${day}-${month}-${year}`,
        totalBillToday: totalBillToday[0] ? totalBillToday[0].total : 0,
        totalBillMonth: totalBillMonth[0] ? totalBillMonth[0].total : 0,
        totalBillLastMonth: totalBillLastMonth[0]
            ? totalBillLastMonth[0].total
            : 0,
        countBillToday,
        countBillMonth,
        countBillLastMonth,
        transactionDiffToday,
        transactionDiffMonth,
        transactionDiffLastMonth,
    };
};

/**
 * Lấy thống kê theo giờ trong ngày.
 */
const getHourlyStats = async (queryParams) => {
    let { day, month, year } = queryParams;
    const today = new Date();

    day = day ? parseInt(day) : today.getDate();
    month = month ? parseInt(month) : today.getMonth() + 1;
    year = year ? parseInt(year) : today.getFullYear();

    const startOfDayVN = new Date(year, month - 1, day, 0, 0, 0);
    const endOfDayVN = new Date(year, month - 1, day, 23, 59, 59);
    const startOfDayUTC = new Date(startOfDayVN.getTime() - 7 * 60 * 60 * 1000);
    const endOfDayUTC = new Date(endOfDayVN.getTime() - 7 * 60 * 60 * 1000);

    const hourlyStats = await Transaction.aggregate([
        {
            $match: {
                createdAt: { $gte: startOfDayUTC, $lt: endOfDayUTC },
                status: { $exists: true, $nin: [3, "3", 1, "1"] },
            },
        },
        {
            $group: {
                _id: { $hour: "$createdAt" },
                totalAmount: { $sum: "$amount" },
                totalFee: { $sum: "$fee" },
                totalTransactions: { $sum: 1 },
            },
        },
        { $sort: { _id: 1 } },
    ]);

    const hourlyStatsVN = hourlyStats.map((stat) => ({
        ...stat,
        hourVN: (stat._id + 7) % 24,
    }));

    const billStats = await Bill.aggregate([
        {
            $match: {
                createdAt: { $gte: startOfDayUTC, $lt: endOfDayUTC },
                status: { $exists: true, $nin: [3, "3", 1, "1"] },
            },
        },
        {
            $group: {
                _id: { $hour: "$createdAt" },
                totalBillAmount: { $sum: "$amount" },
                totalBill: { $sum: 1 },
            },
        },
        { $sort: { _id: 1 } },
    ]);

    const hourlyBllStats = billStats.map((stat) => ({
        ...stat,
        hourVN: (stat._id + 7) % 24,
    }));

    const dailyStatsMap = new Map(
        hourlyStatsVN.map((item) => [item.hourVN, item])
    );
    const billStatsMap = new Map(
        hourlyBllStats.map((item) => [item.hourVN, item])
    );

    const allHours = new Set([...dailyStatsMap.keys(), ...billStatsMap.keys()]);
    const mergedStats = [];

    for (const hour of allHours) {
        mergedStats.push({
            hour,
            totalAmount: dailyStatsMap.get(hour)?.totalAmount || 0,
            totalFee: dailyStatsMap.get(hour)?.totalFee || 0,
            totalTransactions: dailyStatsMap.get(hour)?.totalTransactions || 0,
            totalBillAmount: billStatsMap.get(hour)?.totalBillAmount || 0,
            totalBill: billStatsMap.get(hour)?.totalBill || 0,
        });
    }

    mergedStats.sort((a, b) => a.hour - b.hour);
    return { mergedStats };
};

/**
 * Lấy thống kê theo ngày trong tháng (cho biểu đồ).
 */
const getDailyChartStats = async (queryParams) => {
    let { month, year } = queryParams;
    const today = new Date();

    month = month ? parseInt(month) : today.getMonth() + 1;
    year = year ? parseInt(year) : today.getFullYear();

    const startOfMonth = new Date(year, month - 1, 1, 0, 0, 0);
    const endOfMonth = new Date(year, month, 1, 0, 0, 0);

    const dailyStats = await Transaction.aggregate([
        {
            $addFields: {
                createdAtVN: {
                    $dateAdd: {
                        startDate: "$createdAt",
                        unit: "hour",
                        amount: 7,
                    },
                },
            },
        },
        {
            $match: {
                createdAtVN: { $gte: startOfMonth, $lt: endOfMonth },
                status: { $exists: true, $nin: [3, "3", 1, "1"] },
            },
        },
        {
            $group: {
                _id: { $dayOfMonth: "$createdAtVN" }, // Lấy ngày theo giờ Việt Nam
                totalAmount: { $sum: "$amount" },
                totalFee: { $sum: "$fee" },
                totalTransactions: { $sum: 1 },
            },
        },
        { $sort: { _id: 1 } },
    ]);

    const billStats = await Bill.aggregate([
        {
            $addFields: {
                createdAtVN: {
                    $dateAdd: {
                        startDate: "$createdAt",
                        unit: "hour",
                        amount: 7,
                    },
                },
            },
        },
        {
            $match: {
                createdAtVN: { $gte: startOfMonth, $lt: endOfMonth },
                status: { $exists: true, $nin: [3, "3", 1, "1"] },
            },
        },
        {
            $group: {
                _id: { $dayOfMonth: "$createdAtVN" },
                totalBillAmount: { $sum: "$amount" },
                totalBill: { $sum: 1 },
            },
        },
        { $sort: { _id: 1 } },
    ]);

    const dailyStatsMap = new Map(dailyStats.map((item) => [item._id, item]));
    const billStatsMap = new Map(billStats.map((item) => [item._id, item]));

    const allDays = new Set([...dailyStatsMap.keys(), ...billStatsMap.keys()]);
    const mergedStats = [];

    for (const day of allDays) {
        mergedStats.push({
            day,
            totalAmount: dailyStatsMap.get(day)?.totalAmount || 0,
            totalFee: dailyStatsMap.get(day)?.totalFee || 0,
            totalTransactions: dailyStatsMap.get(day)?.totalTransactions || 0,
            totalBillAmount: billStatsMap.get(day)?.totalBillAmount || 0,
            totalBill: billStatsMap.get(day)?.totalBill || 0,
        });
    }

    mergedStats.sort((a, b) => a.day - b.day);
    return { mergedStats };
};

/**
 * Lấy thống kê theo tháng trong năm (cho biểu đồ).
 */
const getMonthlyChartStats = async (queryParams) => {
    let { year } = queryParams;
    const today = new Date();

    year = year ? parseInt(year) : today.getFullYear();

    const startOfYearUTC = new Date(Date.UTC(year, 0, 1));
    const endOfYearUTC = new Date(Date.UTC(year, 11, 31, 23, 59, 59));

    const monthlyStats = await Transaction.aggregate([
        {
            $addFields: {
                createdAtVN: {
                    $dateAdd: {
                        startDate: "$createdAt",
                        unit: "hour",
                        amount: 7,
                    },
                },
            },
        },
        {
            $match: {
                createdAtVN: { $gte: startOfYearUTC, $lt: endOfYearUTC },
                status: { $exists: true, $nin: [3, "3", 1, "1"] },
            },
        },
        {
            $group: {
                _id: { $month: "$createdAtVN" },
                totalAmount: { $sum: "$amount" },
                totalFee: { $sum: "$fee" },
                totalTransactions: { $sum: 1 },
            },
        },
        { $sort: { _id: 1 } },
    ]);

    const billStats = await Bill.aggregate([
        {
            $addFields: {
                createdAtVN: {
                    $dateAdd: {
                        startDate: "$createdAt",
                        unit: "hour",
                        amount: 7,
                    },
                },
            },
        },
        {
            $match: {
                createdAtVN: { $gte: startOfYearUTC, $lt: endOfYearUTC },
                status: { $exists: true, $nin: [3, "3", 1, "1"] },
            },
        },
        {
            $group: {
                _id: { $month: "$createdAtVN" },
                totalBillAmount: { $sum: "$amount" },
                totalBill: { $sum: 1 },
            },
        },
        { $sort: { _id: 1 } },
    ]);

    const monthlyStatsMap = new Map(
        monthlyStats.map((item) => [item._id, item])
    );
    const billStatsMap = new Map(billStats.map((item) => [item._id, item]));

    const allMonths = new Set([
        ...monthlyStatsMap.keys(),
        ...billStatsMap.keys(),
    ]);
    const mergedStats = [];

    for (const month of allMonths) {
        mergedStats.push({
            month,
            totalAmount: monthlyStatsMap.get(month)?.totalAmount || 0,
            totalFee: monthlyStatsMap.get(month)?.totalFee || 0,
            totalTransactions:
                monthlyStatsMap.get(month)?.totalTransactions || 0,
            totalBillAmount: billStatsMap.get(month)?.totalBillAmount || 0,
            totalBill: billStatsMap.get(month)?.totalBill || 0,
        });
    }

    mergedStats.sort((a, b) => a.month - b.month);
    return { mergedStats };
};

/**
 * Lấy thống kê theo năm (cho biểu đồ).
 */
const getYearlyStats = async (queryParams) => {
    let { year } = queryParams;
    const today = new Date();
    year = year ? parseInt(year) : today.getFullYear();

    const startOfRangeUTC = new Date(Date.UTC(year - 5, 0, 1));
    const endOfRangeUTC = new Date(Date.UTC(year + 5, 11, 31, 23, 59, 59));

    const yearlyStats = await Transaction.aggregate([
        {
            $addFields: {
                createdAtVN: {
                    $dateAdd: {
                        startDate: "$createdAt",
                        unit: "hour",
                        amount: 7,
                    },
                },
            },
        },
        {
            $match: {
                createdAtVN: { $gte: startOfRangeUTC, $lt: endOfRangeUTC },
                status: { $exists: true, $nin: [3, "3", 1, "1"] },
            },
        },
        {
            $group: {
                _id: { $year: "$createdAtVN" },
                totalAmount: { $sum: "$amount" },
                totalFee: { $sum: "$fee" },
                totalTransactions: { $sum: 1 },
            },
        },
        { $sort: { _id: 1 } },
    ]);

    const billStats = await Bill.aggregate([
        {
            $addFields: {
                createdAtVN: {
                    $dateAdd: {
                        startDate: "$createdAt",
                        unit: "hour",
                        amount: 7,
                    },
                },
            },
        },
        {
            $match: {
                createdAtVN: { $gte: startOfRangeUTC, $lt: endOfRangeUTC },
                status: { $exists: true, $nin: [3, "3", 1, "1"] },
            },
        },
        {
            $group: {
                _id: { $year: "$createdAtVN" },
                totalBillAmount: { $sum: "$amount" },
                totalBill: { $sum: 1 },
            },
        },
        { $sort: { _id: 1 } },
    ]);

    const yearlyStatsMap = new Map(yearlyStats.map((item) => [item._id, item]));
    const billStatsMap = new Map(billStats.map((item) => [item._id, item]));

    const allYears = new Set([
        ...yearlyStatsMap.keys(),
        ...billStatsMap.keys(),
    ]);
    const mergedStats = [];

    for (const year of allYears) {
        mergedStats.push({
            year,
            totalAmount: yearlyStatsMap.get(year)?.totalAmount || 0,
            totalFee: yearlyStatsMap.get(year)?.totalFee || 0,
            totalTransactions: yearlyStatsMap.get(year)?.totalTransactions || 0,
            totalBillAmount: billStatsMap.get(year)?.totalBillAmount || 0,
            totalBill: billStatsMap.get(year)?.totalBill || 0,
        });
    }

    mergedStats.sort((a, b) => a.year - b.year);
    return { mergedStats };
};

/**
 * Lấy tổng số dư của hệ thống và phân loại theo ngân hàng.
 * @returns {Promise<{data: object[], total: number}>}
 */
const listActiveBoxAmountByBank = async () => {
    const totalAmount = await BoxTransaction.aggregate([
        {
            $match: { amount: { $gt: 0 } }, // Lọc các box có amount > 0
        },
        {
            $group: {
                _id: null, // Gom tất cả thành một nhóm
                totalAmount: { $sum: "$amount" }, // Tính tổng amount
            },
        },
    ]);

    const results = await Transaction.aggregate([
        {
            $lookup: {
                from: "boxtransactions",
                localField: "boxId",
                foreignField: "_id",
                as: "boxInfo",
            },
        },
        { $unwind: "$boxInfo" },
        {
            $match: { "boxInfo.amount": { $gt: 0 } },
        },
        {
            $lookup: {
                from: "bankaccounts",
                localField: "bankId",
                foreignField: "_id",
                as: "bankInfo",
            },
        },
        { $unwind: "$bankInfo" },
        {
            $group: {
                _id: "$bankInfo._id",
                bankName: { $first: "$bankInfo.bankName" },
                bankCode: { $first: "$bankInfo.bankCode" },
                boxAmounts: { $addToSet: "$boxInfo.amount" },
            },
        },
        {
            $project: {
                _id: 0,
                bankId: "$_id",
                bankName: 1,
                bankCode: 1,
                totalAmount: { $sum: "$boxAmounts" },
            },
        },
        { $sort: { amount: -1 } },
    ]);

    return {
        data: results,
        total: totalAmount,
    };
};

/**
 * Liệt kê tổng số tiền trong các box đang hoạt động của một nhân viên, nhóm theo ngân hàng.
 * @param {object} queryParams - Chứa staffId, day, month, year.
 * @param {object} requestingUser - Người dùng đang thực hiện request.
 * @returns {Promise<object[]>}
 */
const listActiveBoxAmountByStaff = async (queryParams, requestingUser) => {
    let { staffId, day, month, year } = queryParams;

    const user = await Staff.findById(requestingUser.id);
    if (requestingUser.id !== staffId && !user.is_admin) {
        throw new ApiError(403, "Không đủ quyền.");
    }

    const today = new Date();

    day = day ? parseInt(day) : today.getDate();
    month = month ? parseInt(month) : today.getMonth() + 1;
    year = year ? parseInt(year) : today.getFullYear();

    const startOfDayVN = new Date(year, month - 1, day, 0, 0, 0);
    const endOfDayVN = new Date(year, month - 1, day, 23, 59, 59);

    const startOfDayUTC = new Date(startOfDayVN.getTime() - 7 * 60 * 60 * 1000);
    const endOfDayUTC = new Date(endOfDayVN.getTime() - 7 * 60 * 60 * 1000);

    const matchTransaction = {};
    matchTransaction.staffId = new mongoose.Types.ObjectId(staffId);

    const matchBox = { "boxInfo.amount": { $gt: 0 } };
    if (startOfDayUTC && endOfDayUTC) {
        matchBox["boxInfo.createdAt"] = {
            $gte: startOfDayUTC,
            $lte: endOfDayUTC,
        };
    }

    const results = await Transaction.aggregate([
        { $match: matchTransaction },
        {
            $lookup: {
                from: "boxtransactions",
                localField: "boxId",
                foreignField: "_id",
                as: "boxInfo",
            },
        },
        { $unwind: "$boxInfo" },
        { $match: matchBox },
        {
            $lookup: {
                from: "bankaccounts",
                localField: "bankId",
                foreignField: "_id",
                as: "bankInfo",
            },
        },
        { $unwind: "$bankInfo" },
        {
            $group: {
                _id: "$bankInfo._id",
                bankName: { $first: "$bankInfo.bankName" },
                bankCode: { $first: "$bankInfo.bankCode" },
                boxAmounts: { $addToSet: "$boxInfo.amount" },
            },
        },
        {
            $project: {
                _id: 0,
                bankId: "$_id",
                bankName: 1,
                bankCode: 1,
                totalAmount: { $sum: "$boxAmounts" },
            },
        },
        { $sort: { totalAmount: -1 } },
    ]);
    return {
        data: results,
    };
};

/**
 * Lấy thống kê phần chia KPI của nhân viên theo tháng.
 * @param {object} queryParams - Chứa staffId, month, year.
 * @param {object} requestingUser - Người dùng đang thực hiện request.
 * @returns {Promise<object>}
 */
const getStaffShareInMonth = async (queryParams, requestingUser) => {
    let { staffId, month, year } = queryParams;

    // ===== AUTH (giữ nguyên) =====
    const user = await Staff.findById(requestingUser.id);
    if (requestingUser.id !== staffId && !user.is_admin) {
        throw new ApiError(
            403,
            "Không đủ quyền xem thống kê của nhân viên khác."
        );
    }

    const today = new Date();
    month = month ? parseInt(month) : today.getMonth() + 1;
    year = year ? parseInt(year) : today.getFullYear();

    // ===== 1️⃣ LẤY CACHE =====
    const cached = await StaffMonthlyKPIShareModel.findOne({
        staffId,
        month,
        year,
    }).lean();

    if (cached) {
        return {
            message: "Tổng phần chia của Staff trong tháng",
            staffId,
            year,
            month,
            totalBills: cached.totalBills,
            totalAmount: cached.totalAmount,
            kpi: cached.kpi,
        };
    }

    // ===== 2️⃣ FALLBACK (hiếm khi xảy ra) =====
    const data = await calculateStaffMonthlyKPIShare(staffId, month, year);

    // optional: lưu cache luôn
    await StaffMonthlyKPIShareModel.findOneAndUpdate(
        { staffId, month, year },
        data,
        { upsert: true }
    );

    return {
        message: "Tổng phần chia của Staff trong tháng",
        staffId,
        year,
        month,
        totalBills: data.totalBills,
        totalAmount: data.totalAmount,
        kpi: data.kpi,
    };
};
// const getStaffShareInMonth = async (queryParams, requestingUser) => {
//     let { staffId, month, year } = queryParams;

//     const user = await Staff.findById(requestingUser.id);
//     if (requestingUser.id !== staffId && !user.is_admin) {
//         throw new ApiError(
//             403,
//             "Không đủ quyền xem thống kê của nhân viên khác."
//         );
//     }
//     const today = new Date();

//     month = month ? parseInt(month) : today.getMonth() + 1;
//     year = year ? parseInt(year) : today.getFullYear();

//     const startOfMonth = new Date(year, month - 1, 1, 0, 0, 0);
//     const endOfMonth = new Date(year, month, 1, 0, 0, 0);
//     const startOfMonthUTC = new Date(
//         startOfMonth.getTime() - 7 * 60 * 60 * 1000
//     );
//     const endOfMonthUTC = new Date(endOfMonth.getTime() - 7 * 60 * 60 * 1000);

//     const staffObjectId = new mongoose.Types.ObjectId(staffId);

//     const billCount = await Bill.aggregate([
//         {
//             $match: {
//                 staffId: staffObjectId,
//                 createdAt: { $gte: startOfMonthUTC, $lte: endOfMonthUTC },
//                 status: 2,
//             },
//         },
//         {
//             $group: {
//                 _id: null,
//                 totalBills: { $sum: 1 },
//                 totalAmount: { $sum: "$amount" },
//             },
//         },
//     ]);

//     const bills = await Bill.find({
//         staffId: staffObjectId,
//         status: 2,
//         createdAt: { $gte: startOfMonthUTC, $lte: endOfMonthUTC },
//     });

//     let totalKPI = 0;

//     for (const bill of bills) {
//         const { boxId, flag } = bill;

//         const billCount = await Bill.countDocuments({
//             boxId,
//             flag,
//             status: 2,
//         });

//         const transactionCount = await Transaction.countDocuments({
//             boxId,
//             flag,
//             status: { $nin: [3] },
//         });

//         if (billCount > 0) {
//             const kpi = (1 / billCount) * transactionCount;
//             totalKPI += kpi;
//         }
//     }

//     return {
//         message: "Tổng phần chia của Staff trong tháng",
//         staffId,
//         year,
//         month,
//         totalBills: billCount[0]?.totalBills || 0,
//         totalAmount: billCount[0]?.totalAmount || 0,
//         kpi: totalKPI,
//     };
// };

/**
 * Lấy thống kê phần chia KPI của nhân viên theo ngày.
 * @param {object} queryParams - Chứa staffId, day, month, year.
 * @param {object} requestingUser - Người dùng đang thực hiện request.
 * @returns {Promise<object>}
 */
const getDailyShareOfStaff = async (queryParams, requestingUser) => {
    let { staffId, day, month, year } = queryParams;

    const user = await Staff.findById(requestingUser.id);
    if (requestingUser.id !== staffId && !user.is_admin) {
        throw new ApiError(403, "Không đủ quyền.");
    }
    const staffObjectId = new mongoose.Types.ObjectId(staffId);

    // Logic tính toán ngày tháng
    const today = new Date();
    day = day ? parseInt(day) : today.getDate();
    month = month ? parseInt(month) : today.getMonth() + 1;
    year = year ? parseInt(year) : today.getFullYear();

    const startOfDayVN = new Date(year, month - 1, day, 0, 0, 0);
    const endOfDayVN = new Date(year, month - 1, day, 23, 59, 59);
    const startOfDayUTC = new Date(startOfDayVN.getTime() - 7 * 60 * 60 * 1000);
    const endOfDayUTC = new Date(endOfDayVN.getTime() - 7 * 60 * 60 * 1000);

    const bills = await Bill.find({
        staffId: staffObjectId,
        status: 2,
        createdAt: { $gte: startOfDayUTC, $lte: endOfDayUTC },
    });

    let totalKPI = 0;

    for (const bill of bills) {
        const { boxId, flag } = bill;

        const billCount = await Bill.countDocuments({
            boxId,
            flag,
            status: 2,
        });

        const transactionCount = await Transaction.countDocuments({
            boxId,
            flag,
            status: { $nin: [3] },
        });

        if (billCount > 0) {
            const kpi = (1 / billCount) * transactionCount;
            totalKPI += kpi;
        }
    }

    const billCount = await Bill.aggregate([
        {
            $match: {
                staffId: staffObjectId,
                createdAt: { $gte: startOfDayUTC, $lte: endOfDayUTC },
                status: 2,
            },
        },
        {
            $group: {
                _id: null,
                totalBills: { $sum: 1 },
                totalAmount: { $sum: "$amount" },
            },
        },
    ]);

    return {
        message: "Phần chia của staff trong 1 ngày",
        date: `${day}-${month}-${year}`,
        staffId,
        totalBills: billCount[0]?.totalBills || 0,
        totalAmount: billCount[0]?.totalAmount || 0,
        kpi: totalKPI,
    };
};

module.exports = {
    getMonthlyStats,
    getTotalTransactionStats,
    getDailyStats,
    getSystemBalance,
    getStaffMonthlyStats,
    getStaffDailyBankStats,
    getStaffTransactionStats,
    getStatisticBill,
    getHourlyStats,
    getDailyChartStats,
    getMonthlyChartStats,
    getYearlyStats,
    listActiveBoxAmountByBank,
    listActiveBoxAmountByStaff,
    getStaffShareInMonth,
    getDailyShareOfStaff,
};