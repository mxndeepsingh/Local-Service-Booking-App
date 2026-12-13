const Booking = require('../models/Booking');
const Service = require('../models/Service');
const Address = require('../models/Address');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const {
  ROLES,
  BOOKING_STATUS,
  STATUS_TRANSITIONS,
  STATUS_LABELS,
} = require('../utils/constants');
const { emitToUser, emitToRole } = require('../sockets/socketManager');
const { createNotification, notifyAdmins } = require('../services/notificationService');

const populateBooking = (query) =>
  query
    .populate('customerId', 'name email phone avatar')
    .populate('serviceBoyId', 'name email phone avatar rating completedJobs specialization')
    .populate({
      path: 'serviceId',
      select: 'name price durationMinutes image categoryId description',
      populate: { path: 'categoryId', select: 'name slug icon color' },
    });

const generateBookingCode = () => {
  const num = Math.floor(10000 + Math.random() * 90000);
  const suffix = String(Date.now()).slice(-3);
  return `SH-${num}${suffix}`;
};

const formatFullAddress = (addr) => {
  if (addr.fullAddress && addr.fullAddress.trim()) return addr.fullAddress.trim();
  return [addr.apartment, addr.street, addr.landmark, addr.city, addr.state, addr.postalCode]
    .filter(Boolean)
    .join(', ');
};

// POST /api/bookings
const createBooking = async (req, res, next) => {
  try {
    const { serviceId, addressId, address, scheduledDate, scheduledTime, instructions, paymentMethod } =
      req.body;

    const service = await Service.findById(serviceId).populate('categoryId', 'name');
    if (!service || !service.isActive) {
      return next(new ApiError(404, 'Selected service is not available'));
    }

    let resolvedAddress = null;

    if (addressId) {
      const savedAddress = await Address.findOne({ _id: addressId, userId: req.user._id });
      if (!savedAddress) {
        return next(new ApiError(404, 'Selected address not found'));
      }
      resolvedAddress = {
        label: savedAddress.label,
        fullName: savedAddress.fullName,
        phone: savedAddress.phone,
        street: savedAddress.street,
        apartment: savedAddress.apartment,
        city: savedAddress.city,
        state: savedAddress.state,
        postalCode: savedAddress.postalCode,
        landmark: savedAddress.landmark,
        latitude: savedAddress.latitude,
        longitude: savedAddress.longitude,
        fullAddress: formatFullAddress(savedAddress),
      };
    } else if (address) {
      resolvedAddress = {
        label: address.label || 'Home',
        fullName: address.fullName || req.user.name,
        phone: address.phone || req.user.phone || '',
        street: address.street,
        apartment: address.apartment || '',
        city: address.city,
        state: address.state || '',
        postalCode: address.postalCode || '',
        landmark: address.landmark || '',
        latitude: address.latitude ?? null,
        longitude: address.longitude ?? null,
        fullAddress: formatFullAddress(address),
      };
    } else {
      return next(new ApiError(400, 'Please select or enter a service address'));
    }

    const booking = await Booking.create({
      bookingCode: generateBookingCode(),
      customerId: req.user._id,
      serviceId: service._id,
      addressId: addressId || null,
      address: resolvedAddress,
      scheduledDate,
      scheduledTime,
      price: service.price,
      instructions: instructions || '',
      status: BOOKING_STATUS.PENDING,
      paymentMethod: paymentMethod || 'cash',
      paymentStatus: 'pending',
      statusHistory: [
        {
          status: BOOKING_STATUS.PENDING,
          changedBy: req.user._id,
          role: req.user.role,
          note: 'Booking placed by customer',
        },
      ],
    });

    const populated = await populateBooking(Booking.findById(booking._id));

    // Real-time event to admins and customer
    emitToRole(ROLES.ADMIN, 'booking:new', populated);
    emitToUser(req.user._id, 'booking:new', populated);

    // Persistent notifications
    await Promise.all([
      createNotification({
        userId: req.user._id,
        title: 'Booking Placed',
        message: `Your booking ${booking.bookingCode} for ${service.name} has been placed for ${scheduledDate} at ${scheduledTime}.`,
        type: 'booking_placed',
        bookingId: booking._id,
      }),
      notifyAdmins({
        title: 'New Booking Received',
        message: `${req.user.name} booked ${service.name} (${booking.bookingCode}) for ${scheduledDate} at ${scheduledTime}.`,
        type: 'booking_placed',
        bookingId: booking._id,
      }),
    ]);

    res.status(201).json({
      success: true,
      message: 'Booking placed successfully',
      booking: populated,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/bookings
const getBookings = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 20, today } = req.query;
    const filter = {};

    // Role-based data scoping (never trust client query userId)
    if (req.user.role === ROLES.CUSTOMER) {
      filter.customerId = req.user._id;
    } else if (req.user.role === ROLES.SERVICE_BOY) {
      filter.serviceBoyId = req.user._id;
    } else if (req.user.role === ROLES.ADMIN) {
      if (req.query.customerId) filter.customerId = req.query.customerId;
      if (req.query.serviceBoyId) filter.serviceBoyId = req.query.serviceBoyId;
    }

    if (status && status !== 'all') {
      if (status === 'active') {
        filter.status = {
          $in: [
            BOOKING_STATUS.CONFIRMED,
            BOOKING_STATUS.ASSIGNED,
            BOOKING_STATUS.ACCEPTED,
            BOOKING_STATUS.ON_THE_WAY,
            BOOKING_STATUS.IN_PROGRESS,
          ],
        };
      } else if (status.includes(',')) {
        filter.status = { $in: status.split(',').map((s) => s.trim()) };
      } else {
        filter.status = status;
      }
    }

    if (today === 'true') {
      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
        now.getDate()
      ).padStart(2, '0')}`;
      filter.scheduledDate = todayStr;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      const [matchingUsers, matchingServices] = await Promise.all([
        User.find({ $or: [{ name: regex }, { email: regex }, { phone: regex }] }).select('_id'),
        Service.find({ name: regex }).select('_id'),
      ]);
      const userIds = matchingUsers.map((u) => u._id);
      const serviceIds = matchingServices.map((s) => s._id);

      filter.$or = [
        { bookingCode: regex },
        { 'address.fullAddress': regex },
        { customerId: { $in: userIds } },
        { serviceBoyId: { $in: userIds } },
        { serviceId: { $in: serviceIds } },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [bookings, total] = await Promise.all([
      populateBooking(
        Booking.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum)
      ),
      Booking.countDocuments(filter),
    ]);

    res.json({
      success: true,
      bookings,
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

// GET /api/bookings/:id
const getBookingById = async (req, res, next) => {
  try {
    const booking = await populateBooking(Booking.findById(req.params.id));
    if (!booking) {
      return next(new ApiError(404, 'Booking not found'));
    }

    // Ownership validation
    const isCustomerOwner =
      req.user.role === ROLES.CUSTOMER &&
      booking.customerId?._id.toString() === req.user._id.toString();
    const isAssignedBoy =
      req.user.role === ROLES.SERVICE_BOY &&
      booking.serviceBoyId?._id.toString() === req.user._id.toString();
    const isAdmin = req.user.role === ROLES.ADMIN;

    if (!isCustomerOwner && !isAssignedBoy && !isAdmin) {
      return next(new ApiError(403, 'You are not authorized to view this booking'));
    }

    res.json({ success: true, booking });
  } catch (error) {
    next(error);
  }
};

// PUT /api/bookings/:id/assign
const assignServiceBoy = async (req, res, next) => {
  try {
    const { serviceBoyId, note } = req.body;

    const [booking, serviceBoy] = await Promise.all([
      Booking.findById(req.params.id),
      User.findOne({ _id: serviceBoyId, role: ROLES.SERVICE_BOY }),
    ]);

    if (!booking) {
      return next(new ApiError(404, 'Booking not found'));
    }
    if (!serviceBoy) {
      return next(new ApiError(404, 'Service boy not found'));
    }
    if (!serviceBoy.isActive) {
      return next(new ApiError(400, 'Selected service boy account is inactive'));
    }

    // Prevent invalid assignment on terminal or in-progress bookings
    const assignableStatuses = [
      BOOKING_STATUS.PENDING,
      BOOKING_STATUS.CONFIRMED,
      BOOKING_STATUS.ASSIGNED,
      BOOKING_STATUS.REJECTED,
    ];
    if (!assignableStatuses.includes(booking.status)) {
      return next(
        new ApiError(400, `Cannot assign service boy when booking is ${booking.status}`)
      );
    }

    // Prevent duplicate assignment to the exact same service boy if already assigned
    if (
      booking.status === BOOKING_STATUS.ASSIGNED &&
      booking.serviceBoyId &&
      booking.serviceBoyId.toString() === serviceBoyId
    ) {
      return next(new ApiError(409, 'This service boy is already assigned to this booking'));
    }

    const previousBoyId = booking.serviceBoyId ? booking.serviceBoyId.toString() : null;

    booking.serviceBoyId = serviceBoy._id;
    booking.status = BOOKING_STATUS.ASSIGNED;
    booking.rejectionReason = '';
    booking.statusHistory.push({
      status: BOOKING_STATUS.ASSIGNED,
      changedBy: req.user._id,
      role: req.user.role,
      note: note || `Assigned to ${serviceBoy.name}`,
    });

    await booking.save();
    const populated = await populateBooking(Booking.findById(booking._id));

    // Real-time events
    emitToUser(serviceBoy._id, 'booking:assigned', populated);
    emitToUser(booking.customerId, 'booking:assigned', populated);
    emitToUser(booking.customerId, 'booking:statusUpdated', populated);
    emitToRole(ROLES.ADMIN, 'booking:assigned', populated);
    if (previousBoyId && previousBoyId !== serviceBoy._id.toString()) {
      emitToUser(previousBoyId, 'booking:statusUpdated', populated);
    }

    // Notifications
    await Promise.all([
      createNotification({
        userId: serviceBoy._id,
        title: 'New Job Assigned',
        message: `You have been assigned booking ${booking.bookingCode} (${populated.serviceId?.name}) on ${booking.scheduledDate} at ${booking.scheduledTime}.`,
        type: 'booking_assigned',
        bookingId: booking._id,
      }),
      createNotification({
        userId: booking.customerId,
        title: 'Technician Assigned',
        message: `${serviceBoy.name} has been assigned to your booking ${booking.bookingCode}.`,
        type: 'booking_assigned',
        bookingId: booking._id,
      }),
    ]);

    res.json({
      success: true,
      message: `Assigned to ${serviceBoy.name}`,
      booking: populated,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/bookings/:id/status
const updateBookingStatus = async (req, res, next) => {
  try {
    const { status: nextStatus, note, reason, paymentStatus } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return next(new ApiError(404, 'Booking not found'));
    }

    // Ownership checks
    if (req.user.role === ROLES.CUSTOMER) {
      if (booking.customerId.toString() !== req.user._id.toString()) {
        return next(new ApiError(403, 'You do not own this booking'));
      }
    } else if (req.user.role === ROLES.SERVICE_BOY) {
      if (!booking.serviceBoyId || booking.serviceBoyId.toString() !== req.user._id.toString()) {
        return next(new ApiError(403, 'This booking is not assigned to you'));
      }
    }

    // Validate transition matrix
    const allowedTransitions = STATUS_TRANSITIONS[booking.status] || {};
    const allowedRoles = allowedTransitions[nextStatus];

    if (!allowedRoles) {
      return next(
        new ApiError(
          400,
          `Invalid status transition from "${booking.status}" to "${nextStatus}"`
        )
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Role "${req.user.role}" cannot change booking from "${booking.status}" to "${nextStatus}"`
        )
      );
    }

    booking.status = nextStatus;

    if (nextStatus === BOOKING_STATUS.REJECTED) {
      booking.rejectionReason = reason || note || 'Rejected';
    }
    if (nextStatus === BOOKING_STATUS.CANCELLED) {
      booking.cancellationReason = reason || note || 'Cancelled';
    }
    if (nextStatus === BOOKING_STATUS.COMPLETED) {
      booking.completedAt = new Date();
      // Cash on Service Completion marks payment as paid unless specified otherwise
      booking.paymentStatus = paymentStatus || 'paid';
      if (!booking.paymentDetails) booking.paymentDetails = {};
      booking.paymentDetails.paidAt = new Date();
      if (booking.serviceBoyId) {
        await User.findByIdAndUpdate(booking.serviceBoyId, { $inc: { completedJobs: 1 } });
      }
    } else if (paymentStatus && req.user.role === ROLES.ADMIN) {
      booking.paymentStatus = paymentStatus;
    }

    booking.statusHistory.push({
      status: nextStatus,
      changedBy: req.user._id,
      role: req.user.role,
      note: note || reason || `Status updated to ${STATUS_LABELS[nextStatus] || nextStatus}`,
    });

    await booking.save();
    const populated = await populateBooking(Booking.findById(booking._id));

    // Emit specific Socket.IO events + general booking:statusUpdated
    const recipients = new Set([booking.customerId.toString()]);
    if (booking.serviceBoyId) {
      recipients.add(booking.serviceBoyId.toString());
    }

    const emitAll = (eventName) => {
      emitToRole(ROLES.ADMIN, eventName, populated);
      recipients.forEach((uid) => emitToUser(uid, eventName, populated));
    };

    emitAll('booking:statusUpdated');
    if (nextStatus === BOOKING_STATUS.ACCEPTED) emitAll('booking:accepted');
    if (nextStatus === BOOKING_STATUS.REJECTED) emitAll('booking:rejected');
    if (nextStatus === BOOKING_STATUS.COMPLETED) emitAll('booking:completed');
    if (nextStatus === BOOKING_STATUS.CANCELLED) emitAll('booking:cancelled');

    // Notifications by transition
    const notifJobs = [];
    const svcName = populated.serviceId?.name || 'Service';

    if (nextStatus === BOOKING_STATUS.CONFIRMED) {
      notifJobs.push(
        createNotification({
          userId: booking.customerId,
          title: 'Booking Confirmed',
          message: `Your booking ${booking.bookingCode} for ${svcName} has been confirmed by admin.`,
          type: 'booking_confirmed',
          bookingId: booking._id,
        })
      );
    } else if (nextStatus === BOOKING_STATUS.ACCEPTED) {
      notifJobs.push(
        createNotification({
          userId: booking.customerId,
          title: 'Technician Accepted Job',
          message: `${populated.serviceBoyId?.name || 'Your technician'} accepted booking ${booking.bookingCode}.`,
          type: 'booking_accepted',
          bookingId: booking._id,
        }),
        notifyAdmins({
          title: 'Assignment Accepted',
          message: `${populated.serviceBoyId?.name || 'Technician'} accepted booking ${booking.bookingCode}.`,
          type: 'booking_accepted',
          bookingId: booking._id,
        })
      );
    } else if (nextStatus === BOOKING_STATUS.REJECTED) {
      if (req.user.role === ROLES.SERVICE_BOY) {
        notifJobs.push(
          notifyAdmins({
            title: 'Assignment Rejected',
            message: `${populated.serviceBoyId?.name || 'Technician'} rejected booking ${booking.bookingCode}. Please reassign.`,
            type: 'booking_rejected',
            bookingId: booking._id,
          })
        );
      } else {
        notifJobs.push(
          createNotification({
            userId: booking.customerId,
            title: 'Booking Rejected',
            message: `Your booking ${booking.bookingCode} was rejected.${booking.rejectionReason ? ` Reason: ${booking.rejectionReason}` : ''}`,
            type: 'booking_rejected',
            bookingId: booking._id,
          })
        );
      }
    } else if (nextStatus === BOOKING_STATUS.ON_THE_WAY) {
      notifJobs.push(
        createNotification({
          userId: booking.customerId,
          title: 'Technician On The Way',
          message: `${populated.serviceBoyId?.name || 'Your technician'} is on the way for ${booking.bookingCode}.`,
          type: 'status_updated',
          bookingId: booking._id,
        })
      );
    } else if (nextStatus === BOOKING_STATUS.IN_PROGRESS) {
      notifJobs.push(
        createNotification({
          userId: booking.customerId,
          title: 'Work Started',
          message: `Work has started on your booking ${booking.bookingCode} (${svcName}).`,
          type: 'status_updated',
          bookingId: booking._id,
        })
      );
    } else if (nextStatus === BOOKING_STATUS.COMPLETED) {
      notifJobs.push(
        createNotification({
          userId: booking.customerId,
          title: 'Service Completed',
          message: `Your booking ${booking.bookingCode} (${svcName}) is complete! Cash collected: $${booking.price}.`,
          type: 'booking_completed',
          bookingId: booking._id,
        }),
        notifyAdmins({
          title: 'Booking Completed',
          message: `Booking ${booking.bookingCode} has been completed by ${populated.serviceBoyId?.name || 'admin'}.`,
          type: 'booking_completed',
          bookingId: booking._id,
        })
      );
    } else if (nextStatus === BOOKING_STATUS.CANCELLED) {
      if (req.user.role !== ROLES.CUSTOMER) {
        notifJobs.push(
          createNotification({
            userId: booking.customerId,
            title: 'Booking Cancelled',
            message: `Your booking ${booking.bookingCode} has been cancelled.`,
            type: 'booking_cancelled',
            bookingId: booking._id,
          })
        );
      }
      if (req.user.role !== ROLES.ADMIN) {
        notifJobs.push(
          notifyAdmins({
            title: 'Booking Cancelled',
            message: `Booking ${booking.bookingCode} was cancelled by ${req.user.name}.`,
            type: 'booking_cancelled',
            bookingId: booking._id,
          })
        );
      }
      if (booking.serviceBoyId && req.user.role !== ROLES.SERVICE_BOY) {
        notifJobs.push(
          createNotification({
            userId: booking.serviceBoyId,
            title: 'Job Cancelled',
            message: `Booking ${booking.bookingCode} has been cancelled.`,
            type: 'booking_cancelled',
            bookingId: booking._id,
          })
        );
      }
    }

    await Promise.all(notifJobs);

    res.json({
      success: true,
      message: `Booking status updated to ${STATUS_LABELS[nextStatus] || nextStatus}`,
      booking: populated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createBooking,
  getBookings,
  getBookingById,
  assignServiceBoy,
  updateBookingStatus,
};
