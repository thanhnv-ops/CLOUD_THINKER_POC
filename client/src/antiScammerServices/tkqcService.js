import axios from "axios";
import { ANTI_SCAMMER_URL } from "./url";

const API_URL = `${ANTI_SCAMMER_URL}/v1/tkqc`;

export const fetchTkqcsService = async (data) => {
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
        console.error("Error fetching tkqcs", error);

        throw error.response?.data?.message || "Failed to fetch tkqcs!";
    }
};

export const createTkqcService = async (data) => {
    try {
        const response = await axios.post(`${API_URL}/create`, data, {
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${localStorage.getItem("token")}`
            },
        });
        return response.data;
    } catch (error) {
        console.error("Error creating tkqc", error);

        throw error.response?.data?.message || "Failed to creating tkqc!";
    }  
};

export const updateTkqcService = async (id, data) => {
    try {
        const response = await axios.post(`${API_URL}/${id}/update`, data, {
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${localStorage.getItem("token")}`
            },
        });
        return response.data;
    } catch (error) {
        console.error("Error updating tkqc", error);

        throw error.response?.data?.message || "Failed to updating tkqc!";
    }  
};

export const deleteTkqcService = async (id) => {
    try {
        const response = await axios.post(`${API_URL}/${id}/delete`, {}, {
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${localStorage.getItem("token")}`
            },
        });
        return response.data;
    } catch (error) {
        console.error("Error deleting tkqc", error);

        throw error.response?.data?.message || "Failed to deleting tkqc!";
    }    
};