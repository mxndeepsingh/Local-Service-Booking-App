const User = require('../models/User');
const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../utils/constants');

// GET /api/users
const getUsers = async (req, res, next) => {
  try {
    const { role, search, isActive, page = 1, limit = 30 } = req.query;
    const filter = {};

    if (role) filter.role = role;
    if (isActive === 'true') filter.isActive = true;
    if (isActive === 'false') filter.isActive = false;

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 30));
    const skip = (pageNum - 1) * limitNum;

    const [users, total] = await Promise.all([
      User.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      User.countDocuments(filter),
    ]);

    // Enrich with booking counts for Admin tables
    const userIds = users.map((u) => u._id);
    const [customerCounts, boyCounts] = await Promise.all([
      Booking.aggregate([
        { $match: { customerId: { $in: userIds } } },
        { $group: { _id: '$customerId', totalBookings: { $sum: 1 }, totalSpent: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, '$price', 0] } } } },
      ]),
      Booking.aggregate([
        { $match: { serviceBoyId: { $in: userIds } } },
        {
          $group: {
            _id: '$serviceBoyId',
            assignedCount: { $sum: 1 },
            activeCount: {
              $sum: {
                $cond: [{ $in: ['$status', ['assigned', 'accepted', 'on_the_way', 'in_progress']] }, 1, 0],
              },
            },
            completedCount: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          },
        },
      ]),
    ]);

    const customerMap = new Map(customerCounts.map((c) => [c._id.toString(), c]));
    const boyMap = new Map(boyCounts.map((b) => [b._id.toString(), b]));

    const enriched = users.map((u) => {
      const obj = u.toObject();
      if (u.role === ROLES.CUSTOMER) {
        const stats = customerMap.get(u._id.toString()) || { totalBookings: 0, totalSpent: 0 };
        obj.stats = stats;
      } else if (u.role === ROLES.SERVICE_BOY) {
        const stats = boyMap.get(u._id.toString()) || {
          assignedCount: 0,
          activeCount: 0,
          completedCount: 0,
        };
        obj.stats = stats;
      }
      return obj;
    });

    res.json({
      success: true,
      users: enriched,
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

// GET /api/users/:id
const getUserById = async (req, res, next) => {
  try {
    if (req.user.role !== ROLES.ADMIN && req.user._id.toString() !== req.params.id) {
      return next(new ApiError(403, 'Not authorized to view this profile'));
    }

    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return next(new ApiError(404, 'User not found'));
    }

    const bookingFilter =
      user.role === ROLES.SERVICE_BOY ? { serviceBoyId: user._id } : { customerId: user._id };

    const bookings = await Booking.find(bookingFilter)
      .populate('serviceId', 'name price image')
      .populate('customerId', 'name phone')
      .populate('serviceBoyId', 'name phone')
      .sort({ createdAt: -1 })
      .limit(25);

    res.json({ success: true, user, bookings });
  } catch (error) {
    next(error);
  }
};

// POST /api/users/service-boys (Admin creates a service boy)
const createServiceBoy = async (req, res, next) => {
  try {
    const { name, email, password, phone, specialization, bio, avatar } = req.body;
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return next(new ApiError(409, 'Email is already registered'));
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      phone,
      role: ROLES.SERVICE_BOY,
      specialization: specialization || [],
      bio: bio || '',
      avatar: avatar || '',
      isActive: true,
      isProfileComplete: true,
    });

    const userObj = user.toObject();
    delete userObj.password;

    res.status(201).json({
      success: true,
      message: 'Service boy created successfully',
      user: userObj,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/users/:id
const updateUser = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === ROLES.ADMIN;
    const isSelf = req.user._id.toString() === req.params.id;

    if (!isAdmin && !isSelf) {
      return next(new ApiError(403, 'Not authorized to update this user'));
    }

    const updates = { ...req.body };
    // Non-admins cannot change isActive or privileged fields
    if (!isAdmin) {
      delete updates.isActive;
    }

    const user = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).select('-password');

    if (!user) {
      return next(new ApiError(404, 'User not found'));
    }

    res.json({
      success: true,
      message: 'User updated successfully',
      user,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUsers,
  getUserById,
  createServiceBoy,
  updateUser,
};
