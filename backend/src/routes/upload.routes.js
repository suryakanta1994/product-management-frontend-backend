const express = require('express');
const authMiddleware = require('../middlewares/auth.middleware');
const upload = require('../middlewares/upload.middleware');
const uploadController = require('../controllers/upload.controller');

const router = express.Router();

router.post('/', authMiddleware.authenticate, upload.single('file'), uploadController.bulkUpload);

module.exports = router;
