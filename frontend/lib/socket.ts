import { io } from 'socket.io-client';
import { SOCKET_URL } from './api';

// The socket server authenticates the handshake with the JWT. Reading it lazily
// means reconnects always pick up the current token.
const socket = io(SOCKET_URL, {
    autoConnect: false,
    auth: (cb) => {
        const token =
            typeof window !== 'undefined' ? localStorage.getItem('token') : null;
        cb(token ? { token } : {});
    },
});

export default socket;
