const mongoose = require('mongoose');
const User = require('./models/User');
const Emergency = require('./models/Emergency');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/emergency-response')
    .then(() => console.log('Connected to MongoDB'))
    .catch((err) => console.error(err));

const reset = async () => {
    try {
        console.log('Resetting all users...');
        await User.updateMany(
            { role: { $in: ['ambulance', 'police', 'fire'] } },
            {
                vehicleStatus: 'AVAILABLE',
                'location.latitude': 20.5937,
                'location.longitude': 78.9629
            }
        );

        console.log('Resetting all emergencies...');
        await Emergency.updateMany(
            {},
            { assignedDriver: null, status: 'NEW', backupRequested: false }
        );

        console.log('DONE.');
        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

reset();
