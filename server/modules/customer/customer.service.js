const customerQueue = require("../../queues/customer.queue");
const mongoose = require("mongoose");
const ApiError = require("../../utils/ApiError");
const { Customer, BankApi, Stk } = require("../index.model");
const facebookService = require("../facebook/facebook.service");

/**
 * Thêm một job vào hàng đợi để cập nhật lại thống kê cho các khách hàng
 * liên quan đến một BoxTransaction.
 * @param {string} boxId - ID của BoxTransaction vừa được xử lý.
 */
const scheduleCustomerStatUpdate = async (boxId) => {
    if (!boxId) return;
    // Thêm job vào queue với tên 'updateStats'
    await customerQueue.add(
        "updateStats",
        { boxId },
        {
            removeOnComplete: true,
            removeOnFail: 500,
        }
    );
};

/**
 * Xây dựng bộ lọc truy vấn từ query params.
 * @private
 */
const _buildCustomersQueryFilter = async (queryParams) => {
    const { tags, search, list } = queryParams;
    const query = {};

    if (tags && Array.isArray(tags) && tags.length > 0) {
        query.tags = { $in: tags };
    }
    if (list === "whitelist") query.whiteList = true;
    if (list === "blacklist") query.blackList = true;

    if (search?.trim()) {
        const searchTerm = search.trim();
        const stkMatch = await Stk.find({
            stk: { $regex: searchTerm, $options: "i" },
        })
            .select("_id")
            .lean();
        const stkIds = stkMatch.map((stk) => stk._id);

        query.$or = [
            { facebookId: { $regex: searchTerm, $options: "i" } },
            { nameCustomer: { $regex: searchTerm, $options: "i" } },
            { phone: { $regex: searchTerm, $options: "i" } },
            { bankAccounts: { $in: stkIds } },
        ];
    }
    return query;
};

/**
 * Lấy danh sách khách hàng với phân trang và bộ lọc.
 */
const queryCustomers = async (queryParams) => {
    const { page = 1, limit = 10, sortField = "createdAt" } = queryParams;
    const filter = await _buildCustomersQueryFilter(queryParams);

    const allowedSortFields = [
        "createdAt",
        "buyerCount.success",
        "buyerCount.cancel",
        "sellerCount.success",
        "sellerCount.cancel",
    ];
    const sortOption = allowedSortFields.includes(sortField)
        ? { [sortField]: -1 }
        : { createdAt: -1 };

    const options = {
        page: parseInt(page),
        limit: parseInt(limit),
        populate: [
            {
                path: "bankAccounts",
                populate: { path: "bankId", select: "bankName bankCode" },
            },
            { path: "tags", select: "slug name color" },
        ],
        sort: sortOption,
        lean: true,
    };
    return Customer.paginate(filter, options);
};

const getCustomerById = async (id) => {
    const customer = await Customer.findById(id).populate([
        {
            path: "bankAccounts",
            select: "bankId stk",
            populate: [
                {
                    path: "bankId",
                    select: "bankName bankCode binBank name",
                },
            ],
        },
        {
            path: "tags",
            select: "slug name color",
        },
    ]);
    if (!customer) throw new ApiError(404, "Không tìm thấy khách hàng.");
    return customer;
};

/**
 * Cập nhật thông tin chi tiết của khách hàng.
 * @param {string} id - ID của khách hàng.
 * @param {object} updateBody - Dữ liệu cần cập nhật từ req.body.
 * @returns {Promise<Customer>}
 */
const updateCustomerById = async (id, updateBody) => {
    // 1. Tái sử dụng hàm getCustomerById để tìm khách hàng
    // Hàm này đã bao gồm cả việc populate và kiểm tra customer có tồn tại không
    const customer = await getCustomerById(id);

    const {
        phone,
        description,
        internalNotes,
        notes,
        tags,
        whiteList,
        blackList,
    } = updateBody;

    // 2. Cập nhật tất cả các trường trên đối tượng Mongoose trong bộ nhớ
    if (Array.isArray(phone)) customer.phone = phone;
    if (description !== undefined) customer.description = description;
    if (Array.isArray(internalNotes)) customer.internalNotes = internalNotes;
    if (Array.isArray(notes)) customer.notes = notes;
    if (whiteList !== undefined) customer.whiteList = whiteList;
    if (blackList !== undefined) customer.blackList = blackList;

    // Cập nhật tags cũng được thực hiện ngay tại đây
    if (Array.isArray(tags)) {
        customer.tags = [
            ...new Set(
                tags.map((item) => new mongoose.Types.ObjectId(item.value))
            ),
        ];
    }

    // 3. Chỉ thực hiện MỘT LẦN ghi vào database
    await customer.save();

    // 4. Trả về đối tượng customer đã được cập nhật và populate đầy đủ
    // Không cần phải query lại database
    return customer;
};

/**
 * Bật/tắt trạng thái whitelist.
 */
const toggleWhitelist = async (id) => {
    const customer = await getCustomerById(id);
    customer.whiteList = !customer.whiteList;
    await customer.save();
    return customer;
};

/**
 * Bật/tắt trạng thái blacklist.
 */
const toggleBlacklist = async (id) => {
    const customer = await getCustomerById(id);
    customer.blackList = !customer.blackList;
    await customer.save();
    return customer;
};

/**
 * Cập nhật (ghi đè) tags cho một danh sách khách hàng dựa trên Facebook ID.
 * @param {string} facebookIdsString - Một chuỗi chứa các Facebook ID, mỗi ID trên một dòng.
 * @param {Array<object>} tagsArray - Mảng các đối tượng tag từ req.body.
 * @returns {Promise<object>} - Kết quả của thao tác updateMany.
 */
const updateTagsForCustomers = async (facebookIdsString, tagsArray) => {
    // 1. Xử lý dữ liệu đầu vào
    const facebookIds = facebookIdsString
        .split("\n")
        .map((id) => id.trim())
        .filter((id) => id); // Lọc ra các dòng rỗng

    if (facebookIds.length === 0) {
        throw new ApiError(400, "Danh sách Facebook ID không được để trống.");
    }

    const tagObjectIds = [
        ...new Set(
            tagsArray.map((item) => new mongoose.Types.ObjectId(item.value))
        ),
    ];

    // 2. Thực hiện MỘT lệnh ghi duy nhất để cập nhật TẤT CẢ khách hàng
    const result = await Customer.updateMany(
        { facebookId: { $in: facebookIds } }, // Điều kiện: tìm tất cả customer có facebookId trong danh sách
        { $set: { tags: tagObjectIds } } // Hành động: đặt (ghi đè) trường tags bằng mảng ID mới
    );

    console.log(
        `Đã cập nhật tags cho ${result.modifiedCount} / ${result.matchedCount} khách hàng.`
    );

    return result;
};

/**
 * Kiểm tra một khách hàng có phải là scam hay không dựa trên Facebook ID.
 */
const checkScamByFacebookId = async (facebookId) => {
    const customer = await Customer.findOne({ facebookId })
        .populate("tags")
        .lean();
    if (!customer)
        return {
            isScammer: false,
            reason: "Customer not found",
            customer: null,
        };

    const isScammer =
        customer.blackList || customer.tags.some((tag) => tag.slug === "scam");
    return {
        isScammer,
        reason: isScammer ? "Blacklisted or tagged as scam" : "Clean",
        customer,
    };
};

/**
 * Kiểm tra một khách hàng có phải là scam hay không dựa trên STK.
 */
const checkScamByStk = async (stk, bankCode) => {
    const bank = await BankApi.findOne({ bankCode }).lean();
    if (!bank) throw new ApiError(404, "Ngân hàng không tồn tại.");

    const bankAccount = await Stk.findOne({ stk, bankId: bank._id }).lean();
    if (!bankAccount)
        return {
            isScammer: false,
            reason: "Bank account not found",
            customer: null,
        };

    const customer = await Customer.findOne({ bankAccounts: bankAccount._id })
        .populate("tags")
        .lean();
    if (!customer)
        return {
            isScammer: false,
            reason: "Customer not found",
            customer: null,
        };

    const isScammer =
        customer.blackList || customer.tags.some((tag) => tag.slug === "scam");
    return {
        isScammer,
        reason: isScammer ? "Blacklisted or tagged as scam" : "Clean",
        customer,
    };
};

const updateCustomerByFacebookId = async (facebookId) => {
    const data = await facebookService.getInfo(facebookId);

    let customer = await Customer.findOne({ facebookId });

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
        await Customer.findOneAndUpdate(
            { facebookId },
            { avatar: "https://tathanhan.com/no-avatar.jpg" }
        );

        // if (data.code === 100 && data.subCode === 33)
        //     throw new ApiError(400, "Tài khoản đã bị vô hiệu hóa");
        // if (data.code === 123) throw new ApiError(400, "Lỗi proxy.");
        // throw new ApiError(400, "Lỗi cookie hoặc token");
        throw new ApiError(400, "Lỗi khi lấy thông tin user bản v2.");
    }

    customer = await Customer.findOne({ facebookId })
        .select("facebookId avatar nameCustomer")
        .lean();
    customer.name = customer.nameCustomer;
    return customer;
};

/**
 * Lấy lại thông tin một người dùng Facebook và cập nhật vào Customer DB.
 * @param {string} facebookId - ID Facebook của người dùng.
 * @returns {Promise<Customer>}
 */
const createCustomer = async (facebookId) => {
    const data = await facebookService.getInfo(facebookId);

    let customer = await Customer.findOne({ facebookId });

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

const getUserInfo = async (facebookId) => {
    let customer = await Customer.findOne({ facebookId });
    const responseData = await facebookService.getUserInfo(facebookId);

    if (responseData.data) {
        const data = responseData.data;
        if (!customer) {
            customer = await Customer.create({
                facebookId: facebookId,
                nameCustomer: data.name,
                avatar:
                    data.picture?.data?.url ||
                    "https://tathanhan.com/no-avatar.jpg",
            });
        } else {
            customer.nameCustomer = data.name;
            customer.avatar = data.picture?.data?.url;
            await customer.save();
            console.log(customer);
        }

        return {
            status: true,
            data:{
                username: data.name,
                avatar: data.picture?.data?.url
            }
        }
    }

    return {
        status: false,
        ...responseData
    }
};

module.exports = {
    scheduleCustomerStatUpdate,
    queryCustomers,
    getCustomerById,
    updateCustomerById,
    toggleWhitelist,
    toggleBlacklist,
    updateTagsForCustomers,
    checkScamByFacebookId,
    checkScamByStk,
    updateCustomerByFacebookId,
    createCustomer,
    getUserInfo
};

//
