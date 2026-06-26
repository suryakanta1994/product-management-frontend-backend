const express = require('express');
const { body } = require('express-validator');
const authMiddleware = require('../middlewares/auth.middleware');
const productController = require('../controllers/product.controller');

const router = express.Router();

router.get('/', authMiddleware.authenticate, productController.list);
router.get('/:id', authMiddleware.authenticate, productController.get);
router.post(
  '/',
  authMiddleware.authenticate,
  body('name').notEmpty().withMessage('Name is required'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a valid number'),
  body('categoryId').isInt().withMessage('categoryId must be a valid category id'),
  productController.create
);
router.put(
  '/:id',
  authMiddleware.authenticate,
  body('price').optional().isFloat({ min: 0 }),
  body('categoryId').optional().isInt(),
  productController.update
);
router.delete('/:id', authMiddleware.authenticate, productController.remove);

module.exports = router;
