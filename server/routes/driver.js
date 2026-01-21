const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Emergency = require('../models/Emergency');
const auth = require('../middleware/auth');

// Get current assignment
router.get('/assigned', auth, async (req, res) => {
    try {
        const emergency = await Emergency.findOne({
            assignedDriver: req.user.userId,
            status: { $in: ['ACKNOWLEDGED', 'IN_PROGRESS'] }
        }).populate('user', 'fullName phone bloodGroup medicalConditions location');

        res.json(emergency);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// Update Driver Location & Status
router.patch('/location', auth, async (req, res) => {
    try {
        const { latitude, longitude, status } = req.body;

        const updateData = {
            'location.latitude': latitude,
            'location.longitude': longitude,
            'location.lastUpdated': Date.now()
        };

        if (status) updateData.vehicleStatus = status;

        const driver = await User.findByIdAndUpdate(
            req.user.userId,
            updateData,
            { new: true }
        ).select('-password');

        const io = req.app.get('io');
        io.emit('driverLocationUpdate', driver);

        res.json(driver);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// Request Backup (Re-opens ticket)
router.post('/backup', auth, async (req, res) => {
    try {
        const { emergencyId } = req.body;

        const emergency = await Emergency.findByIdAndUpdate(
            emergencyId,
            {
                assignedDriver: null,
                backupRequested: true,
                status: 'NEW' // Set back to NEW so it appears for other drivers/admin
            },
            { new: true }
        );

        const io = req.app.get('io');
        io.emit('backupRequested', { emergencyId, driverId: req.user.userId });
        io.emit('emergencyStatusUpdate', emergency);

        res.json({ message: 'Backup requested, ticket re-opened' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get all drivers (Admin only)
router.get('/', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin only' });

        // Self-healing: Check for stuck 'BUSY' drivers
        const busyDrivers = await User.find({
            role: { $in: ['ambulance', 'police', 'fire'] },
            vehicleStatus: 'BUSY'
        });

        for (const driver of busyDrivers) {
            // Check if they actually have an active assignment
            const activeAssignment = await Emergency.findOne({
                assignedDriver: driver._id,
                status: { $in: ['NEW', 'ACKNOWLEDGED', 'IN_PROGRESS'] }
            });

            if (!activeAssignment) {
                // False busy! Fix it.
                await User.findByIdAndUpdate(driver._id, { vehicleStatus: 'AVAILABLE' });
                console.log(`Auto-corrected driver ${driver.fullName} to AVAILABLE`);
            }
        }

        const drivers = await User.find({
            role: { $in: ['ambulance', 'police', 'fire'] }
        }).select('-password');

        res.json(drivers);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// Reset Driver Simulation (Demo Feature)
router.post('/reset', auth, async (req, res) => {
    try {
        await Emergency.updateMany(
            { assignedDriver: req.user.userId },
            { assignedDriver: null, status: 'NEW', backupRequested: false }
        );

        const driver = await User.findByIdAndUpdate(
            req.user.userId,
            {
                vehicleStatus: 'AVAILABLE',
                'location.latitude': 20.5937, // Reset to Base
                'location.longitude': 78.9629
            },
            { new: true }
        );

        const io = req.app.get('io');
        io.emit('driverLocationUpdate', driver);
        // Force refresh of emergencies in admin
        const emergencies = await Emergency.find().populate('user');
        io.emit('emergencyStatusUpdate', {}); // Trigger generic update or specific? Better to just let admin fetch.
        // Actually, we should find the emergencies we just modified and emit updates for them
        // But for demo simplicity, we can rely on manual refresh or next polling

        res.json({ message: 'Simulation Reset', driver });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// Global Reset for Admin (Reset All Units)
router.post('/reset-all', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            console.log('Reset-All attempted by non-admin:', req.user);
            return res.status(403).json({ message: 'Admin only' });
        }

        console.log('--- SYSTEM RESET INITIATED BY ADMIN ---');

        // 1. CLEAR all Emergencies (Factory Reset)
        const emUpdate = await Emergency.deleteMany({});
        console.log(`Reset: Deleted all ${emUpdate.deletedCount} emergencies`);

        // 2. Reset all Drivers to AVAILABLE and Base Location
        const drUpdate = await User.updateMany(
            { role: { $in: ['ambulance', 'police', 'fire'] } },
            {
                vehicleStatus: 'AVAILABLE',
                'location.latitude': 12.9716, // Bengaluru (Better for demo)
                'location.longitude': 77.5946
            }
        );
        console.log(`Reset Drivers: ${drUpdate.modifiedCount} modified`);

        const io = req.app.get('io');

        // Emit generic updates to force everyone to refresh
        const drivers = await User.find({ role: { $in: ['ambulance', 'police', 'fire'] } });
        drivers.forEach(d => io.emit('driverLocationUpdate', d));

        // Find all emergencies to broadcast updates (or just rely on client refresh)
        // Broadcasting 'emergencyStatusUpdate' for all might be too much, 
        // but let's emit a special 'systemReset' event if we detailed it, 
        // otherwise just let them poll or rely on the driver update.
        // For the demo, let's just send a simple emit that admin client listens to?
        // Actually, let's just return success and let the button handler reload the page.

        res.json({ message: 'System Reset Complete' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
