const Service = require('../models/Service');
const Category = require('../models/Category');
const ApiError = require('../utils/ApiError');

// GET /api/services
const getServices = async (req, res, next) => {
  try {
    const {
      categoryId,
      search,
      popular,
      recommended,
      activeOnly,
      page = 1,
      limit = 50,
    } = req.query;

    const filter = {};
    if (categoryId) filter.categoryId = categoryId;
    if (popular === 'true') filter.isPopular = true;
    if (recommended === 'true') filter.isRecommended = true;
    if (activeOnly === 'true') filter.isActive = true;

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { description: regex }];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [services, total] = await Promise.all([
      Service.find(filter)
        .populate('categoryId', 'name slug icon color')
        .sort({ isPopular: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Service.countDocuments(filter),
    ]);

    res.json({
      success: true,
      services,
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

// GET /api/services/:id
const getServiceById = async (req, res, next) => {
  try {
    const service = await Service.findById(req.params.id).populate(
      'categoryId',
      'name slug icon color'
    );
    if (!service) {
      return next(new ApiError(404, 'Service not found'));
    }
    res.json({ success: true, service });
  } catch (error) {
    next(error);
  }
};

// POST /api/services
const createService = async (req, res, next) => {
  try {
    const category = await Category.findById(req.body.categoryId);
    if (!category) {
      return next(new ApiError(404, 'Selected category does not exist'));
    }

    const service = await Service.create(req.body);
    const populated = await service.populate('categoryId', 'name slug icon color');

    res.status(201).json({
      success: true,
      message: 'Service created successfully',
      service: populated,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/services/:id
const updateService = async (req, res, next) => {
  try {
    if (req.body.categoryId) {
      const category = await Category.findById(req.body.categoryId);
      if (!category) {
        return next(new ApiError(404, 'Selected category does not exist'));
      }
    }

    const service = await Service.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('categoryId', 'name slug icon color');

    if (!service) {
      return next(new ApiError(404, 'Service not found'));
    }

    res.json({
      success: true,
      message: 'Service updated successfully',
      service,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/services/:id
const deleteService = async (req, res, next) => {
  try {
    const deleted = await Service.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return next(new ApiError(404, 'Service not found'));
    }
    res.json({ success: true, message: 'Service deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// POST /api/services/upload
const uploadServiceImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return next(new ApiError(400, 'Please select an image file to upload'));
    }
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const imageUrl = `${baseUrl}/uploads/${req.file.filename}`;
    res.status(201).json({
      success: true,
      message: 'Image uploaded successfully',
      imageUrl,
      path: `/uploads/${req.file.filename}`,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
  uploadServiceImage,
};
