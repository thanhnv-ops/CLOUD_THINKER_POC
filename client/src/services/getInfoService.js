import axios from "axios";
import { SERVER_URL } from "./url";

const API_URL = `${SERVER_URL}/v1/get`;

export const checkUID = async data => {
    try {
        const response = await axios.post(`${API_URL}/check-uid`, data, {
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
        });
        return response.data;
    } catch (error) {
        console.error("Error check uid", error);

        if (error.response?.status === 401) {
            localStorage.removeItem("token");
            window.location.href = "/login";
        }

        throw error.response?.data?.message || "Failed to check uid!";
    }
};

export const genQrService = async data => {
    try {
        const response = await axios.post(`${API_URL}/gen-qr`, data, {
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer NZqvaJHh7N7Xr3bXLMU7m8RZq1J9a1yP1f5v2n84MEUdEj7MAQtXv7pZ2nQLdBfciYv5hMBhAkFKE1cREjUL00tgRFNnGhV5Sajd`,
            },
        });
        return response.data;
    } catch (error) {
        console.error("Error check uid", error);

        if (error.response?.status === 401) {
            localStorage.removeItem("token");
            window.location.href = "/login";
        }

        throw error.response?.data?.message || "Failed to check uid!";
    }
};

export const fetchMessengerInfo = async (limit, facebookId) => {
    try {
        const response = await axios.get(`${API_URL}/messenger?limit=${limit}&facebookId=${facebookId}`, {
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
        });

        return response.data;
    } catch (error) {
        console.error("Error fetching banks", error);

        if (error.response?.status === 401) {
            localStorage.removeItem("token");
            window.location.href = "/login";
        }

        throw error.response?.data?.message || "Failed to fetch banks!";
    }
};

export async function getTiktokID(usernameUrl) {
    try {
        const response = await axios.get(`https://api.tathanhan.com/getIDTiktok.php?link=${usernameUrl}`);

        if (response.data.status) {
            return response.data.data;
        } else {
            return null;
        }
    } catch (error) {
        console.error("Lỗi khi gọi API:", error);
    }
}

export async function getYoutubeID(usernameUrl) {
    try {
        const response = await axios.get(`https://api.tathanhan.com/getIDYoutube.php?link=${usernameUrl}`);

        if (response.data.status) {
            return response.data.data;
        } else {
            return null;
        }
    } catch (error) {
        console.error("Lỗi khi gọi API:", error);
    }
}

export async function getThreadsID(usernameUrl) {
    try {
        const response = await axios.get(`https://api.tathanhan.com/getIDThreads.php?link=${usernameUrl}`);

        if (response.data.status) {
            return response.data.data;
        } else {
            return null;
        }
    } catch (error) {
        console.error("Lỗi khi gọi API:", error);
    }
}

/**
 * Fetch Facebook UID from a Facebook profile link
 * @param {string} facebookLink - The Facebook profile URL
 * @returns {Promise} Promise with Facebook UID data or error
 */
export const getUidFromFacebookLink = async facebookLink => {
    try {
        const response = await fetch(`https://uid.tathanhan.com/?link=${encodeURIComponent(facebookLink)}`);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Error fetching Facebook UID:", error);
        return {
            status: false,
            message: error instanceof Error ? error.message : "Unknown error occurred",
            data: null,
        };
    }
};

export const isApiSuccess = response => {
    return response.status === true;
};

/**
 * Extract Facebook UID from link - convenience method that returns only the UID
 * @param {string} facebookLink - The Facebook profile URL
 * @returns {Promise<string|null>} Promise with UID string or null if error
 */
export const extractFacebookUid = async facebookLink => {
    const response = await getUidFromFacebookLink(facebookLink);

    if (isApiSuccess(response)) {
        return response.data.uid;
    }

    return null;
};

// ==================== YOUTUBE ====================

/**
 * Fetch YouTube channel ID from a YouTube channel link
 * @param {string} youtubeLink - The YouTube channel URL
 * @returns {Promise} Promise with YouTube channel data or error
 */
export const getIdFromYouTubeLink = async youtubeLink => {
    try {
        const response = await fetch(`https://api.tathanhan.com/getIDYoutube.php?link=${encodeURIComponent(youtubeLink)}`);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Error fetching YouTube channel ID:", error);
        return {
            status: false,
            message: error instanceof Error ? error.message : "Unknown error occurred",
            data: null,
        };
    }
};

/**
 * Extract YouTube channel ID from link
 * @param {string} youtubeLink - The YouTube channel URL
 * @returns {Promise<string|null>} Promise with channel ID string or null if error
 */
export const extractYouTubeChannelId = async youtubeLink => {
    const response = await getIdFromYouTubeLink(youtubeLink);

    if (isApiSuccess(response)) {
        return response.data.idChannel;
    }

    return null;
};

// ==================== THREADS ====================

/**
 * Fetch Threads user ID from a Threads profile link
 * @param {string} threadsLink - The Threads profile URL
 * @returns {Promise} Promise with Threads user data or error
 */
export const getIdFromThreadsLink = async threadsLink => {
    try {
        const response = await fetch(`https://api.tathanhan.com/getIDThreads.php?link=${encodeURIComponent(threadsLink)}`);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Error fetching Threads user ID:", error);
        return {
            status: false,
            message: error instanceof Error ? error.message : "Unknown error occurred",
            data: null,
        };
    }
};

/**
 * Extract Threads user ID from link
 * @param {string} threadsLink - The Threads profile URL
 * @returns {Promise<string|null>} Promise with user ID string or null if error
 */
export const extractThreadsUserId = async threadsLink => {
    const response = await getIdFromThreadsLink(threadsLink);

    if (isApiSuccess(response)) {
        return response.data.uid;
    }

    return null;
};

// ==================== TIKTOK ====================

/**
 * Fetch TikTok user ID from a TikTok profile link
 * @param {string} tiktokLink - The TikTok profile URL
 * @returns {Promise} Promise with TikTok user data or error
 */
export const getIdFromTikTokLink = async tiktokLink => {
    try {
        const response = await fetch(`https://api.tathanhan.com/getIDTiktok.php?link=${encodeURIComponent(tiktokLink)}`);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Error fetching TikTok user ID:", error);
        return {
            status: false,
            message: error instanceof Error ? error.message : "Unknown error occurred",
            data: null,
        };
    }
};

/**
 * Extract TikTok user ID from link
 * @param {string} tiktokLink - The TikTok profile URL
 * @returns {Promise<string|null>} Promise with user ID string or null if error
 */
export const extractTikTokUserId = async tiktokLink => {
    const response = await getIdFromTikTokLink(tiktokLink);

    if (isApiSuccess(response)) {
        return response.data.uid;
    }

    return null;
};

// ==================== INSTAGRAM ====================

/**
 * Fetch Instagram user ID from an Instagram profile link
 * @param {string} instagramLink - The Instagram profile URL
 * @returns {Promise} Promise with Instagram user data or error
 */
export const getIdFromInstagramLink = async instagramLink => {
    try {
        const response = await fetch(`https://api.tathanhan.com/getIDInstagram.php?link=${encodeURIComponent(instagramLink)}`);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Error fetching Instagram user ID:", error);
        return {
            status: false,
            message: error instanceof Error ? error.message : "Unknown error occurred",
            data: null,
        };
    }
};

/**
 * Extract Instagram user ID from link
 * @param {string} instagramLink - The Instagram profile URL
 * @returns {Promise<string|null>} Promise with user ID string or null if error
 */
export const extractInstagramUserId = async instagramLink => {
    const response = await getIdFromInstagramLink(instagramLink);

    if (isApiSuccess(response)) {
        return response.data.uid;
    }

    return null;
};

// ==================== TWITTER/X ====================

/**
 * Fetch Twitter/X user ID from a Twitter profile link
 * @param {string} twitterLink - The Twitter/X profile URL
 * @returns {Promise} Promise with Twitter user data or error
 */
export const getIdFromTwitterLink = async twitterLink => {
    try {
        const response = await fetch(`https://4ty4fuummb.execute-api.ap-southeast-2.amazonaws.com/get-x-user?url=${encodeURIComponent(twitterLink)}`);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Error fetching Twitter user ID:", error);
        return {
            status: false,
            message: error instanceof Error ? error.message : "Unknown error occurred",
            data: null,
        };
    }
};

/**
 * Extract Twitter user ID from link
 * @param {string} twitterLink - The Twitter/X profile URL
 * @returns {Promise<string|null>} Promise with user ID string or null if error
 */
export const extractTwitterUserId = async twitterLink => {
    const response = await getIdFromTwitterLink(twitterLink);

    if (isApiSuccess(response)) {
        return response.data.id;
    }

    return null;
};
