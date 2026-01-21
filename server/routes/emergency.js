const express = require('express');
const router = express.Router();
const Emergency = require('../models/Emergency');
const User = require('../models/User');
const auth = require('../middleware/auth');

// Create Emergency
router.post('/', auth, async (req, res) => {
    try {
        const { type, latitude, longitude } = req.body;

        // Check if user is banned (more than 2 flags)
        const user = await User.findById(req.user.userId);
        if (!user) {
            return res.status(401).json({ message: 'User not found. Please login again.' });
        }
        if (user.flags > 2) {
            return res.status(403).json({ message: 'Your account has been suspended due to multiple fake reports.' });
        }

        const emergency = new Emergency({
            user: req.user.userId,
            type,
            latitude,
            longitude
        });

        await emergency.save();

        const userDetails = await User.findById(req.user.userId).select('fullName phone emergencyContact bloodGroup medicalConditions flags');

        // Emit socket event to admin
        const io = req.app.get('io');
        io.emit('newEmergency', {
            ...emergency.toObject(),
            user: userDetails
        });

        res.status(201).json(emergency);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get all emergencies
router.get('/', auth, async (req, res) => {
    try {
        const emergencies = await Emergency.find().populate('user', 'fullName phone emergencyContact bloodGroup medicalConditions flags').sort({ createdAt: -1 });
        res.json(emergencies);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// Update status
router.patch('/:id/status', auth, async (req, res) => {
    try {
        const { status } = req.body;
        let updateData = { status };

        // If resolving, set expiration time (4 hours from now)
        if (status === 'RESOLVED') {
            updateData.expireAt = new Date(Date.now() + 4 * 60 * 60 * 1000);
        }

        const emergency = await Emergency.findByIdAndUpdate(req.params.id, updateData, { new: true })
            .populate('user', 'fullName phone emergencyContact bloodGroup medicalConditions flags');

        if (!emergency) {
            return res.status(404).json({ message: 'Emergency not found' });
        }

        const io = req.app.get('io');

        // If Resolved, free up the driver
        if (status === 'RESOLVED' && emergency.assignedDriver) {
            const driver = await User.findByIdAndUpdate(
                emergency.assignedDriver,
                { vehicleStatus: 'AVAILABLE' },
                { new: true }
            ).select('-password');

            if (driver) {
                io.emit('driverLocationUpdate', driver);
            }
        }

        io.emit('emergencyStatusUpdate', emergency);

        res.json(emergency);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// Flag User (Report Fake)
router.post('/:id/flag', auth, async (req, res) => {
    try {
        const emergency = await Emergency.findById(req.params.id).populate('user');
        if (!emergency) {
            return res.status(404).json({ message: 'Emergency not found' });
        }

        const user = await User.findById(emergency.user._id);
        if (user) {
            user.flags = (user.flags || 0) + 1;
            await user.save();
        }

        // Notify admin via socket to update the view immediately
        const io = req.app.get('io');
        // Re-fetch emergency to get updated user flag count in population
        const updatedEmergency = await Emergency.findById(req.params.id)
            .populate('user', 'fullName phone emergencyContact bloodGroup medicalConditions flags');

        io.emit('emergencyStatusUpdate', updatedEmergency);

        res.json({ message: 'User flagged', flags: user.flags });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// Assign Driver
router.patch('/:id/assign', auth, async (req, res) => {
    try {
        const { driverId } = req.body;
        const emergency = await Emergency.findByIdAndUpdate(
            req.params.id,
            {
                assignedDriver: driverId,
                status: 'ACKNOWLEDGED', // Auto acknowledge
                backupRequested: false
            },
            { new: true }
        ).populate('user', 'fullName phone');

        const driver = await User.findByIdAndUpdate(driverId, { vehicleStatus: 'BUSY' });

        const io = req.app.get('io');
        io.emit('emergencyStatusUpdate', emergency);
        io.emit('driverLocationUpdate', driver); // Update status

        res.json(emergency);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
