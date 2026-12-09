const mongoose = require('mongoose');
const RouteSchema = new mongoose.Schema({
  nome: { type: String, required: true },
  motorista: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  alunos: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
  ativa: { type: Boolean, default: true },
}, { timestamps: true });
module.exports = mongoose.model('Route', RouteSchema);