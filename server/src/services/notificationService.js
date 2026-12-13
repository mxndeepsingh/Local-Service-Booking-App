const { Expo } = require('expo-server-sdk');
const Notification = require('../models/Notification');
const User = require('../models/User');
const env = require('../config/env');
const { emitToUser } = require('../sockets/socketManager');

const expo = new Expo(env.expoAccessToken ? { accessToken: env.expoAccessToken } : {});

const sendPushIfEligible = async (user, { title, message, data }) => {
  try {
    if (!user?.expoPushToken || !Expo.isExpoPushToken(user.expoPushToken)) {
      return;
    }
    const chunks = expo.chunkPushNotifications([
      {
        to: user.expoPushToken,
        sound: 'default',
        title,
        body: message,
        data: data || {},
      },
    ]);
    for (const chunk of chunks) {
      await expo.sendPushNotificationsAsync(chunk);
    }
  } catch (error) {
    console.warn('[ExpoPush] Skipped push delivery:', error.message);
  }
};

const createNotification = async ({ userId, title, message, type = 'system', bookingId = null, metadata = {} }) => {
  const notification = await Notification.create({
    userId,
    title,
    message,
    type,
    bookingId,
    metadata,
  });

  emitToUser(userId, 'notification:new', notification);

  const targetUser = await User.findById(userId).select('expoPushToken');
  if (targetUser) {
    sendPushIfEligible(targetUser, {
      title,
      message,
      data: { bookingId: bookingId ? bookingId.toString() : null, type },
    });
  }

  return notification;
};

const notifyAdmins = async ({ title, message, type = 'system', bookingId = null, metadata = {} }) => {
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id expoPushToken');
  if (!admins.length) return [];

  const docs = await Notification.insertMany(
    admins.map((admin) => ({
      userId: admin._id,
      title,
      message,
      type,
      bookingId,
      metadata,
    }))
  );

  docs.forEach((doc, idx) => {
    const admin = admins[idx];
    emitToUser(admin._id, 'notification:new', doc);
    sendPushIfEligible(admin, {
      title,
      message,
      data: { bookingId: bookingId ? bookingId.toString() : null, type },
    });
  });

  return docs;
};

module.exports = {
  createNotification,
  notifyAdmins,
};
