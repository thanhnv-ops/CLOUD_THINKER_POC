import axios from "axios";
import { ANTI_SCAMMER_URL } from "./url";

const API_URL = `${ANTI_SCAMMER_URL}/v1/web`;

export const fetchWebsService = async (data) => {
    try {
        let filters = { ...data };
        if (filters?.tags) {
            filters.tags = filters.tags.map(tag => tag.value);
        }
        const formattedFilters = new URLSearchParams();

        Object.entries(filters).forEach(([key, value]) => {
            if (Array.isArray(value)) {
                value.forEach(item => formattedFilters.append(`${key}[]`, item));
            } else if (value) {
                formattedFilters.append(key, value);
            }
        });
        const response = await axios.get(`${API_URL}?${formattedFilters.toString()}`, {
            headers: {
                "Content-Type": "application/json",
            }
        });

        return response.data;
    } catch (error) {
        console.error("Error fetching webs", error);

        throw error.response?.data?.message || "Failed to fetch webs!";
    }
};

export const createWebService = async (data) => {
    try {
        const response = await axios.post(`${API_URL}/create`, data, {
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${localStorage.getItem("token")}`
            },
        });
        return response.data;
    } catch (error) {
        console.error("Error creating web", error);

        throw error.response?.data?.message || "Failed to creating web!";
    }  
};

export const updateWebService = async (id, data) => {
    try {
        const response = await axios.post(`${API_URL}/${id}/update`, data, {
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${localStorage.getItem("token")}`
            },
        });
        return response.data;
    } catch (error) {
        console.error("Error updating web", error);

        throw error.response?.data?.message || "Failed to updating web!";
    }  
};

export const deleteWebService = async (id) => {
    try {
        const response = await axios.post(`${API_URL}/${id}/delete`, {}, {
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${localStorage.getItem("token")}`
            },
        });
        return response.data;
    } catch (error) {
        console.error("Error deleting web", error);

        throw error.response?.data?.message || "Failed to deleting web!";
    }    
};