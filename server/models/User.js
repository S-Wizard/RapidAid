const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    fullName: { type: String, required: true },
    phone: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    emergencyContact: { type: String, required: true },
    bloodGroup: { type: String, required: true },
    medicalConditions: { type: String },
    role: { type: String, enum: ['user', 'admin', 'ambulance', 'police', 'fire'], default: 'user' },
    vehicleStatus: { type: String, enum: ['AVAILABLE', 'BUSY', 'OFF_DUTY'], default: 'OFF_DUTY' },
    location: {
        latitude: { type: Number },
        longitude: { type: Number },
        lastUpdated: { type: Date }
    },
    flags: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);
