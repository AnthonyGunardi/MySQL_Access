const express = require('express');
const router = express.Router();
const queryController = require('../controllers/queryController');
const authenticateToken = require('../middlewares/authMiddleware');

router.use(authenticateToken);

router.post('/execute', queryController.executeQuery);
router.post('/update-cell', queryController.updateCell);
router.get('/tables', queryController.getTables);
router.get('/structure', queryController.getTableStructure);
router.post('/truncate', queryController.truncateTable);
router.post('/drop', queryController.dropTable);

module.exports = router;
