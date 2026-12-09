const fs = require('fs');
const path = require('path');

const files = {
  'package.json': JSON.stringify({
    name: "passoseguro-backend",
    version: "1.0.0",
    main: "src/server.js",
    scripts: {
      dev: "nodemon src/server.js",
      start: "node src/server.js",
      seed: "node src/seed.js"
    },
    dependencies: {
      bcryptjs: "^2.4.3",
      cors: "^2.8.5",
      dotenv: "^16.4.5",
      express: "^4.19.2",
      jsonwebtoken: "^9.0.2",
      mongoose: "^8.4.0",
      morgan: "^1.10.0",
      "expo-server-sdk": "^3.10.0"
    },
    devDependencies: {
      nodemon: "^3.1.0"
    }
  }, null, 2),
  
  '.env': `PORT=3333
MONGO_URI=mongodb://127.0.0.1:27017/passoseguro
JWT_SECRET=troque_por_um_segredo_forte_256bits
JWT_EXPIRES=8h`,

  'src/config/database.js': `const mongoose = require('mongoose');

module.exports = async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI, { autoIndex: true });
    console.log('MongoDB conectado');
  } catch (err) {
    console.error('Erro MongoDB:', err.message);
    process.exit(1);
  }
};`,

  'src/models/User.js': `const mongoose = require('mongoose');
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

module.exports = mongoose.model('User', UserSchema);`,

  'src/models/Student.js': `const mongoose = require('mongoose');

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

module.exports = mongoose.model('Student', StudentSchema);`,

  'src/models/Beacon.js': `const mongoose = require('mongoose');

const BeaconSchema = new mongoose.Schema({
  uuid: { type: String, required: true, uppercase: true, trim: true },
  major: { type: Number, required: true },
  minor: { type: Number, required: true },
  etiqueta: { type: String, trim: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', default: null },
  status: { type: String, enum: ['ativo','inativo'], default: 'ativo' },
}, { timestamps: true });

BeaconSchema.index({ uuid: 1, major: 1, minor: 1 }, { unique: true });

module.exports = mongoose.model('Beacon', BeaconSchema);`,

  'src/models/Route.js': `const mongoose = require('mongoose');
const RouteSchema = new mongoose.Schema({
  nome: { type: String, required: true },
  motorista: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  alunos: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
  ativa: { type: Boolean, default: true },
}, { timestamps: true });
module.exports = mongoose.model('Route', RouteSchema);`,

  'src/models/Classroom.js': `const mongoose = require('mongoose');
const ClassroomSchema = new mongoose.Schema({
  nome: { type: String, required: true },
  professor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  alunos: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
}, { timestamps: true });
module.exports = mongoose.model('Classroom', ClassroomSchema);`,

  'src/models/Event.js': `const mongoose = require('mongoose');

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

module.exports = mongoose.model('Event', EventSchema);`,

  'src/middlewares/auth.js': `const jwt = require('jsonwebtoken');

module.exports = function auth(...rolesPermitidas) {
  return (req, res, next) => {
    const header = req.headers.authorization;
    if (!header) return res.status(401).json({ erro: 'Token ausente' });
    const [, token] = header.split(' ');
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      req.user = payload;
      if (rolesPermitidas.length && !rolesPermitidas.includes(payload.role)) {
        return res.status(403).json({ erro: 'Acesso negado ao perfil' });
      }
      next();
    } catch {
      return res.status(401).json({ erro: 'Token invalido/expirado' });
    }
  };
};`,

  'src/services/push.js': `const { Expo } = require('expo-server-sdk');
const expo = new Expo();

async function enviarPush(tokens, titulo, corpo, data = {}) {
  const mensagens = [];
  for (const token of tokens) {
    if (!token || !Expo.isExpoPushToken(token)) continue;
    mensagens.push({ to: token, sound: 'default', title: titulo, body: corpo, data, priority: 'high' });
  }
  if (!mensagens.length) return;
  const chunks = expo.chunkPushNotifications(mensagens);
  for (const chunk of chunks) {
    try { await expo.sendPushNotificationsAsync(chunk); }
    catch (e) { console.error('Erro push:', e); }
  }
}

module.exports = { enviarPush };`,

  'src/controllers/authController.js': `const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.login = async (req, res) => {
  try {
    const { email, senha } = req.body;
    const user = await User.findOne({ email }).select('+senha');
    if (!user) return res.status(401).json({ erro: 'Identificador ou senha invalidos' });
    if (!(await user.compareSenha(senha)))
      return res.status(401).json({ erro: 'Identificador ou senha invalidos' });

    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES,
    });

    return res.json({
      token,
      user: { id: user._id, nome: user.nome, email: user.email, role: user.role },
    });
  } catch (e) {
    return res.status(500).json({ erro: 'Falha na autenticacao', detalhe: e.message });
  }
};

exports.registrarPushToken = async (req, res) => {
  await User.findByIdAndUpdate(req.user.id, { pushToken: req.body.pushToken });
  return res.json({ ok: true });
};`,

  'src/controllers/studentController.js': `const Student = require('../models/Student');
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
};`,

  'src/controllers/beaconController.js': `const Beacon = require('../models/Beacon');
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
};`,

  'src/controllers/eventController.js': `const Event = require('../models/Event');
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
};`,

  'src/routes/index.js': `const router = require('express').Router();
const auth = require('../middlewares/auth');
const authC = require('../controllers/authController');
const studentC = require('../controllers/studentController');
const beaconC = require('../controllers/beaconController');
const eventC = require('../controllers/eventController');

router.post('/auth/login', authC.login);
router.post('/auth/push-token', auth('responsavel','motorista','professor','admin'), authC.registrarPushToken);

router.get('/responsavel/alunos', auth('responsavel'), studentC.meusAlunos);
router.get('/responsavel/alunos/:id/timeline', auth('responsavel'), studentC.timeline);

router.post('/beacons/vincular', auth('admin'), beaconC.vincular);
router.get('/beacons/resolver', beaconC.resolver);

router.post('/events/auto', auth('motorista','professor'), eventC.criarAuto);
router.post('/events/manual', auth('professor'), eventC.ajusteManual);

router.get('/motorista/rota', auth('motorista'), eventC.rotaMotorista);
router.get('/professor/turma', auth('professor'), eventC.turmaProfessor);

module.exports = router;`,

  'src/server.js': `require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const connectDB = require('./config/database');
const routes = require('./routes');

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));
app.use('/api', routes);

app.get('/', (_, res) => res.json({ ok: true, service: 'PassoSeguro API' }));

const PORT = process.env.PORT || 3333;
connectDB().then(() => {
  app.listen(PORT, () => console.log('API em http://localhost:' + PORT));
});`,

  'src/seed.js': `require('dotenv').config();
const connectDB = require('./config/database');
const User = require('./models/User');
const Student = require('./models/Student');
const Route = require('./models/Route');
const Classroom = require('./models/Classroom');
const Beacon = require('./models/Beacon');

(async () => {
  await connectDB();
  await Promise.all([User, Student, Route, Classroom, Beacon].map(m => m.deleteMany()));

  await User.create({ nome: 'Admin', email: 'admin@passo.com', senha: '123456', role: 'admin' });
  const resp = await User.create({ nome: 'Fernanda', email: 'resp@passo.com', senha: '123456', role: 'responsavel' });
  const mot  = await User.create({ nome: 'Carlos', email: 'mot@passo.com', senha: '123456', role: 'motorista' });
  const prof = await User.create({ nome: 'Maria', email: 'prof@passo.com', senha: '123456', role: 'professor' });

  const turma = await Classroom.create({ nome: '3B', professor: prof._id });
  const rota  = await Route.create({ nome: 'Rota Centro', motorista: mot._id });
  const aluno = await Student.create({ nome: 'Joao', matricula: '2026001', responsavel: resp._id, turma: turma._id, rota: rota._id });

  const beacon = await Beacon.create({
    uuid: 'F7826DA6-4FA2-4E98-8024-BC5B71E0893E',
    major: 100, minor: 1, etiqueta: 'Mochila Joao', student: aluno._id,
  });

  await Student.findByIdAndUpdate(aluno._id, { beacon: beacon._id });
  await Classroom.findByIdAndUpdate(turma._id, { $push: { alunos: aluno._id } });
  await Route.findByIdAndUpdate(rota._id, { $push: { alunos: aluno._id } });
  await User.findByIdAndUpdate(resp._id, { $push: { alunos: aluno._id } });
  await User.findByIdAndUpdate(prof._id, { turma: turma._id });
  await User.findByIdAndUpdate(mot._id,  { rota: rota._id });

  console.log('Seed concluido. Senha de todos: 123456');
  process.exit(0);
})();`
};

for (const [filePath, content] of Object.entries(files)) {
  const dir = path.dirname(filePath);
  if (dir !== '.') fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(filePath, content.trim());
  console.log('Criado:', filePath);
}
console.log('✅ Todos os arquivos foram criados/sobrescritos com sucesso!');