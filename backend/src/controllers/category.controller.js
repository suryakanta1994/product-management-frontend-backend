const { validationResult } = require('express-validator');
const { Category, Product } = require('../models');
const { Op } = require('sequelize');

exports.list = async (req, res, next) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const pageSize = Math.min(Math.max(Number(req.query.pageSize) || 10, 1), 100);
    const search = (req.query.search || '').toString().trim();

    const where = {};
    if (search) {
      where.name = { [Op.iLike]: `%${search}%` };
    }
    if (req.user?.id) {
      where.userId = req.user.id;
    }

    const offset = (page - 1) * pageSize;
    const { count, rows } = await Category.findAndCountAll({
      where,
      distinct: true,
      limit: pageSize,
      offset,
      order: [['createdAt', 'DESC']],
      include: [{
        model: Product,
        as: 'products',
        required: false
      }]
    });

    res.json({
      success: true,
      data: rows,
      total: count,
      page,
      pageSize,
      totalPages: Math.max(Math.ceil(count / pageSize), 1)
    });
  } catch (error) {
    next(error);
  }
};

exports.get = async (req, res, next) => {
  try {
    const where = { id: req.params.id };
    if (req.user?.id) {
      where.userId = req.user.id;
    }

    const category = await Category.findOne({ where, include: [{ model: Product, as: 'products' }] });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }
    res.json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { name, description } = req.body;
    const userId = req.user?.id || null;
    const existing = await Category.findOne({ where: { name, userId } });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Category name already exists' });
    }

    const category = await Category.create({ name, description, userId });
    res.status(201).json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    const where = { id: req.params.id };
    if (req.user?.id) {
      where.userId = req.user.id;
    }

    const category = await Category.findOne({ where });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const { name, description, isActive } = req.body;
    if (name && name !== category.name) {
      const existing = await Category.findOne({ where: { name, userId: category.userId ?? null, id: { [Op.ne]: category.id } } });
      if (existing) {
        return res.status(400).json({ success: false, message: 'Category name already exists' });
      }
    }

    await category.update({ name, description, isActive });
    res.json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const where = { id: req.params.id };
    if (req.user?.id) {
      where.userId = req.user.id;
    }

    const category = await Category.findOne({ where });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const productCount = await Product.count({ where: { categoryId: category.id } });
    if (productCount > 0) {
      return res.status(400).json({ success: false, message: `Cannot delete category with ${productCount} products. Remove or reassign products first.` });
    }

    await category.destroy();
    res.json({ success: true, message: 'Category deleted' });
  } catch (error) {
    next(error);
  }
};
