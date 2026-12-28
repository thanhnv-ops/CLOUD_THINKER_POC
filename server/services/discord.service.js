const axios = require("axios");

async function sendDiscordEmbed(botToken, channelId, title, description, colorHex = "#00FF00") {
    const url = `https://discord.com/api/v10/channels/${channelId}/messages`;

    const colorInt = parseInt(colorHex.replace(/^#/, ""), 16);

    const embed = {
        title: title,
        description: description,
        color: colorInt,
    };

    const data = {
        embeds: [embed],
    };

    const headers = {
        Authorization: `Bot ${botToken}`,
        "Content-Type": "application/json",
    };

    try {
        const response = await axios.post(url, data, { headers });
        return {
            response: response.data,
            http_code: response.status,
        };
    } catch (error) {
        console.error("Lỗi kết nối:", error.message);
        return {
            error: error.response?.data || error.message,
            http_code: error.response?.status || 500,
        };
    }
}

module.exports = {
    sendDiscordEmbed,
};
