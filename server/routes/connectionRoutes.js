const express = require('express');
const router = express.Router();
const connectionController = require('../controllers/connectionController');
const authenticateToken = require('../middlewares/authMiddleware');

router.use(authenticateToken); // Protect all routes

router.post('/', connectionController.createConnection);
router.get('/', connectionController.getConnections);
router.put('/:id', connectionController.updateConnection);
router.delete('/:id', connectionController.deleteConnection);

module.exports = router;
