const express = require('express');
const router = express.Router();
const MessageController = require('../controllers/MessageController');
const authMiddleware = require('../middlewares/auth');

router.post('/', authMiddleware, MessageController.create);
router.get('/', authMiddleware, MessageController.findAll);
router.get('/:id', authMiddleware, MessageController.findById);
router.put('/:id', authMiddleware, MessageController.update);
router.delete('/:id', authMiddleware, MessageController.destroy);

module.exports = router;