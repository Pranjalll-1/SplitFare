const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { admin, db } = require('../firebaseAdmin');

// ─── Helpers ──────────────────────────────────────────────────────────────────

// Combine ride date + time string into a JS Date for expiry comparison
function getRideDateTime(rideData) {
  const [hours, minutes] = rideData.time.split(':');
  const dt = rideData.date.toDate(); // Firestore Timestamp → JS Date
  dt.setHours(parseInt(hours), parseInt(minutes), 0, 0);
  return dt;
}

// Fetch a user profile from Firestore by uid
async function fetchUserProfile(uid) {
  const doc = await db.collection('users').doc(uid).get();
  if (!doc.exists) return { id: uid, name: 'Unknown', email: '', phone: '' };
  return { id: uid, ...doc.data() };
}

// Transform a Firestore ride doc into the shape the frontend expects
// (populates host and joiners with profile data)
async function populateRide(docSnap) {
  const data = docSnap.data();
  const [host, joiners] = await Promise.all([
    fetchUserProfile(data.hostId),
    Promise.all((data.joiners || []).map(uid => fetchUserProfile(uid))),
  ]);

  return {
    _id: docSnap.id,
    ...data,
    date: data.date.toDate().toISOString(),
    createdAt: data.createdAt ? data.createdAt.toDate().toISOString() : null,
    hostId: host,
    joiners,
  };
}

// ─── POST /api/rides ──────────────────────────────────────────────────────────
router.post('/', auth, async (req, res) => {
  const { destination, date, time, vehicleType, totalSeats } = req.body;

  try {
    if (!destination || !date || !time || !vehicleType || !totalSeats) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    const validVehicles = ['Auto', 'Cab Mini', 'Cab SUV'];
    if (!validVehicles.includes(vehicleType)) {
      return res.status(400).json({ message: 'Invalid vehicle type.' });
    }

    const seats = Number(totalSeats);
    if (isNaN(seats) || seats < 1) {
      return res.status(400).json({ message: 'Total seats must be at least 1.' });
    }

    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(time)) {
      return res.status(400).json({ message: 'Time must be in HH:MM format.' });
    }

    const rideRef = await db.collection('rides').add({
      hostId: req.user.uid,
      destination: destination.trim(),
      date: admin.firestore.Timestamp.fromDate(new Date(date)),
      time,
      vehicleType,
      totalSeats: seats,
      availableSeats: seats,
      joiners: [],
      status: 'Active',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    const rideSnap = await rideRef.get();
    const populated = await populateRide(rideSnap);
    res.status(201).json(populated);
  } catch (err) {
    console.error('Create ride error:', err);
    res.status(500).json({ message: 'Server error creating ride.' });
  }
});

// ─── GET /api/rides ───────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { date, destination } = req.query;
    const now = new Date();

    // Fetch all rides — filter status/date/destination in memory to avoid
    // Firestore composite index requirements
    const snapshot = await db.collection('rides').get();

    const activeRides = [];
    const expirePromises = [];

    for (const doc of snapshot.docs) {
      const data = doc.data();

      // Skip already-expired rides
      if (data.status === 'Expired') continue;

      let rideDateTime;
      try {
        rideDateTime = getRideDateTime(data);
      } catch (e) {
        console.warn('Skipping malformed ride doc:', doc.id, e.message);
        continue;
      }

      // Auto-expire past rides
      if (rideDateTime < now) {
        expirePromises.push(doc.ref.update({ status: 'Expired' }));
        continue;
      }

      // Filter by date if provided
      if (date) {
        const filterDate = new Date(date);
        const rideDate = data.date.toDate();
        if (
          rideDate.getFullYear() !== filterDate.getFullYear() ||
          rideDate.getMonth() !== filterDate.getMonth() ||
          rideDate.getDate() !== filterDate.getDate()
        ) continue;
      }

      // Filter by destination if provided
      if (destination) {
        const regex = new RegExp(destination.trim(), 'i');
        if (!regex.test(data.destination)) continue;
      }

      activeRides.push(doc);
    }

    // Fire-and-forget expiry updates
    if (expirePromises.length) Promise.all(expirePromises).catch(console.error);

    // Populate all active rides in parallel
    const populated = await Promise.all(activeRides.map(doc => populateRide(doc)));

    // Sort by date then time
    populated.sort((a, b) => {
      const da = new Date(a.date);
      const db2 = new Date(b.date);
      if (da - db2 !== 0) return da - db2;
      return a.time.localeCompare(b.time);
    });

    res.json(populated);
  } catch (err) {
    console.error('Get rides error:', err);
    res.status(500).json({ message: 'Server error fetching rides.' });
  }
});

// ─── PUT /api/rides/:id/join ──────────────────────────────────────────────────
router.put('/:id/join', auth, async (req, res) => {
  try {
    const rideRef = db.collection('rides').doc(req.params.id);
    const rideSnap = await rideRef.get();

    if (!rideSnap.exists) {
      return res.status(404).json({ message: 'Ride not found.' });
    }

    const ride = rideSnap.data();

    if (ride.status !== 'Active') {
      return res.status(400).json({ message: `This ride is ${ride.status.toLowerCase()} and cannot be joined.` });
    }

    const rideDateTime = getRideDateTime(ride);
    if (rideDateTime < new Date()) {
      await rideRef.update({ status: 'Expired' });
      return res.status(400).json({ message: 'This ride has already departed.' });
    }

    const userId = req.user.uid;

    if (ride.hostId === userId) {
      return res.status(400).json({ message: "You can't join your own ride." });
    }

    if ((ride.joiners || []).includes(userId)) {
      return res.status(400).json({ message: "You've already joined this ride." });
    }

    if (ride.availableSeats <= 0) {
      return res.status(400).json({ message: 'No seats available on this ride.' });
    }

    const newJoiners = [...(ride.joiners || []), userId];
    const newAvailable = ride.availableSeats - 1;
    const newStatus = newAvailable === 0 ? 'Full' : 'Active';

    await rideRef.update({
      joiners: newJoiners,
      availableSeats: newAvailable,
      status: newStatus,
    });

    const updatedSnap = await rideRef.get();
    const populated = await populateRide(updatedSnap);
    res.json(populated);
  } catch (err) {
    console.error('Join ride error:', err);
    res.status(500).json({ message: 'Server error joining ride.' });
  }
});

// ─── PUT /api/rides/:id/leave ─────────────────────────────────────────────────
router.put('/:id/leave', auth, async (req, res) => {
  try {
    const rideRef = db.collection('rides').doc(req.params.id);
    const rideSnap = await rideRef.get();

    if (!rideSnap.exists) return res.status(404).json({ message: 'Ride not found.' });

    const ride = rideSnap.data();
    const userId = req.user.uid;

    if (!(ride.joiners || []).includes(userId)) {
      return res.status(400).json({ message: 'You are not a member of this ride.' });
    }

    const newJoiners = (ride.joiners || []).filter(id => id !== userId);
    const newAvailable = ride.availableSeats + 1;
    const newStatus = ride.status === 'Full' ? 'Active' : ride.status;

    await rideRef.update({
      joiners: newJoiners,
      availableSeats: newAvailable,
      status: newStatus,
    });

    const updatedSnap = await rideRef.get();
    const populated = await populateRide(updatedSnap);
    res.json(populated);
  } catch (err) {
    console.error('Leave ride error:', err);
    res.status(500).json({ message: 'Server error leaving ride.' });
  }
});

// ─── PUT /api/rides/:id/remove/:userId ───────────────────────────────────────
router.put('/:id/remove/:userId', auth, async (req, res) => {
  try {
    const rideRef = db.collection('rides').doc(req.params.id);
    const rideSnap = await rideRef.get();

    if (!rideSnap.exists) return res.status(404).json({ message: 'Ride not found.' });

    const ride = rideSnap.data();

    if (ride.hostId !== req.user.uid) {
      return res.status(403).json({ message: 'Only the ride host can remove members.' });
    }

    const targetId = req.params.userId;
    if (!(ride.joiners || []).includes(targetId)) {
      return res.status(400).json({ message: 'This user is not in the ride.' });
    }

    const newJoiners = (ride.joiners || []).filter(id => id !== targetId);
    const newAvailable = ride.availableSeats + 1;
    const newStatus = ride.status === 'Full' ? 'Active' : ride.status;

    await rideRef.update({
      joiners: newJoiners,
      availableSeats: newAvailable,
      status: newStatus,
    });

    const updatedSnap = await rideRef.get();
    const populated = await populateRide(updatedSnap);
    res.json(populated);
  } catch (err) {
    console.error('Remove joiner error:', err);
    res.status(500).json({ message: 'Server error removing joiner.' });
  }
});

// ─── DELETE /api/rides/:id ────────────────────────────────────────────────────
router.delete('/:id', auth, async (req, res) => {
  try {
    const rideRef = db.collection('rides').doc(req.params.id);
    const rideSnap = await rideRef.get();

    if (!rideSnap.exists) {
      return res.status(404).json({ message: 'Ride not found.' });
    }

    const ride = rideSnap.data();

    if (ride.hostId !== req.user.uid) {
      return res.status(403).json({ message: 'Only the ride host can delete this ride.' });
    }

    await rideRef.delete();
    res.json({ message: 'Ride deleted successfully.' });
  } catch (err) {
    console.error('Delete ride error:', err);
    res.status(500).json({ message: 'Server error deleting ride.' });
  }
});

module.exports = router;
