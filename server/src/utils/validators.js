const { z } = require('zod');
const { BOOKING_STATUSES } = require('../models/Booking');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  phone: z.string().trim().min(7, 'Valid phone number is required').max(20).optional().or(z.literal('')),
});

const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
});

const resetPasswordSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
  code: z.string().trim().min(4, 'Verification code is required'),
  newPassword: z.string().min(6, 'Password must be at least 6 characters'),
});

const createServiceSchema = z.object({
  name: z.string().trim().min(2, 'Service name is required').max(120),
  categoryId: z.string().min(1, 'Category is required'),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
  price: z.coerce.number().min(0, 'Price must be 0 or greater'),
  durationMinutes: z.coerce.number().int().min(15, 'Duration must be at least 15 minutes').default(60),
  image: z.string().trim().optional().default(''),
  features: z.array(z.string().trim()).optional().default([]),
  isActive: z.boolean().optional().default(true),
  isPopular: z.boolean().optional().default(false),
  isRecommended: z.boolean().optional().default(false),
});

const updateServiceSchema = createServiceSchema.partial();

const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().optional().default(''),
  icon: z.string().trim().optional().default('wrench'),
  color: z.string().trim().optional().default('#2563EB'),
  image: z.string().trim().optional().default(''),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.coerce.number().int().optional().default(0),
});

const addressPayloadSchema = z.object({
  label: z.enum(['Home', 'Work', 'Other']).default('Home'),
  fullName: z.string().trim().min(2, 'Contact name is required'),
  phone: z.string().trim().min(7, 'Phone number is required'),
  street: z.string().trim().min(3, 'Street address is required'),
  apartment: z.string().trim().optional().default(''),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().optional().default(''),
  postalCode: z.string().trim().optional().default(''),
  landmark: z.string().trim().optional().default(''),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  isDefault: z.boolean().optional().default(false),
});

const createBookingSchema = z.object({
  serviceId: z.string().min(1, 'Service ID is required'),
  addressId: z.string().optional().nullable(),
  address: z
    .object({
      label: z.string().optional().default('Home'),
      fullName: z.string().optional().default(''),
      phone: z.string().optional().default(''),
      street: z.string().trim().min(3, 'Street address is required'),
      apartment: z.string().optional().default(''),
      city: z.string().trim().min(2, 'City is required'),
      state: z.string().optional().default(''),
      postalCode: z.string().optional().default(''),
      landmark: z.string().optional().default(''),
      fullAddress: z.string().optional(),
      latitude: z.number().nullable().optional(),
      longitude: z.number().nullable().optional(),
    })
    .optional(),
  scheduledDate: z.string().trim().min(4, 'Scheduled date is required'),
  scheduledTime: z.string().trim().min(2, 'Scheduled time is required'),
  instructions: z.string().trim().max(500).optional().default(''),
  paymentMethod: z.enum(['cash', 'razorpay']).optional().default('cash'),
});

const updateBookingStatusSchema = z.object({
  status: z.enum(BOOKING_STATUSES),
  note: z.string().trim().max(300).optional().default(''),
  reason: z.string().trim().max(300).optional().default(''),
  paymentStatus: z.enum(['pending', 'paid']).optional(),
});

const assignBookingSchema = z.object({
  serviceBoyId: z.string().min(1, 'Service boy ID is required'),
  note: z.string().trim().max(300).optional().default(''),
});

const createServiceBoySchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(6).max(100),
  phone: z.string().trim().min(7).max(20),
  specialization: z.array(z.string().trim()).optional().default([]),
  bio: z.string().trim().max(300).optional().default(''),
  avatar: z.string().trim().optional().default(''),
});

const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(20).optional(),
  avatar: z.string().trim().optional(),
  isActive: z.boolean().optional(),
  isProfileComplete: z.boolean().optional(),
  specialization: z.array(z.string().trim()).optional(),
  bio: z.string().trim().max(300).optional(),
});

const createReviewSchema = z.object({
  bookingId: z.string().min(1, 'Booking ID is required'),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().default(''),
  isComplaint: z.boolean().optional().default(false),
});

const respondReviewSchema = z.object({
  complaintStatus: z.enum(['none', 'open', 'resolved']).optional(),
  adminResponse: z.string().trim().min(1, 'Response message is required').max(1000),
});

module.exports = {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  createServiceSchema,
  updateServiceSchema,
  createCategorySchema,
  addressPayloadSchema,
  createBookingSchema,
  updateBookingStatusSchema,
  assignBookingSchema,
  createServiceBoySchema,
  updateUserSchema,
  createReviewSchema,
  respondReviewSchema,
};
