const mongoose = require('mongoose');
const User = require('./models/User');
const bcrypt = require('bcrypt');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/emergency-response')
    .then(() => console.log('Connected to MongoDB'))
    .catch((err) => console.error(err));

const resetUsers = async () => {
    try {
        const password = await bcrypt.hash('admin', 10);
        const driverPassword = await bcrypt.hash('driver123', 10);

        // 1. Remove existing special users
        await User.deleteMany({ email: { $in: ['admin@admin.com', 'ambulance@resqnet.com', 'police@resqnet.com', 'fire@resqnet.com'] } });
        console.log('Cleared existing admin/driver accounts.');

        // 2. Create Admin
        await User.create({
            fullName: 'System Admin',
            email: 'admin@admin.com',
            phone: '0000000000',
            password, // 'admin'
            emergencyContact: 'N/A',
            bloodGroup: 'N/A',
            medicalConditions: 'None',
            role: 'admin'
        });
        console.log('Re-created Admin: admin@admin.com / admin');

        // 3. Create Drivers
        const drivers = [
            {
                fullName: 'Ambulance Unit 1',
                email: 'ambulance@resqnet.com',
                password: driverPassword,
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
                password: driverPassword,
                phone: '100-005',
                emergencyContact: 'Dispatch',
                bloodGroup: 'NA',
                role: 'police',
                vehicleStatus: 'AVAILABLE',
                location: { latitude: 20.6000, longitude: 78.9700, lastUpdated: new Date() }
            },
            {
                fullName: 'Fire Truck 3',
                email: 'fire@resqnet.com',
                password: driverPassword,
                phone: '101-003',
                emergencyContact: 'Dispatch',
                bloodGroup: 'NA',
                role: 'fire',
                vehicleStatus: 'AVAILABLE',
                location: { latitude: 20.5900, longitude: 78.9600, lastUpdated: new Date() }
            }
        ];

        await User.insertMany(drivers);
        console.log('Re-created Drivers with password: driver123');

        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

resetUsers();
