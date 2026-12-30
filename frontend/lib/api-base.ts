export const API_BASE_URL = (
    process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '');

// Socket.IO is mounted on the same origin as the REST API, without the /api prefix.
export const SOCKET_URL =
    process.env.NEXT_PUBLIC_SOCKET_URL ||
    API_BASE_URL.replace(/\/api$/, '');
