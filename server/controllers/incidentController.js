const Incident = require('../models/Incident');

const populateIncident = [
  { path: 'createdBy', select: 'name email' },
  { path: 'timeline.author', select: 'name email' },
];
const editableFields = ['title', 'description', 'service', 'severity', 'status', 'postmortem'];

async function listIncidents(req, res) {
  const incidents = await Incident.find().sort({ updatedAt: -1 }).populate(populateIncident);
  return res.json({ success: true, data: { incidents } });
}

async function createIncident(req, res) {
  const incident = await Incident.create({
    title: req.body.title,
    description: req.body.description,
    service: req.body.service,
    severity: req.body.severity,
    status: req.body.status,
    createdBy: req.user._id,
  });
  await incident.populate(populateIncident);
  return res.status(201).json({ success: true, data: { incident } });
}

async function getIncident(req, res) {
  const incident = await Incident.findById(req.params.id).populate(populateIncident);
  if (!incident) {
    return res.status(404).json({ success: false, message: 'Incident not found' });
  }
  return res.json({ success: true, data: { incident } });
}

async function updateIncident(req, res) {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    return res.status(404).json({ success: false, message: 'Incident not found' });
  }

  const previousStatus = incident.status;
  for (const field of editableFields) {
    if (Object.prototype.hasOwnProperty.call(req.body, field)) {
      incident[field] = req.body[field];
    }
  }

  if (req.body.status && req.body.status !== previousStatus) {
    incident.timeline.push({
      message: `Status changed to ${req.body.status}`,
      author: req.user._id,
    });
  }

  await incident.save();
  await incident.populate(populateIncident);
  return res.json({ success: true, data: { incident } });
}

async function addTimelineUpdate(req, res) {
  const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';
  if (!message) {
    return res.status(400).json({ success: false, message: 'Timeline message is required' });
  }

  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    return res.status(404).json({ success: false, message: 'Incident not found' });
  }

  incident.timeline.push({ message, author: req.user._id });
  await incident.save();
  await incident.populate(populateIncident);
  return res.status(201).json({ success: true, data: { incident } });
}

async function deleteIncident(req, res) {
  const incident = await Incident.findByIdAndDelete(req.params.id);
  if (!incident) {
    return res.status(404).json({ success: false, message: 'Incident not found' });
  }
  return res.json({ success: true, data: { id: incident._id } });
}

module.exports = {
  addTimelineUpdate,
  createIncident,
  deleteIncident,
  getIncident,
  listIncidents,
  updateIncident,
};