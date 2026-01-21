const mongoose = require('mongoose');
const User = require('./models/User');
const bcrypt = require('bcryptjs');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/emergency-response')
    .then(() => console.log('Connected to MongoDB'))
    .catch((err) => console.error(err));

const seedDrivers = async () => {
    try {
        const password = await bcrypt.hash('driver123', 10);

        const drivers = [
            {
                fullName: 'Ambulance Unit 1',
                email: 'ambulance@resqnet.com',
                password,
                phone: '911-001',
                emergencyContact: 'Dispatch',
                bloodGroup: 'NA',
                role: 'ambulance',
                vehicleStatus: 'AVAILABLE',
                location: { latitude: 20.5937, longitude: 78.9629, lastUpdated: new Date() }
            },
            {
                fullName: 'Police Patrol 5',
                email: 'police@resqnet.com',
                password,
                phone: '100-005',
                emergencyContact: 'Dispatch',
                bloodGroup: 'NA',
                role: 'police',
                vehicleStatus: 'AVAILABLE',
                location: { latitude: 20.6000, longitude: 78.9700, lastUpdated: new Date() }
            }
        ];

        for (const d of drivers) {
            const exists = await User.findOne({ email: d.email });
            if (!exists) {
                await User.create(d);
                console.log(`Created ${d.role}: ${d.email}`);
            } else {
                console.log(`Driver ${d.email} already exists`);
            }
        }

        mongoose.connection.close();
    } catch (error) {
        console.error(error);
        mongoose.connection.close();
    }
};

seedDrivers();
