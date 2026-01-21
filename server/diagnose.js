const mongoose = require('mongoose');
const User = require('./models/User');
const Emergency = require('./models/Emergency');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/emergency-response')
    .then(() => console.log('Connected to MongoDB'))
    .catch((err) => console.error(err));

const diagnose = async () => {
    try {
        console.log('--- DIAGNOSTIC REPORT ---');

        const userCount = await User.countDocuments();
        console.log(`Total Users: ${userCount}`);

        const admins = await User.find({ role: 'admin' });
        console.log(`Admins: ${admins.length}`);
        admins.forEach(a => console.log(` - ${a.email} (${a._id})`));

        const drivers = await User.find({ role: { $in: ['ambulance', 'police', 'fire'] } });
        console.log(`Drivers: ${drivers.length}`);
        drivers.forEach(d => console.log(` - ${d.role.toUpperCase()}: ${d.fullName} (${d.email}) [${d.vehicleStatus}] Loc: ${d.location?.latitude},${d.location?.longitude}`));

        const emergencies = await Emergency.find();
        console.log(`Emergencies: ${emergencies.length}`);
        emergencies.forEach(e => console.log(` - ${e.type} (${e.status}) AssignedTo: ${e.assignedDriver} User: ${e.user}`));

        console.log('-------------------------');
        mongoose.connection.close();
    } catch (error) {
        console.error(error);
        mongoose.connection.close();
    }
};

diagnose();
