const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  nome: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  senha: { type: String, required: true, select: false },
  role: { type: String, enum: ['responsavel','motorista','professor','admin'], required: true },
  alunos: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
  rota: { type: mongoose.Schema.Types.ObjectId, ref: 'Route' },
  turma: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom' },
  pushToken: { type: String, default: null },
}, { timestamps: true });

UserSchema.pre('save', async function (next) {
  if (!this.isModified('senha')) return next();
  this.senha = await bcrypt.hash(this.senha, 10);
  next();
});

UserSchema.methods.compareSenha = function (plain) {
  return bcrypt.compare(plain, this.senha);
};

module.exports = mongoose.model('User', UserSchema);