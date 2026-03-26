const express = require('express');
const router = express.Router();
const Ticket = require('../models/Ticket');

// Auth middleware
function requireAuth(req, res, next) {
  if (req.session && req.session.user) return next();
  return res.status(401).json({ error: 'Unauthorized' });
}

// Stats endpoint — MUST be before /:id
router.get('/meta/stats', requireAuth, async (req, res) => {
  try {
    const total = await Ticket.countDocuments();
    const open = await Ticket.countDocuments({ status: 'Open' });
    const inProgress = await Ticket.countDocuments({ status: 'In Progress' });
    const done = await Ticket.countDocuments({ status: 'Done' });
    const blocked = await Ticket.countDocuments({ status: 'Blocked' });
    const critical = await Ticket.countDocuments({ priority: 'Critical' });
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todayCount = await Ticket.countDocuments({ createdAt: { $gte: today } });
    res.json({ total, open, inProgress, done, blocked, critical, todayCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// External assign — MUST be before /:id
router.post('/external/assign', async (req, res) => {
  try {
    const { _id, ticketId, __v, ...cleanBody } = req.body;
    const ticket = new Ticket({ ...cleanBody, externalAssign: true, status: 'Open' });
    await ticket.save();
    res.status(201).json({ success: true, ticket });
  } catch (err) {
    console.error('External assign error:', err);
    res.status(400).json({ error: err.message, details: err.errors });
  }
});

// Get all tickets with optional date filter
router.get('/', requireAuth, async (req, res) => {
  try {
    const { from, to, status, priority, type, search } = req.query;
    let filter = {};
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to) {
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = toDate;
      }
    }
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (type) filter.type = type;
    if (search) filter.$or = [{ title: { $regex: search, $options: "i" } }, { ticketId: { $regex: search, $options: "i" } }, { category: { $regex: search, $options: "i" } }, { assignedBy: { $regex: search, $options: "i" } }];

    const tickets = await Ticket.find(filter).sort({ createdAt: -1 });
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single ticket
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Not found' });
    res.json(ticket);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create ticket (authenticated)
router.post('/', requireAuth, async (req, res) => {
  try {
    const { _id, ticketId, __v, ...cleanBody } = req.body;
    const ticket = new Ticket(cleanBody);
    await ticket.save();
    res.status(201).json(ticket);
  } catch (err) {
    console.error('Create ticket error:', err);
    res.status(400).json({ error: err.message, details: err.errors });
  }
});

// Update ticket — fixed: returnDocument instead of new
router.put('/:id', requireAuth, async (req, res) => {
  try {
    req.body.updatedAt = new Date();
    const ticket = await Ticket.findByIdAndUpdate(
      req.params.id,
      req.body,
      { returnDocument: 'after', runValidators: false }
    );
    if (!ticket) return res.status(404).json({ error: 'Not found' });
    res.json(ticket);
  } catch (err) {
    console.error('Update ticket error:', err);
    res.status(400).json({ error: err.message });
  }
});

// Delete ticket
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    await Ticket.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;