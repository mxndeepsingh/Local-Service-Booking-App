const express = require('express');
const {
  getServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
  uploadServiceImage,
} = require('../controllers/serviceController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const upload = require('../middleware/uploadMiddleware');
const { createServiceSchema, updateServiceSchema } = require('../utils/validators');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.get('/', getServices);
router.post(
  '/upload',
  protect,
  authorize(ROLES.ADMIN),
  upload.single('image'),
  uploadServiceImage
);
router.get('/:id', getServiceById);
router.post('/', protect, authorize(ROLES.ADMIN), validate(createServiceSchema), createService);
router.put('/:id', protect, authorize(ROLES.ADMIN), validate(updateServiceSchema), updateService);
router.delete('/:id', protect, authorize(ROLES.ADMIN), deleteService);

module.exports = router;
