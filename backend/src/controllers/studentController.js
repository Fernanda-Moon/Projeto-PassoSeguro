const Student = require('../models/Student');
const Event = require('../models/Event');

exports.meusAlunos = async (req, res) => {
  const alunos = await Student.find({ responsavel: req.user.id })
    .populate('beacon')
    .populate('turma', 'nome');
  return res.json(alunos);
};

exports.timeline = async (req, res) => {
  const { id } = req.params;
  const inicio = new Date(); inicio.setHours(0, 0, 0, 0);
  const eventos = await Event.find({ student: id, createdAt: { $gte: inicio } })
    .sort({ createdAt: -1 });
  return res.json(eventos);
};