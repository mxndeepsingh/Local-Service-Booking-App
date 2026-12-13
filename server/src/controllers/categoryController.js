const Category = require('../models/Category');
const Service = require('../models/Service');
const ApiError = require('../utils/ApiError');

const slugify = (str) =>
  str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

// GET /api/categories
const getCategories = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.activeOnly === 'true') {
      filter.isActive = true;
    }
    const categories = await Category.find(filter).sort({ sortOrder: 1, name: 1 });
    res.json({ success: true, categories });
  } catch (error) {
    next(error);
  }
};

// POST /api/categories
const createCategory = async (req, res, next) => {
  try {
    const { name, description, icon, color, image, isActive, sortOrder } = req.body;
    const slug = slugify(name);
    const category = await Category.create({
      name,
      slug,
      description,
      icon,
      color,
      image,
      isActive,
      sortOrder,
    });
    res.status(201).json({ success: true, message: 'Category created', category });
  } catch (error) {
    next(error);
  }
};

// PUT /api/categories/:id
const updateCategory = async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (updates.name) {
      updates.slug = slugify(updates.name);
    }
    const category = await Category.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!category) {
      return next(new ApiError(404, 'Category not found'));
    }
    res.json({ success: true, message: 'Category updated', category });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/categories/:id
const deleteCategory = async (req, res, next) => {
  try {
    const linkedServices = await Service.countDocuments({ categoryId: req.params.id });
    if (linkedServices > 0) {
      return next(
        new ApiError(400, 'Cannot delete category with existing services. Reassign or delete services first.')
      );
    }
    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return next(new ApiError(404, 'Category not found'));
    }
    res.json({ success: true, message: 'Category deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
