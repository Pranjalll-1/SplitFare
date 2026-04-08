const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Ride = require('../models/Ride');
const User = require('../models/User');

// Helper: combine ride date + time string into a JS Date for expiry comparison
function getRideDateTime(ride) {
  const [hours, minutes] = ride.time.split(':');
  const dt = new Date(ride.date);
  dt.setHours(parseInt(hours), parseInt(minutes), 0, 0);
  return dt;
}

// POST /api/rides — Create a ride (auth required)
router.post('/', auth, async (req, res) => {
  const { destination, date, time, vehicleType, totalSeats } = req.body;

  try {
    if (!destination || !date || !time || !vehicleType || !totalSeats) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    const ride = await Ride.create({
      hostId: req.user._id,
      destination: destination.trim(),
      date: new Date(date),
      time,
      vehicleType,
      totalSeats: Number(totalSeats),
      availableSeats: Number(totalSeats),
      joiners: [],
      status: 'Active'
    });

    const populatedRide = await Ride.findById(ride._id)
      .populate('hostId', 'name email phone')
      .populate('joiners', 'name email phone');

    res.status(201).json(populatedRide);
  } catch (err) {
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({ message: messages.join('. ') });
    }
    console.error('Create ride error:', err);
    res.status(500).json({ message: 'Server error creating ride.' });
  }
});

// GET /api/rides — Get all active rides (optional: ?date=YYYY-MM-DD&destination=)
router.get('/', async (req, res) => {
  try {
    const { date, destination } = req.query;
    const now = new Date();

    // Build base filter: not expired
    const filter = { status: { $ne: 'Expired' } };

    if (destination) {
      filter.destination = { $regex: destination.trim(), $options: 'i' };
    }

    if (date) {
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);
      filter.date = { $gte: start, $lte: end };
    }

    let rides = await Ride.find(filter)
      .populate('hostId', 'name email phone')
      .populate('joiners', 'name email phone')
      .sort({ date: 1, time: 1 });

    // Auto-expiry: filter out rides whose date+time has passed and mark them
    const activeRides = [];
    for (const ride of rides) {
      const rideDateTime = getRideDateTime(ride);
      if (rideDateTime < now && ride.status !== 'Expired') {
        // Mark as expired (async, don't await to keep response fast)
        Ride.findByIdAndUpdate(ride._id, { status: 'Expired' }).exec();
      } else if (rideDateTime >= now) {
        activeRides.push(ride);
      }
    }

    // For each ride, only reveal host/joiner contacts to the requester
    // (here we return full populated data; frontend filters contact visibility)
    res.json(activeRides);
  } catch (err) {
    console.error('Get rides error:', err);
    res.status(500).json({ message: 'Server error fetching rides.' });
  }
});

// PUT /api/rides/:id/join — Join a ride (auth required)
router.put('/:id/join', auth, async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found.' });
    }

    // Check ride is still active
    if (ride.status !== 'Active') {
      return res.status(400).json({ message: `This ride is ${ride.status.toLowerCase()} and cannot be joined.` });
    }

    // Auto-expiry check
    const rideDateTime = getRideDateTime(ride);
    if (rideDateTime < new Date()) {
      ride.status = 'Expired';
      await ride.save();
      return res.status(400).json({ message: 'This ride has already departed.' });
    }

    const userId = req.user._id.toString();

    // Self-join prevention
    if (ride.hostId.toString() === userId) {
      return res.status(400).json({ message: "You can't join your own ride." });
    }

    // Double-join prevention
    if (ride.joiners.map(id => id.toString()).includes(userId)) {
      return res.status(400).json({ message: "You've already joined this ride." });
    }

    // Seat availability check
    if (ride.availableSeats <= 0) {
      return res.status(400).json({ message: 'No seats available on this ride.' });
    }

    // Join the ride
    ride.joiners.push(req.user._id);
    ride.availableSeats -= 1;

    if (ride.availableSeats === 0) {
      ride.status = 'Full';
    }

    await ride.save();

    const updatedRide = await Ride.findById(ride._id)
      .populate('hostId', 'name email phone')
      .populate('joiners', 'name email phone');

    res.json(updatedRide);
  } catch (err) {
    console.error('Join ride error:', err);
    res.status(500).json({ message: 'Server error joining ride.' });
  }
});

// PUT /api/rides/:id/leave — Leave a ride (joiner only)
router.put('/:id/leave', auth, async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride) return res.status(404).json({ message: 'Ride not found.' });

    const userId = req.user._id.toString();

    // Must be a joiner (not the host)
    if (!ride.joiners.map(id => id.toString()).includes(userId)) {
      return res.status(400).json({ message: "You are not a member of this ride." });
    }

    ride.joiners = ride.joiners.filter(id => id.toString() !== userId);
    ride.availableSeats += 1;

    // Re-open if it was Full
    if (ride.status === 'Full') ride.status = 'Active';

    await ride.save();

    const updatedRide = await Ride.findById(ride._id)
      .populate('hostId', 'name email phone')
      .populate('joiners', 'name email phone');

    res.json(updatedRide);
  } catch (err) {
    console.error('Leave ride error:', err);
    res.status(500).json({ message: 'Server error leaving ride.' });
  }
});

// PUT /api/rides/:id/remove/:userId — Host removes a joiner
router.put('/:id/remove/:userId', auth, async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride) return res.status(404).json({ message: 'Ride not found.' });

    // Only the host can remove
    if (ride.hostId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the ride host can remove members.' });
    }

    const targetId = req.params.userId;
    if (!ride.joiners.map(id => id.toString()).includes(targetId)) {
      return res.status(400).json({ message: 'This user is not in the ride.' });
    }

    ride.joiners = ride.joiners.filter(id => id.toString() !== targetId);
    ride.availableSeats += 1;

    if (ride.status === 'Full') ride.status = 'Active';

    await ride.save();

    const updatedRide = await Ride.findById(ride._id)
      .populate('hostId', 'name email phone')
      .populate('joiners', 'name email phone');

    res.json(updatedRide);
  } catch (err) {
    console.error('Remove joiner error:', err);
    res.status(500).json({ message: 'Server error removing joiner.' });
  }
});

// DELETE /api/rides/:id — Delete a ride (auth required, host only)
router.delete('/:id', auth, async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found.' });
    }

    // Only the host can delete
    if (ride.hostId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the ride host can delete this ride.' });
    }

    await Ride.findByIdAndDelete(req.params.id);
    res.json({ message: 'Ride deleted successfully.' });
  } catch (err) {
    console.error('Delete ride error:', err);
    res.status(500).json({ message: 'Server error deleting ride.' });
  }
});

module.exports = router;
