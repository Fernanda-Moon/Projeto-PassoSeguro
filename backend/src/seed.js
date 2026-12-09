require('dotenv').config();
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
})();