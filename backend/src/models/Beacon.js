const mongoose = require('mongoose');

const BeaconSchema = new mongoose.Schema({
  uuid: { type: String, required: true, uppercase: true, trim: true },
  major: { type: Number, required: true },
  minor: { type: Number, required: true },
  etiqueta: { type: String, trim: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', default: null },
  status: { type: String, enum: ['ativo','inativo'], default: 'ativo' },
}, { timestamps: true });

BeaconSchema.index({ uuid: 1, major: 1, minor: 1 }, { unique: true });

module.exports = mongoose.model('Beacon', BeaconSchema);