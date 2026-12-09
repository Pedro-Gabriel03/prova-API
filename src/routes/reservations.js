const express = require('express');
const reservations = require('../controllers/reservationsController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);
router.post('/', reservations.createReservation);
router.get('/', reservations.listReservations);
router.delete('/:id', reservations.cancelReservation);

module.exports = router;
