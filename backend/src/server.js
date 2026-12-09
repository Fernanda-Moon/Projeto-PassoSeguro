require('dotenv').config();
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
});