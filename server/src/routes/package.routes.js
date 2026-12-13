const express = require('express');
const router = express.Router();
const {
  getPackages,
  getPackageBySlug,
  comparePackages,
  customizePackage,
} = require('../controllers/package.controller');

router.get('/', getPackages);
router.post('/compare', comparePackages);
router.get('/:slug', getPackageBySlug);
router.post('/:id/customize', customizePackage);

module.exports = router;
