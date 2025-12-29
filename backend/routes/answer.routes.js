const express = require('express');
const router = express.Router();
const answerController = require('../controllers/answer.controller');
const auth = require('../middlewares/auth');

// PUT /api/answers/:id - update answer (owner or teacher)
router.put('/:id', auth, answerController.updateAnswer);

// DELETE /api/answers/:id - delete answer (owner or teacher)
router.delete('/:id', auth, answerController.deleteAnswer);

module.exports = router;
