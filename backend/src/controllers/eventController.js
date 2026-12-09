const Event = require('../models/Event');
const Student = require('../models/Student');
const User = require('../models/User');
const { enviarPush } = require('../services/push');

exports.criarAuto = async (req, res) => {
  try {
    const { studentId, beaconId, tipo, local, rssi } = req.body;
    const evento = await Event.create({
      student: studentId, beacon: beaconId, tipo, local, rssi, origem: 'automatico',
    });

    const mapaStatus = {
      embarque: 'em_transito',
      desembarque: 'na_escola',
      chegada_escola: 'na_escola',
      presenca_sala: 'presente_sala',
    };
    if (mapaStatus[tipo]) {
      await Student.findByIdAndUpdate(studentId, { statusAtual: mapaStatus[tipo] });
    }

    const aluno = await Student.findById(studentId).populate('responsavel');
    const titulos = {
      embarque: 'Embarque registrado',
      desembarque: 'Chegada a escola',
      chegada_escola: 'Chegada a escola',
      presenca_sala: 'Presenca em sala',
    };
    if (aluno && aluno.responsavel && aluno.responsavel.pushToken) {
      await enviarPush([aluno.responsavel.pushToken], titulos[tipo] || 'Novo evento',
        aluno.nome + ': ' + (titulos[tipo] || tipo), { studentId, tipo });
    }
    return res.status(201).json(evento);
  } catch (e) {
    return res.status(500).json({ erro: e.message });
  }
};

exports.ajusteManual = async (req, res) => {
  const { studentId, tipo, observacao } = req.body;
  const evento = await Event.create({
    student: studentId,
    tipo: tipo || 'ajuste_manual',
    local: 'sala',
    origem: 'manual',
    registradoPor: req.user.id,
    observacao,
  });
  await Student.findByIdAndUpdate(studentId, { statusAtual: 'presente_sala' });
  return res.status(201).json(evento);
};

exports.rotaMotorista = async (req, res) => {
  const motorista = await User.findById(req.user.id).populate({
    path: 'rota',
    populate: { path: 'alunos', populate: 'beacon' },
  });
  if (!motorista || !motorista.rota) return res.status(404).json({ erro: 'Rota nao atribuida' });
  return res.json(motorista.rota);
};

exports.turmaProfessor = async (req, res) => {
  const prof = await User.findById(req.user.id).populate({
    path: 'turma',
    populate: { path: 'alunos' },
  });
  if (!prof || !prof.turma) return res.status(404).json({ erro: 'Turma nao atribuida' });
  return res.json(prof.turma);
};