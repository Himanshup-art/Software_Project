const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const { getSavedItems, toggleSavedItem, removeSavedItem } = require('../controllers/savedItem.controller');

router.use(requireAuth);

router.get('/', getSavedItems);
router.post('/', toggleSavedItem);
router.delete('/:id', removeSavedItem);

module.exports = router;
