// src/modules/facebook/facebook.service.js
const axios = require("axios");
const qs = require("qs");
const { Customer, Cookie, Setting } = require("../index.model");
const { sendMessage } = require("../telegram/telegram.service");
const mongoose = require("mongoose");
const TATHANHAN_API_BASE_URL = "https://api.tathanhan.com";

async function getInfo(uid) {
    try {
        const url = `https://api.tathanhan.com/getInfo_V2.php?uid=${uid}`;

        const response = await axios.get(url);

        return response.data;
    } catch (error) {
        console.error("Lỗi:", error.message);
        return {
            status: false,
        };
    }
}

async function getFacebookAccessToken(cookies, proxy, proxy_auth) {
    try {
        const data = qs.stringify({
            cookie: cookies,
            proxy: proxy,
            proxy_auth: proxy_auth,
        });

        const config = {
            method: "post",
            maxBodyLength: Infinity,
            url: "https://api.tathanhan.com/gettoken.php",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
            },
            data: data,
        };

        const response = await axios.request(config);

        return response.data.token;
    } catch (error) {
        console.error("Lỗi lấy Access Token:", error);
        return null;
    }
}

/**
 * Cập nhật token cho một document Cookie cụ thể (từ collection Cookies).
 * @param {mongoose.Document} cookieDoc - Document từ model Cookie.
 * @returns {Promise<mongoose.Document>} - Document Cookie đã được cập nhật.
 */
async function updateToken(cookieFb) {
    try {
        if (!cookieFb.cookie || !cookieFb.proxy || !cookieFb.proxy_auth) {
            cookieFb.token = "";
            return cookieFb;
        }

        const accessToken = await getFacebookAccessToken(
            cookieFb.cookie,
            cookieFb.proxy,
            cookieFb.proxy_auth
        );
        console.log(accessToken);
        if (accessToken) {
            cookieFb.token = accessToken;
        } else {
            cookieFb.token = "";
            sendMessage(
                `🆘Lỗi cookie, vui lòng cập nhật lại cookie!🆘: \nCookie: ${cookieFb.cookie}\nProxy: ${cookieFb.proxy}\nProxyAuth: ${cookieFb.proxy_auth}`
            );
        }
        console.log(cookieFb);
        await cookieFb.save();
        return cookieFb;
    } catch (error) {
        console.error("Lỗi cập nhật access token:", error);
        cookieFb.token = "";
        return cookieFb;
    }
}

const mask = (str = "", left = 6, right = 2) => {
    if (!str) return "";
    if (str.length <= left + right) return `${str[0] || ""}***`;
    return `${str.slice(0, left)}***${str.slice(-right)}`;
};

async function updateTokenV2(cookieDoc) {
    try {
        if (!isCookieConfigValid(cookieDoc)) {
            // Không đủ dữ liệu -> xoá token
            await Cookie.updateOne(
                { _id: cookieDoc._id },
                { $set: { token: "" } }
            );
            return { ok: false, token: "" };
        }

        const accessToken = await getFacebookAccessToken(
            cookieDoc.cookie,
            cookieDoc.proxy,
            cookieDoc.proxy_auth
        );

        if (accessToken) {
            const updated = await Cookie.findByIdAndUpdate(
                cookieDoc._id,
                { $set: { token: accessToken } },
                { new: true }
            ).lean();
            return { ok: true, token: updated.token };
        } else {
            // Thất bại -> xoá token + cảnh báo rút gọn
            await Cookie.updateOne(
                { _id: cookieDoc._id },
                { $set: { token: "" } }
            );
            // KHÔNG gửi full cookie/proxy ra ngoài
            const msg =
                `🆘 Cookie không hợp lệ, vui lòng cập nhật! 🆘\n` +
                `Cookie: ${mask(cookieDoc.cookie)}\n` +
                `Proxy: ${mask(cookieDoc.proxy)}\n` +
                `ProxyAuth: ${mask(cookieDoc.proxy_auth)}`;
            sendMessage(msg);
            return { ok: false, token: "" };
        }
    } catch (err) {
        console.error("Lỗi cập nhật access token:", err);
        await Cookie.updateOne({ _id: cookieDoc._id }, { $set: { token: "" } });
        return { ok: false, token: "" };
    }
}

async function swapCookiesAtomic(idA, idB) {
    const session = await mongoose.startSession();
    try {
        let result = null;
        await session.withTransaction(async () => {
            const [a, b] = await Promise.all([
                Cookie.findOne({ uniqueId: idA }).session(session),
                Cookie.findOne({ uniqueId: idB }).session(session),
            ]);

            if (!a || !b) {
                throw new Error("Thiếu document để swap");
            }

            // Lưu tạm
            const temp = {
                proxy: a.proxy,
                proxy_auth: a.proxy_auth,
                cookie: a.cookie,
                token: a.token,
            };

            // A <- B
            a.proxy = b.proxy;
            a.proxy_auth = b.proxy_auth;
            a.cookie = b.cookie;
            a.token = b.token;

            // B <- temp
            b.proxy = temp.proxy;
            b.proxy_auth = temp.proxy_auth;
            b.cookie = temp.cookie;
            b.token = temp.token;

            await a.save({ session });
            await b.save({ session });

            result = { a, b };
        });
        return result;
    } finally {
        session.endSession();
    }
}

async function getActiveCookieForToday(num1, num2) {
    const today = new Date();
    const isEven = today.getDate() % 2 === 0;
    const primaryId = isEven ? num1 : num2;
    const backupId = isEven ? num2 : num1;

    // Lấy cả hai 1 lần
    const docs = await Cookie.find({
        uniqueId: { $in: [primaryId, backupId] },
    });
    const map = new Map(docs.map((d) => [d.uniqueId, d]));
    let primary = map.get(primaryId);
    let backup = map.get(backupId);

    if (!primary || !backup) {
        throw new Error("Không tìm thấy đủ Cookie uniqueId=1 và 2");
    }

    const needToken = !primary.token || !isCookieConfigValid(primary);

    if (!needToken) return primary; // OK rồi

    // Cần refresh
    const refreshed = await updateTokenV2(primary);
    if (refreshed.ok) {
        // Lấy lại bản mới nhất
        primary = await Cookie.findById(primary._id).lean();
        return primary;
    }

    // Refresh fail → swap
    await swapCookiesAtomic(primaryId, backupId);

    // Sau swap, vị trí primaryId đã chứa dữ liệu của "backup" cũ
    const swappedPrimary = await Cookie.findOne({ uniqueId: primaryId }).lean();

    // Nếu sau swap mà vẫn thiếu token → thử refresh lần nữa (vì có thể backup cũng hết hạn)
    if (!swappedPrimary.token || !isCookieConfigValid(swappedPrimary)) {
        const afterSwapRef = await updateTokenV2(
            await Cookie.findById(swappedPrimary._id)
        );
        if (!afterSwapRef.ok) {
            // Bó tay: trả doc (token rỗng) để caller tự quyết định fallback khác
            return await Cookie.findById(swappedPrimary._id).lean();
        }
    }

    return await Cookie.findOne({ uniqueId: primaryId }).lean();
}

const isCookieConfigValid = (c) => !!(c && c.cookie && c.proxy && c.proxy_auth);

async function getMess(cookieFb, messengerId) {
    try {
        if (
            !cookieFb.cookie ||
            !cookieFb.proxy ||
            !cookieFb.proxy_auth ||
            !cookieFb.token
        ) {
            return {
                status: false,
                data: [],
                error: "Thiếu token hoặc cookie",
            };
        }

        let data = qs.stringify({
            cookie: cookieFb.cookie,
            proxy: cookieFb.proxy,
            proxy_auth: cookieFb.proxy_auth,
            token: cookieFb.token,
            message_id: messengerId,
        });

        let config = {
            method: "post",
            maxBodyLength: Infinity,
            url: "https://api.tathanhan.com/getTheard.php",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
            },
            data: data,
        };

        let response = await axios.request(config);
        if (
            typeof response.data === "string" &&
            response.data.includes("cURL Error")
        ) {
            return {
                status: false,
                data: [],
                code: 123,
            };
        }

        if (
            typeof response.data === "string" &&
            response.data.includes("HTTP Code 400")
        ) {
            const jsonStartIndex = response.data.indexOf("{");
            const jsonString = response.data.substring(jsonStartIndex);
            const responseData = JSON.parse(jsonString);
            const errorCode = responseData?.error?.code;
            const subCode = responseData?.error?.error_subcode || 0;
            return {
                status: false,
                data: [],
                code: errorCode,
                subCode,
            };
        }

        const senderIds = response.data.senders.data.map((sender) => sender.id);

        return {
            status: true,
            data: senderIds,
        };
    } catch (error) {
        console.error(error);
        return {
            status: false,
            data: [],
            code: 321,
        };
    }
}

async function getUser(cookieFb, id) {
    try {
        let data = qs.stringify({
            cookie: cookieFb.cookie,
            proxy: cookieFb.proxy,
            proxy_auth: cookieFb.proxy_auth,
            token: cookieFb.token,
            user_id: id,
        });

        let config = {
            method: "post",
            maxBodyLength: Infinity,
            url: "https://api.tathanhan.com/getInfo.php",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
            },
            data: data,
        };

        const response = await axios.request(config);

        if (
            typeof response.data === "string" &&
            response.data.includes("cURL Error")
        ) {
            return {
                status: false,
                data: null,
                code: 123,
            };
        }

        if (
            typeof response.data === "string" &&
            response.data.includes("HTTP Code 400")
        ) {
            const jsonStartIndex = response.data.indexOf("{");
            const jsonString = response.data.substring(jsonStartIndex);
            const responseData = JSON.parse(jsonString);
            const errorCode = responseData?.error?.code;
            const subCode = responseData?.error?.error_subcode;
            return {
                status: false,
                data: null,
                code: errorCode,
                subCode,
            };
        }

        return {
            status: true,
            data: response.data,
        };
    } catch (error) {
        console.error(error);
        return {
            status: false,
            data: null,
            code: 321,
        };
    }
}

// =============================================================================
// CÁC HÀM SERVICE (PUBLIC - export ra ngoài)
// =============================================================================

/**
 * Cập nhật token cho một document Cookie cụ thể (từ collection Cookies).
 * @param {mongoose.Document} cookieDoc - Document từ model Cookie.
 * @returns {Promise<mongoose.Document>} - Document Cookie đã được cập nhật.
 */

/**
 * Lấy thông tin người dùng Facebook và cập nhật vào DB.
 * Tự động làm mới token nếu cần.
 * @param {string} facebookId - ID Facebook của người dùng.
 * @returns {Promise<{status: boolean, data: object|null, error: object|null}>}
 */
async function getUserInfo(id) {
    try {
        let cookie = await getActiveCookieForToday(3, 4);

        let result = await getUser(cookie, id);
        if (!result.status) {
            if (result.code === 190) {
                const cookieFb = await updateToken(cookie);
                if (cookieFb.token) {
                    cookie = await Cookie.findByIdAndUpdate(
                        cookie._id,
                        { token: cookieFb.token },
                        { new: true }
                    );
                    result = await getUser(cookie, id);
                } else {
                    cookie = await Cookie.findByIdAndUpdate(
                        cookie._id,
                        { token: "" },
                        { new: true }
                    );
                }
            } else if (result.code == 100 && result.subCode == 33) {
                let customer = await Customer.findOne({ facebookId: id });
                if (!customer) {
                    customer = await Customer.create({
                        facebookId: id,
                        nameCustomer: "Người dùng facebook",
                        avatar: "https://tathanhan.com/no-avatar.jpg",
                    });
                } else {
                    customer.avatar = "https://tathanhan.com/no-avatar.jpg";
                    await customer.save();
                }
            } else {
                cookie = await Cookie.findByIdAndUpdate(
                    cookie._id,
                    { token: "" },
                    { new: true }
                );
                return result;
            }
        }

        return result;
    } catch (error) {
        console.error(error);
        return {
            status: false,
            data: null,
            code: 321,
        };
    }
}

/**
 * Lấy danh sách ID người tham gia trong một cuộc trò chuyện Messenger.
 * Tự động làm mới token và cập nhật thông tin người dùng.
 * @param {string} messengerId - ID của cuộc trò chuyện.
 * @returns {Promise<{status: boolean, data: string[]|null, error: object|null}>}
 */
async function getMessInfo(messengerId) {
    try {
        let cookie = await getActiveCookieForToday(1, 2);

        let result = await getMess(cookie, messengerId);

        if (!result.status) {
            if (result.code === 190) {
                const cookieFb = await updateToken(cookie);
                if (cookieFb.token) {
                    cookie = await Cookie.findByIdAndUpdate(
                        cookie._id,
                        { token: cookieFb.token },
                        { new: true }
                    );
                    result = await getMess(cookie, messengerId);
                } else {
                    cookie = await Cookie.findByIdAndUpdate(
                        cookie._id,
                        { token: "" },
                        { new: true }
                    );
                }
            } else if (result.code == 100 && result.subCode == 33) {
                return result;
            } else {
                cookie = await Cookie.findByIdAndUpdate(
                    cookie._id,
                    { token: "" },
                    { new: true }
                );
                return result;
            }
        }
        for (let value of result.data) {
            if (value !== "100003277523201" && value !== "100004703820246") {
                const res = await getInfo(value);
                if (res.status) {
                    let customer = await Customer.findOne({
                        facebookId: value,
                    });
                    if (!customer) {
                        customer = await Customer.create({
                            facebookId: value,
                            nameCustomer: res.data.username,
                            avatar:
                                res.data.avatar ||
                                "https://tathanhan.com/no-avatar.jpg",
                        });
                    } else {
                        customer.nameCustomer = res.data.username;
                        customer.avatar =
                            res.data.avatar ||
                            "https://tathanhan.com/no-avatar.jpg";
                        await customer.save();
                    }
                }
            }
        }
        return result;
    } catch (error) {
        console.error(error);
        return {
            status: false,
            data: [],
            code: 321,
        };
    }
}

async function getMessenger(cookieFb, limit) {
    try {
        if (
            !cookieFb.cookie ||
            !cookieFb.proxy ||
            !cookieFb.proxy_auth ||
            !cookieFb.token
        ) {
            return {
                status: false,
                data: [],
                error: "Thiếu token hoặc cookie",
            };
        }

        let data = qs.stringify({
            cookie: cookieFb.cookie,
            proxy: cookieFb.proxy,
            proxy_auth: cookieFb.proxy_auth,
            token: cookieFb.token,
            limit: limit,
        });

        let config = {
            method: "post",
            maxBodyLength: Infinity,
            url: "https://api.tathanhan.com/getMessage.php",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
            },
            data: data,
        };

        let response = await axios.request(config);
        if (
            typeof response.data === "string" &&
            response.data.includes("cURL Error")
        ) {
            return {
                status: false,
                data: [],
                code: 123,
            };
        }

        if (
            typeof response.data === "string" &&
            response.data.includes("HTTP Code 400")
        ) {
            const jsonStartIndex = response.data.indexOf("{");
            const jsonString = response.data.substring(jsonStartIndex);
            const responseData = JSON.parse(jsonString);
            const errorCode = responseData?.error?.code;
            const subCode = responseData?.error?.error_subcode || 0;
            return {
                status: false,
                data: [],
                code: errorCode,
                subCode,
            };
        }

        return {
            status: true,
            data: response.data.data,
        };
    } catch (error) {
        console.error(error);
        return {
            status: false,
            data: [],
            code: 321,
        };
    }
}

async function getMessengerInfo(limit, facebookId) {
    try {
        let cookie = await Cookie.findOne({ cookie: { $regex: facebookId } });
        let result = await getMessenger(cookie, limit);

        if (!result.status) {
            if (result.code === 190) {
                const cookieFb = await updateToken(cookie);
                if (cookieFb.token) {
                    cookie = await Cookie.findByIdAndUpdate(
                        cookie._id,
                        { token: cookieFb.token },
                        { new: true }
                    );
                    result = await getMessenger(cookie, limit);
                } else {
                    cookie = await Cookie.findByIdAndUpdate(
                        cookie._id,
                        { token: "" },
                        { new: true }
                    );
                }
            } else if (result.code == 100 && result.subCode == 33) {
                return result;
            } else {
                cookie = await Cookie.findByIdAndUpdate(
                    cookie._id,
                    { token: "" },
                    { new: true }
                );
                return result;
            }
        }
        return result;
    } catch (error) {
        console.error(error);
        return {
            status: false,
            data: [],
            code: 321,
        };
    }
}

module.exports = {
    updateToken,
    getUserInfo,
    getMessInfo,
    getInfo,
    getMessengerInfo,
};
