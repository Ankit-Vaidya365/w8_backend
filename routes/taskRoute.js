const router = require('express').Router();
const protect = require('../middleware/authMiddleware');
const c = require('../controllers/taskController');

router.use(protect); // every task route needs a valid JWT

router.route('/').post(c.createTask).get(c.getTasks);
router
    .route('/:id')
    .get(c.getTask)
    .put(c.updateTask)
    .patch(c.updateTask)
    .delete(c.deleteTask);

module.exports = router;