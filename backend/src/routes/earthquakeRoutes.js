const express = require('express');
const { earthquakes } = require('../controllers/earthquakeController');

const router = express.Router();

router.get('/', earthquakes);

module.exports = router;