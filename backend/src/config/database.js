const mongoose = require('mongoose');

module.exports = async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI, { autoIndex: true });
    console.log('MongoDB conectado');
  } catch (err) {
    console.error('Erro MongoDB:', err.message);
    process.exit(1);
  }
};