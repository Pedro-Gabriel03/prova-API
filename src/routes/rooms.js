const express = require('express');
const roomsController = require('../controllers/roomsController');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', roomsController.listRooms);
router.get('/:id', roomsController.getRoom);
router.post('/', authenticateToken, requireAdmin, roomsController.createRoom);
router.put('/:id', authenticateToken, requireAdmin, roomsController.updateRoom);
router.delete('/:id', authenticateToken, requireAdmin, roomsController.deleteRoom);

module.exports = router;
