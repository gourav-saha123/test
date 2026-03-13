const express = require('express');
const router = express.Router();
const confusionController = require('../controllers/confusionController');

router.post('/score', confusionController.process);

module.exports = router;
