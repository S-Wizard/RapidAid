const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI).then(async () => {
    console.log('Connected to MongoDB');

    // 1. Move all drivers to Bengaluru
    const res = await User.updateMany(
        { role: { $in: ['ambulance', 'police', 'fire'] } },
        {
            'location.latitude': 12.9716, // Bengaluru
            'location.longitude': 77.5946,
            'location.lastUpdated': Date.now(),
            vehicleStatus: 'AVAILABLE' // Reset status too to be safe
        }
    );

    console.log(`Moved ${res.modifiedCount} units to Bengaluru.`);

    // 2. Clear current assignments to avoid "Ghost" long lines
    const Emergency = require('./models/Emergency');
    await Emergency.updateMany(
        { status: { $ne: 'RESOLVED' } },
        { assignedDriver: null, status: 'NEW' }
    );
    console.log('Unassigned active emergencies to force re-dispatch calculation.');

    process.exit();
}).catch(err => {
    console.error(err);
    process.exit(1);
});
