const express = require('express');
const {
  getUsers,
  getUserById,
  createServiceBoy,
  updateUser,
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { createServiceBoySchema, updateUserSchema } = require('../utils/validators');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.use(protect);
router.get('/', authorize(ROLES.ADMIN), getUsers);
router.post(
  '/service-boys',
  authorize(ROLES.ADMIN),
  validate(createServiceBoySchema),
  createServiceBoy
);
router.get('/:id', getUserById);
router.put('/:id', validate(updateUserSchema), updateUser);

module.exports = router;
