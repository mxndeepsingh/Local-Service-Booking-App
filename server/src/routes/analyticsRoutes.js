const express = require('express');
const {
  getAdminAnalytics,
  getServiceBoyAnalytics,
} = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.use(protect);
router.get('/admin', authorize(ROLES.ADMIN), getAdminAnalytics);
router.get('/service-boy', authorize(ROLES.SERVICE_BOY), getServiceBoyAnalytics);

module.exports = router;
