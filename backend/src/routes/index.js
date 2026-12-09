const router = require('express').Router();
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

module.exports = router;