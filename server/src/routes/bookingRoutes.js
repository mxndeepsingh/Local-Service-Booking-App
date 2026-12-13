const express = require('express');
const {
  createBooking,
  getBookings,
  getBookingById,
  assignServiceBoy,
  updateBookingStatus,
} = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const {
  createBookingSchema,
  updateBookingStatusSchema,
  assignBookingSchema,
} = require('../utils/validators');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.use(protect);
router.post('/', authorize(ROLES.CUSTOMER), validate(createBookingSchema), createBooking);
router.get('/', getBookings);
router.get('/:id', getBookingById);
router.put(
  '/:id/assign',
  authorize(ROLES.ADMIN),
  validate(assignBookingSchema),
  assignServiceBoy
);
router.put('/:id/status', validate(updateBookingStatusSchema), updateBookingStatus);

module.exports = router;
