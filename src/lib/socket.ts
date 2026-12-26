// src/lib/socket.ts
import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;
let socketToken: string | undefined = undefined;

const getSocketUrl = (): string => {
  const rawUrl = (process.env.NEXT_PUBLIC_API_URL ?? 'http://3.250.40.253:5000').replace(/\/$/, '');
  const baseUrl =
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:' &&
    rawUrl.startsWith('http://')
      ? rawUrl.replace(/^http:/, 'https:')
      : rawUrl;

  // Backend EventsGateway listens on the '/events' namespace
  return baseUrl.endsWith('/events') ? baseUrl : `${baseUrl}/events`;
};

const readSessionToken = (): string | undefined => {
  if (typeof document === 'undefined') return undefined;
  return document.cookie
    .split('; ')
    .find((r) => r.startsWith('fb_session='))
    ?.split('=')[1];
};

/**
 * Get or create the singleton socket.io connection on '/events'.
 * Automatically attaches the JWT from fb_session cookie and joins user/role rooms on connect.
 */
export function getSocket(): Socket {
  const currentToken = readSessionToken();

  // If user switched sessions/tokens, reset socket so WsGuard authenticates the new JWT
  if (socket && currentToken !== socketToken) {
    disconnectSocket();
  }

  if (socket) {
    if (!socket.connected) {
      socket.connect();
    }
    return socket;
  }

  socketToken = currentToken;
  const socketUrl = getSocketUrl();

  socket = io(socketUrl, {
    auth: { token: currentToken },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });

  socket.on('connect', () => {
    if (process.env.NODE_ENV === 'development') {
      console.log('[socket] connected to /events:', socket?.id);
    }
    // Subscribe to user-<id> and buyer/vendor/rider-<id> rooms on backend EventsGateway
    if (readSessionToken()) {
      socket?.emit('joinRooms');
    }
  });

  socket.on('connect_error', (err) => {
    if (process.env.NODE_ENV === 'development') {
      console.warn('[socket] connect_error:', err.message);
    }
  });

  socket.on('disconnect', (reason) => {
    if (process.env.NODE_ENV === 'development') {
      console.log('[socket] disconnected:', reason);
    }
  });

  return socket;
}

/**
 * Disconnect and reset the singleton.
 */
export function disconnectSocket(): void {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
    socketToken = undefined;
  }
}
