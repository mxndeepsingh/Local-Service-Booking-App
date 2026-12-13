const Booking = require('../models/Booking');
const User = require('../models/User');
const Service = require('../models/Service');
const Review = require('../models/Review');
const { ROLES, BOOKING_STATUS } = require('../utils/constants');

// GET /api/analytics/admin
const getAdminAnalytics = async (req, res, next) => {
  try {
    const [
      totalCustomers,
      totalServiceBoys,
      totalBookings,
      pendingBookings,
      completedBookings,
      activeBookings,
      openComplaints,
      revenueAgg,
      recentBookings,
      dailyTrend,
      categoryBreakdown,
    ] = await Promise.all([
      User.countDocuments({ role: ROLES.CUSTOMER }),
      User.countDocuments({ role: ROLES.SERVICE_BOY }),
      Booking.countDocuments(),
      Booking.countDocuments({ status: BOOKING_STATUS.PENDING }),
      Booking.countDocuments({ status: BOOKING_STATUS.COMPLETED }),
      Booking.countDocuments({
        status: {
          $in: [
            BOOKING_STATUS.CONFIRMED,
            BOOKING_STATUS.ASSIGNED,
            BOOKING_STATUS.ACCEPTED,
            BOOKING_STATUS.ON_THE_WAY,
            BOOKING_STATUS.IN_PROGRESS,
          ],
        },
      }),
      Review.countDocuments({ isComplaint: true, complaintStatus: 'open' }),
      Booking.aggregate([
        { $match: { status: BOOKING_STATUS.COMPLETED } },
        { $group: { _id: null, totalRevenue: { $sum: '$price' } } },
      ]),
      Booking.find()
        .populate('customerId', 'name email phone')
        .populate('serviceId', 'name price image')
        .populate('serviceBoyId', 'name phone')
        .sort({ createdAt: -1 })
        .limit(8),
      Booking.aggregate([
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            bookings: { $sum: 1 },
            completed: {
              $sum: { $cond: [{ $eq: ['$status', BOOKING_STATUS.COMPLETED] }, 1, 0] },
            },
            revenue: {
              $sum: { $cond: [{ $eq: ['$status', BOOKING_STATUS.COMPLETED] }, '$price', 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 14 },
      ]),
      Booking.aggregate([
        {
          $lookup: {
            from: 'services',
            localField: 'serviceId',
            foreignField: '_id',
            as: 'service',
          },
        },
        { $unwind: '$service' },
        {
          $lookup: {
            from: 'categories',
            localField: 'service.categoryId',
            foreignField: '_id',
            as: 'category',
          },
        },
        { $unwind: '$category' },
        {
          $group: {
            _id: '$category.name',
            color: { $first: '$category.color' },
            count: { $sum: 1 },
            revenue: {
              $sum: { $cond: [{ $eq: ['$status', BOOKING_STATUS.COMPLETED] }, '$price', 0] },
            },
          },
        },
        { $sort: { count: -1 } },
      ]),
    ]);

    const totalRevenue = revenueAgg[0]?.totalRevenue || 0;

    res.json({
      success: true,
      summary: {
        totalCustomers,
        totalServiceBoys,
        totalBookings,
        pendingBookings,
        activeBookings,
        completedBookings,
        openComplaints,
        totalRevenue,
      },
      recentBookings,
      dailyTrend,
      categoryBreakdown,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/analytics/service-boy
const getServiceBoyAnalytics = async (req, res, next) => {
  try {
    const boyId = req.user._id;
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;

    const [
      todaysJobs,
      pendingAssignments,
      acceptedJobs,
      activeJobs,
      completedJobs,
      earningsAgg,
      recentCompleted,
    ] = await Promise.all([
      Booking.find({
        serviceBoyId: boyId,
        scheduledDate: todayStr,
        status: { $nin: [BOOKING_STATUS.CANCELLED, BOOKING_STATUS.REJECTED] },
      })
        .populate('customerId', 'name phone avatar')
        .populate('serviceId', 'name price durationMinutes image')
        .sort({ scheduledTime: 1 }),
      Booking.countDocuments({ serviceBoyId: boyId, status: BOOKING_STATUS.ASSIGNED }),
      Booking.countDocuments({ serviceBoyId: boyId, status: BOOKING_STATUS.ACCEPTED }),
      Booking.countDocuments({
        serviceBoyId: boyId,
        status: { $in: [BOOKING_STATUS.ON_THE_WAY, BOOKING_STATUS.IN_PROGRESS] },
      }),
      Booking.countDocuments({ serviceBoyId: boyId, status: BOOKING_STATUS.COMPLETED }),
      Booking.aggregate([
        { $match: { serviceBoyId: boyId, status: BOOKING_STATUS.COMPLETED } },
        {
          $group: {
            _id: null,
            totalEarnings: { $sum: '$price' },
            count: { $sum: 1 },
          },
        },
      ]),
      Booking.find({ serviceBoyId: boyId, status: BOOKING_STATUS.COMPLETED })
        .populate('customerId', 'name')
        .populate('serviceId', 'name price')
        .sort({ completedAt: -1 })
        .limit(10),
    ]);

    const totalEarnings = earningsAgg[0]?.totalEarnings || 0;

    res.json({
      success: true,
      summary: {
        todaysCount: todaysJobs.length,
        pendingAssignments,
        acceptedJobs,
        activeJobs,
        completedJobs,
        totalEarnings,
      },
      todaysJobs,
      recentCompleted,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminAnalytics,
  getServiceBoyAnalytics,
};
