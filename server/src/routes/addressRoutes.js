const express = require('express');
const {
  getMyAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
} = require('../controllers/addressController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { addressPayloadSchema } = require('../utils/validators');

const router = express.Router();

router.use(protect);
router.get('/', getMyAddresses);
router.post('/', validate(addressPayloadSchema), createAddress);
router.put('/:id', validate(addressPayloadSchema.partial()), updateAddress);
router.delete('/:id', deleteAddress);

module.exports = router;
