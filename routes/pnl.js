const express = require('express');
const router = express.Router();

const { getPnlResets, createPnlReset } = require('../controllers/pnlController');

router.get('/resets', getPnlResets);
router.post('/reset', createPnlReset);

module.exports = router;
