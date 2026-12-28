import qs from "qs";
import axios from "axios";

export async function getMessenger(cookieFb, limit) {
    try {
        if (!cookieFb.cookie || !cookieFb.proxy || !cookieFb.proxy_auth || !cookieFb.token) {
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
        if (typeof response.data === "string" && response.data.includes("cURL Error")) {
            return {
                status: false,
                data: [],
                code: 123,
            };
        }

        if (typeof response.data === "string" && response.data.includes("HTTP Code 400")) {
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
