const express = require('express');
const { airQuality } = require('../controllers/airQualityController');

const router = express.Router();

router.get('/', airQuality);

module.exports = router;