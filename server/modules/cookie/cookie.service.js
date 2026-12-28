// src/modules/cookies/cookie.service.js
const { Cookie, Staff } = require("../index.model");
const facebookService = require("../facebook/facebook.service");
const { getPermissions } = require("../../utils/permission");
const ApiError = require("../../utils/ApiError");

const queryCookies = async (user) => {
    const permissions = await getPermissions(user.id);
    const staff = await Staff.findById(user.id);
    if (!permissions.some((p) => p.slug === "edit-cookie") && !staff.is_admin)
        throw new ApiError(403, "Không đủ quyền.");
    return Cookie.find({}).sort({ uniqueId: 1 }).lean();
};

const updateCookies = async (cookiesData, user) => {
    const permissions = await getPermissions(user.id);
    const staff = await Staff.findById(user.id);
    if (!permissions.some((p) => p.slug === "edit-cookie") && !staff.is_admin)
        throw new ApiError(403, "Không đủ quyền.");
    const { cookieFb1, cookieFb2, cookieFb3, cookieFb4 } = cookiesData;
    const updates = [];

    if (cookieFb1) updates.push({ uniqueId: 1, ...cookieFb1 });
    if (cookieFb2) updates.push({ uniqueId: 2, ...cookieFb2 });
    if (cookieFb3) updates.push({ uniqueId: 3, ...cookieFb3 });
    if (cookieFb4) updates.push({ uniqueId: 4, ...cookieFb4 });

    // Chạy song song để tăng tốc
    await Promise.all(
        updates.map(async (cookieData) => {
            let doc = await Cookie.findOne({ uniqueId: cookieData.uniqueId });
            if (!doc) doc = new Cookie({ uniqueId: cookieData.uniqueId });

            Object.assign(doc, cookieData);

            // Nếu không có token, gọi service để lấy
            if (!doc.token) {
                await facebookService.updateToken(doc); // updateToken đã tự save()
            } else {
                await doc.save();
            }
        })
    );

    return queryCookies(user); // Trả về danh sách cookie mới nhất
};

module.exports = {
    queryCookies,
    updateCookies,
};
