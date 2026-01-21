const mongoose = require('mongoose');

const emergencySchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, required: true }, // Medical, Fire, Police, Accident
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    status: { type: String, enum: ['NEW', 'ACKNOWLEDGED', 'IN_PROGRESS', 'RESOLVED'], default: 'NEW' },
    createdAt: { type: Date, default: Date.now },
    assignedDriver: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    backupRequested: { type: Boolean, default: false },
    expireAt: { type: Date, expires: 0 } // TTL index: documents expire when current time > expireAt
});

module.exports = mongoose.model('Emergency', emergencySchema);
