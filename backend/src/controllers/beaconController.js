const Beacon = require('../models/Beacon');
const Student = require('../models/Student');

exports.vincular = async (req, res) => {
  try {
    const { uuid, major, minor, etiqueta, studentId } = req.body;
    const combo = await Beacon.findOne({ uuid: uuid.toUpperCase(), major, minor });
    if (combo && combo.student && String(combo.student) !== String(studentId)) {
      return res.status(409).json({ erro: 'Dispositivo iBeacon ja atribuido' });
    }
    let beacon = combo;
    if (!beacon) beacon = await Beacon.create({ uuid, major, minor, etiqueta, status: 'ativo' });
    beacon.student = studentId;
    beacon.status = 'ativo';
    await beacon.save();
    await Student.findByIdAndUpdate(studentId, { beacon: beacon._id });
    return res.status(201).json(beacon);
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ erro: 'Dispositivo iBeacon ja atribuido' });
    return res.status(500).json({ erro: e.message });
  }
};

exports.resolver = async (req, res) => {
  const { uuid, major, minor } = req.query;
  const beacon = await Beacon.findOne({
    uuid: String(uuid).toUpperCase(),
    major: Number(major),
    minor: Number(minor),
    status: 'ativo',
  }).populate('student');
  if (!beacon || !beacon.student) return res.status(404).json({ erro: 'Beacon nao cadastrado' });
  return res.json({ beacon, student: beacon.student });
};