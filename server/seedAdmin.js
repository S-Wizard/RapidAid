const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/User');
require('dotenv').config();

const seedAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/emergency-response');
        console.log('Connected to MongoDB');

        const email = 'admin@admin.com';
        const password = 'admin'; // Simple password for demo

        // Check if admin exists
        let admin = await User.findOne({ email });
        if (admin) {
            console.log('Admin user already exists');
            // Update password just in case
            const salt = await bcrypt.genSalt(10);
            admin.password = await bcrypt.hash(password, salt);
            admin.role = 'admin';
            await admin.save();
            console.log('Admin password reset to: admin');
        } else {
            // Create new admin
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);

            admin = new User({
                fullName: 'System Admin',
                phone: '0000000000',
                email,
                password: hashedPassword,
                emergencyContact: 'N/A',
                bloodGroup: 'N/A',
                medicalConditions: 'None',
                role: 'admin'
            });

            await admin.save();
            console.log('Admin user created successfully');
        }

        console.log('Email: admin@admin.com');
        console.log('Password: admin');

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

seedAdmin();
