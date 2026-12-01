const Category = require('../models/Category');

async function listCategories(_req, res, next) {
  try {
    const categories = await Category.find().sort({ createdAt: 1 });
    return res.json(categories.map((c) => c.toJSON()));
  } catch (err) {
    return next(err);
  }
}

async function createCategory(req, res, next) {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name) {
      return res.status(400).json({ message: 'Category name is required' });
    }

    const exists = await Category.findOne({ name: new RegExp(`^${escapeRegex(name)}$`, 'i') });
    if (exists) {
      return res.status(409).json({ message: 'Category name already exists' });
    }

    const category = await Category.create({ name });
    return res.status(201).json(category.toJSON());
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Category name already exists' });
    }
    return next(err);
  }
}

async function updateCategory(req, res, next) {
  try {
    const { id } = req.params;
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name) {
      return res.status(400).json({ message: 'Category name is required' });
    }

    const category = await Category.findByIdAndUpdate(
      id,
      { name },
      { new: true, runValidators: true }
    );
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    return res.json(category.toJSON());
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid category id' });
    }
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Category name already exists' });
    }
    return next(err);
  }
}

async function deleteCategory(req, res, next) {
  try {
    const { id } = req.params;
    const category = await Category.findByIdAndDelete(id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    return res.json({ message: 'Category deleted', id });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid category id' });
    }
    return next(err);
  }
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
