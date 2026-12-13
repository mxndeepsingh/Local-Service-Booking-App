const express = require('express');
const {
  createReview,
  getReviews,
  respondToReview,
} = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { createReviewSchema, respondReviewSchema } = require('../utils/validators');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.get('/', getReviews);
router.post('/', protect, authorize(ROLES.CUSTOMER), validate(createReviewSchema), createReview);
router.put(
  '/:id/respond',
  protect,
  authorize(ROLES.ADMIN),
  validate(respondReviewSchema),
  respondToReview
);

module.exports = router;
