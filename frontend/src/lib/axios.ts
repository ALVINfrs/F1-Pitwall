import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api',
    withCredentials: true,
    withXSRFToken: true,
    headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
    }
});

// For Sanctum CSRF
export const fetchCsrfCookie = async () => {
    return axios.get('http://localhost:8000/sanctum/csrf-cookie', {
        withCredentials: true
    });
};

export default api;
