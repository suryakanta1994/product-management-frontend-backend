const express = require('express');
const { body } = require('express-validator');
const authMiddleware = require('../middlewares/auth.middleware');
const categoryController = require('../controllers/category.controller');

const router = express.Router();

router.get('/', authMiddleware.authenticate, categoryController.list);
router.get('/:id', authMiddleware.authenticate, categoryController.get);
router.post(
  '/',
  authMiddleware.authenticate,
  body('name').notEmpty().withMessage('Name is required'),
  categoryController.create
);
router.put(
  '/:id',
  authMiddleware.authenticate,
  body('name').optional().notEmpty(),
  categoryController.update
);
router.delete('/:id', authMiddleware.authenticate, categoryController.remove);

module.exports = router;
