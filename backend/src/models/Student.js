const mongoose = require('mongoose');

const StudentSchema = new mongoose.Schema({
  nome: { type: String, required: true },
  matricula: { type: String, required: true, unique: true },
  responsavel: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  turma: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom' },
  rota: { type: mongoose.Schema.Types.ObjectId, ref: 'Route' },
  beacon: { type: mongoose.Schema.Types.ObjectId, ref: 'Beacon', default: null },
  statusAtual: {
    type: String,
    enum: ['em_casa','em_transito','na_escola','presente_sala','ausente'],
    default: 'em_casa',
  },
}, { timestamps: true });

module.exports = mongoose.model('Student', StudentSchema);