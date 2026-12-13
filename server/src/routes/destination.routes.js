const express = require('express');
const router = express.Router();
const { getDestinations, getDestinationBySlug } = require('../controllers/destination.controller');

router.get('/', getDestinations);
router.get('/:slug', getDestinationBySlug);

module.exports = router;
