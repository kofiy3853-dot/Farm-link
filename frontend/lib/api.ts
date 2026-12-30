import axios from 'axios';
import { useAuthStore } from './store';
import { API_BASE_URL, SOCKET_URL } from './api-base';

export { API_BASE_URL, SOCKET_URL };

const api = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use((config) => {
    if (typeof window !== 'undefined') {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error?.response?.status;
        const url: string = error?.config?.url ?? '';
        const hadToken =
            typeof window !== 'undefined' && Boolean(localStorage.getItem('token'));

        // An expired/invalid session should clear local state once, then send the
        // user to the login page. Login/register failures are shown inline, not
        // treated as an expired session.
        const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/register');
        if (status === 401 && hadToken && !isAuthAttempt) {
            useAuthStore.getState().logout();
            if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
                window.location.href = '/login';
            }
        }

        return Promise.reject(error);
    }
);

export default api;
