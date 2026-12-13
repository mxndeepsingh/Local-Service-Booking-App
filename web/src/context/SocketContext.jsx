import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from './AuthContext';
import { useToast } from '../components/ToastProvider';

const SocketContext = createContext({ socket: null, connected: false });

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

export const SocketProvider = ({ children }) => {
  const { token, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setConnected(false);
      return;
    }

    const client = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1500,
    });
    socketRef.current = client;

    client.on('connect', () => setConnected(true));
    client.on('disconnect', () => setConnected(false));

    const invalidateAllBookingData = () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['service-boy-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    };

    const bookingEvents = [
      'booking:new',
      'booking:assigned',
      'booking:accepted',
      'booking:rejected',
      'booking:statusUpdated',
      'booking:completed',
      'booking:cancelled',
    ];
    bookingEvents.forEach((evt) => client.on(evt, invalidateAllBookingData));

    client.on('notification:new', (notification) => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      showToast({
        title: notification.title || 'New Notification',
        message: notification.message,
        type: 'notification',
      });
    });

    return () => {
      client.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [isAuthenticated, token, queryClient, showToast]);

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, connected }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
