const express = require('express');
const { flood } = require('../controllers/floodController');

const router = express.Router();

router.get('/', flood);

module.exports = router;