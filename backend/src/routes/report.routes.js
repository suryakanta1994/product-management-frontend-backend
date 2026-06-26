const express = require('express');
const authMiddleware = require('../middlewares/auth.middleware');
const uploadController = require('../controllers/upload.controller');

const router = express.Router();

router.get('/', authMiddleware.authenticate, uploadController.exportProducts);

module.exports = router;
