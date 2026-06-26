const { validationResult } = require('express-validator');
const { Product, Category } = require('../models');
const { Op } = require('sequelize');

exports.list = async (req, res, next) => {
  try {
    const page = Number(req.query.page || 1);
    const pageSize = Number(req.query.pageSize || 10);
    const sort = req.query.sort === 'desc' ? 'DESC' : 'ASC';
    const search = req.query.search || '';
    const categoryName = req.query.categoryName || '';
    const categoryId = req.query.categoryId || null;

    const where = {};
    const userId = req.user?.id;

    if (userId) {
      where.userId = userId;
    }

    if (search) {
      where.name = { [Op.iLike]: `%${search}%` };
    }
    if (categoryId) {
      where.categoryId = categoryId;
    }


    const categoryWhere = {};
    if (categoryName) {
      categoryWhere.name = { [Op.iLike]: `%${categoryName}%` };
    }

    const offset = (page - 1) * pageSize;
    const { count, rows } = await Product.findAndCountAll({
      where,
      limit: pageSize,
      offset,
      order: [['price', sort]],
      include: [{
        model: Category,
        as: 'category',
        where: Object.keys(categoryWhere).length ? categoryWhere : undefined
      }]
    });

    res.json({ success: true, data: rows, total: count });
  } catch (error) {
    next(error);
  }
};

exports.get = async (req, res, next) => {
  try {
    const product = await Product.findByPk(req.params.id, { include: [{ model: Category, as: 'category' }] });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (req.user?.id && product.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    res.json({ success: true, data: product });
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

    const { name, description, price, categoryId, stock } = req.body;
    const userId = req.user?.id;
    const category = await Category.findByPk(categoryId);

    if (!category) {
      return res.status(400).json({ success: false, message: 'Category not found' });
    }

    const product = await Product.create({
      name,
      description,
      price,
      categoryId,
      userId,
      stock: Number(stock) || 0,
      image: req.body.image || null
    });


    const result = await Product.findByPk(product.id, { include: [{ model: Category, as: 'category' }] });
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (req.user?.id && product.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const { name, description, price, categoryId, stock, isActive, image } = req.body;
    const userId = req.user?.id;


    if (categoryId && categoryId !== product.categoryId) {
      const category = await Category.findByPk(categoryId);
      if (!category) {
        return res.status(400).json({ success: false, message: 'Category not found' });
      }
    }

    await product.update({ name, description, price, categoryId, userId, stock, isActive, image });


    const updated = await Product.findByPk(product.id, { include: [{ model: Category, as: 'category' }] });
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (req.user?.id && product.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    await product.destroy();

    res.json({ success: true, message: 'Product deleted' });
  } catch (error) {
    next(error);
  }
};
