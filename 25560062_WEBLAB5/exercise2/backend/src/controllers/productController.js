const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');
const { broadcastProductUpdated } = require('../../socket');

async function listProducts(req, res, next) {
  try {
    const { categoryId } = req.query;
    const filter = {};

    if (categoryId && categoryId !== 'all') {
      if (!mongoose.Types.ObjectId.isValid(categoryId)) {
        return res.status(400).json({ message: 'Invalid categoryId' });
      }
      filter.categoryId = categoryId;
    }

    const products = await Product.find(filter).sort({ createdAt: -1 });
    return res.json(products.map((p) => p.toJSON()));
  } catch (err) {
    return next(err);
  }
}

async function createProduct(req, res, next) {
  try {
    const { categoryId, name, quantity, price } = req.body;
    const trimmedName = typeof name === 'string' ? name.trim() : '';

    if (!categoryId || !trimmedName || quantity === undefined || price === undefined) {
      return res.status(400).json({
        message: 'categoryId, name, quantity, and price are required',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
      return res.status(400).json({ message: 'Invalid categoryId' });
    }

    const category = await Category.findById(categoryId);
    if (!category) {
      return res.status(404).json({ message: 'Referenced category not found' });
    }

    const product = await Product.create({
      categoryId,
      name: trimmedName,
      quantity: Number(quantity),
      price: Number(price),
    });

    return res.status(201).json(product.toJSON());
  } catch (err) {
    return next(err);
  }
}

async function updateProduct(req, res, next) {
  try {
    const { id } = req.params;
    const { categoryId, name, quantity, price, status } = req.body;
    const updates = {};

    if (categoryId !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(categoryId)) {
        return res.status(400).json({ message: 'Invalid categoryId' });
      }
      const category = await Category.findById(categoryId);
      if (!category) {
        return res.status(404).json({ message: 'Referenced category not found' });
      }
      updates.categoryId = categoryId;
    }

    if (name !== undefined) {
      const trimmedName = String(name).trim();
      if (!trimmedName) {
        return res.status(400).json({ message: 'Product name cannot be empty' });
      }
      updates.name = trimmedName;
    }

    if (quantity !== undefined) updates.quantity = Number(quantity);
    if (price !== undefined) updates.price = Number(price);
    if (status !== undefined) {
      if (!['active', 'archived'].includes(status)) {
        return res.status(400).json({ message: 'Status must be active or archived' });
      }
      updates.status = status;
    }

    const product = await Product.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    broadcastProductUpdated(product, {
      id: req.user.id,
      type: req.user.type,
    });

    return res.json(product.toJSON());
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid product id' });
    }
    return next(err);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const { id } = req.params;
    const product = await Product.findByIdAndDelete(id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    return res.json({ message: 'Product deleted', id });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid product id' });
    }
    return next(err);
  }
}

module.exports = {
  listProducts,
  createProduct,
  updateProduct,
  deleteProduct,
};
