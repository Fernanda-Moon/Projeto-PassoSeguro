const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  beacon: { type: mongoose.Schema.Types.ObjectId, ref: 'Beacon' },
  tipo: {
    type: String,
    enum: ['embarque','desembarque','chegada_escola','presenca_sala','ajuste_manual'],
    required: true,
  },
  local: { type: String, enum: ['transporte','escola','sala','outro'], default: 'outro' },
  rssi: { type: Number },
  origem: { type: String, enum: ['automatico','manual'], default: 'automatico' },
  registradoPor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  observacao: { type: String },
}, { timestamps: true });

EventSchema.index({ student: 1, createdAt: -1 });

module.exports = mongoose.model('Event', EventSchema);