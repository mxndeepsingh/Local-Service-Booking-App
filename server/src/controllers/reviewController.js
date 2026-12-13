const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Service = require('../models/Service');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { BOOKING_STATUS, ROLES } = require('../utils/constants');
const { notifyAdmins } = require('../services/notificationService');

// POST /api/reviews
const createReview = async (req, res, next) => {
  try {
    const { bookingId, rating, comment, isComplaint } = req.body;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return next(new ApiError(404, 'Booking not found'));
    }
    if (booking.customerId.toString() !== req.user._id.toString()) {
      return next(new ApiError(403, 'You can only review your own bookings'));
    }
    if (booking.status !== BOOKING_STATUS.COMPLETED && !isComplaint) {
      return next(new ApiError(400, 'Reviews can only be submitted for completed bookings'));
    }

    const existing = await Review.findOne({ bookingId });
    if (existing) {
      return next(new ApiError(409, 'You have already submitted feedback for this booking'));
    }

    const review = await Review.create({
      bookingId: booking._id,
      customerId: req.user._id,
      serviceId: booking.serviceId,
      serviceBoyId: booking.serviceBoyId || null,
      rating,
      comment,
      isComplaint: Boolean(isComplaint),
      complaintStatus: isComplaint ? 'open' : 'none',
    });

    booking.isReviewed = true;
    await booking.save();

    // Recalculate service average rating
    const svcStats = await Review.aggregate([
      { $match: { serviceId: booking.serviceId } },
      { $group: { _id: '$serviceId', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    if (svcStats[0]) {
      await Service.findByIdAndUpdate(booking.serviceId, {
        rating: Number(svcStats[0].avg.toFixed(1)),
        reviewCount: svcStats[0].count,
      });
    }

    // Recalculate service boy average rating
    if (booking.serviceBoyId) {
      const boyStats = await Review.aggregate([
        { $match: { serviceBoyId: booking.serviceBoyId } },
        { $group: { _id: '$serviceBoyId', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
      ]);
      if (boyStats[0]) {
        await User.findByIdAndUpdate(booking.serviceBoyId, {
          rating: Number(boyStats[0].avg.toFixed(1)),
          totalRatings: boyStats[0].count,
        });
      }
    }

    if (isComplaint) {
      await notifyAdmins({
        title: 'New Customer Complaint',
        message: `${req.user.name} filed a complaint on booking ${booking.bookingCode}.`,
        type: 'system',
        bookingId: booking._id,
      });
    }

    const populated = await Review.findById(review._id)
      .populate('customerId', 'name email avatar')
      .populate('serviceId', 'name image')
      .populate('serviceBoyId', 'name')
      .populate('bookingId', 'bookingCode');

    res.status(201).json({
      success: true,
      message: isComplaint ? 'Complaint submitted successfully' : 'Thank you for your review!',
      review: populated,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/reviews
const getReviews = async (req, res, next) => {
  try {
    const { serviceId, serviceBoyId, complaintsOnly, page = 1, limit = 30 } = req.query;
    const filter = {};

    if (serviceId) filter.serviceId = serviceId;
    if (serviceBoyId) filter.serviceBoyId = serviceBoyId;
    if (complaintsOnly === 'true') filter.isComplaint = true;

    if (req.user?.role === ROLES.SERVICE_BOY) {
      filter.serviceBoyId = req.user._id;
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 30));
    const skip = (pageNum - 1) * limitNum;

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .populate('customerId', 'name email avatar')
        .populate('serviceId', 'name image')
        .populate('serviceBoyId', 'name')
        .populate('bookingId', 'bookingCode scheduledDate')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Review.countDocuments(filter),
    ]);

    res.json({
      success: true,
      reviews,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/reviews/:id/respond (Admin responds / resolves complaint)
const respondToReview = async (req, res, next) => {
  try {
    const { complaintStatus, adminResponse } = req.body;
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      {
        adminResponse,
        ...(complaintStatus ? { complaintStatus } : { complaintStatus: 'resolved' }),
      },
      { new: true }
    )
      .populate('customerId', 'name email avatar')
      .populate('serviceId', 'name')
      .populate('serviceBoyId', 'name')
      .populate('bookingId', 'bookingCode');

    if (!review) {
      return next(new ApiError(404, 'Review not found'));
    }

    res.json({ success: true, message: 'Response saved', review });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createReview,
  getReviews,
  respondToReview,
};
