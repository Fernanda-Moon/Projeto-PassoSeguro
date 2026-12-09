const jwt = require('jsonwebtoken');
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
};