const mongoose = require('mongoose');
const ClassroomSchema = new mongoose.Schema({
  nome: { type: String, required: true },
  professor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  alunos: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
}, { timestamps: true });
module.exports = mongoose.model('Classroom', ClassroomSchema);