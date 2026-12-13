import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Platform } from 'react-native';
import { io } from 'socket.io-client';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import api, { SOCKET_URL } from '../api/client';
import { useAuth } from './AuthContext';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { token, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [liveToast, setLiveToast] = useState(null);
  const [bookingEventTick, setBookingEventTick] = useState(0);
  const [lastUpdatedBooking, setLastUpdatedBooking] = useState(null);

  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const { data } = await api.get('/notifications?limit=1');
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Ignore network hiccup
    }
  }, [isAuthenticated]);

  const registerPushNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('servicehub-updates', {
          name: 'Booking Updates',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#2563EB',
        });
      }

      if (!Device.isDevice) return;

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== 'granted') return;

      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      const tokenResponse = await Notifications.getExpoPushTokenAsync(
        projectId ? { projectId } : undefined
      );
      if (tokenResponse?.data) {
        await api.put('/auth/push-token', { expoPushToken: tokenResponse.data });
      }
    } catch {
      // Expo Go or simulator without EAS projectId safely skips remote push registration
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socket) socket.disconnect();
      setSocket(null);
      setConnected(false);
      setUnreadCount(0);
      return;
    }

    fetchUnreadCount();
    registerPushNotifications();

    const client = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1500,
    });

    client.on('connect', () => setConnected(true));
    client.on('disconnect', () => setConnected(false));

    const handleBookingEvent = (booking) => {
      setLastUpdatedBooking(booking);
      setBookingEventTick((t) => t + 1);
    };

    client.on('booking:new', handleBookingEvent);
    client.on('booking:assigned', handleBookingEvent);
    client.on('booking:accepted', handleBookingEvent);
    client.on('booking:rejected', handleBookingEvent);
    client.on('booking:statusUpdated', handleBookingEvent);
    client.on('booking:completed', handleBookingEvent);
    client.on('booking:cancelled', handleBookingEvent);

    client.on('notification:new', async (notif) => {
      setUnreadCount((c) => c + 1);
      setLiveToast({
        id: notif._id || Date.now(),
        title: notif.title,
        message: notif.message,
      });

      // Trigger local Expo notification so banner appears cleanly
      try {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: notif.title || 'ServiceHub Update',
            body: notif.message || '',
            data: { bookingId: notif.bookingId },
          },
          trigger: null,
        });
      } catch {
        // Ignore if notification scheduling unsupported in current runtime
      }

      setTimeout(() => {
        setLiveToast((current) => (current?.id === (notif._id || current?.id) ? null : current));
      }, 4500);
    });

    setSocket(client);

    return () => {
      client.disconnect();
      setConnected(false);
    };
  }, [isAuthenticated, token, fetchUnreadCount, registerPushNotifications]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected,
        unreadCount,
        setUnreadCount,
        fetchUnreadCount,
        bookingEventTick,
        lastUpdatedBooking,
        liveToast,
        dismissLiveToast: () => setLiveToast(null),
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);
