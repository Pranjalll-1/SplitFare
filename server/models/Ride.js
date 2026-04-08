const mongoose = require('mongoose');

const RideSchema = new mongoose.Schema({
  hostId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  destination: {
    type: String,
    required: [true, 'Destination is required'],
    trim: true
  },
  date: {
    type: Date,
    required: [true, 'Date is required']
  },
  time: {
    type: String,
    required: [true, 'Time is required'],
    match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Time must be in HH:MM format']
  },
  vehicleType: {
    type: String,
    enum: ['Auto', 'Cab Mini', 'Cab SUV'],
    required: [true, 'Vehicle type is required']
  },
  totalSeats: {
    type: Number,
    required: [true, 'Total seats is required'],
    min: 1
  },
  availableSeats: {
    type: Number,
    required: true
  },
  joiners: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  status: {
    type: String,
    enum: ['Active', 'Full', 'Expired'],
    default: 'Active'
  }
}, { timestamps: true });

// Automatically set availableSeats to totalSeats if not provided
RideSchema.pre('save', function(next) {
  if (this.isNew && this.availableSeats === undefined) {
    this.availableSeats = this.totalSeats;
  }
  next();
});

module.exports = mongoose.model('Ride', RideSchema);
