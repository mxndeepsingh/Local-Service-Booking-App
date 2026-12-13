const express = require('express');
const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { createCategorySchema } = require('../utils/validators');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.get('/', getCategories);
router.post('/', protect, authorize(ROLES.ADMIN), validate(createCategorySchema), createCategory);
router.put('/:id', protect, authorize(ROLES.ADMIN), updateCategory);
router.delete('/:id', protect, authorize(ROLES.ADMIN), deleteCategory);

module.exports = router;
