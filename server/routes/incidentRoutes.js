const express = require('express');
const {
  addTimelineUpdate,
  createIncident,
  deleteIncident,
  getIncident,
  listIncidents,
  updateIncident,
} = require('../controllers/incidentController');
const protect = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.route('/').get(listIncidents).post(createIncident);
router.post('/:id/timeline', addTimelineUpdate);
router.route('/:id').get(getIncident).patch(updateIncident).delete(deleteIncident);

module.exports = router;