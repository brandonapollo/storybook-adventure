require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const express = require('express');
const cors = require('cors');
const path = require('path');

const usersRouter = require('./routes/users');
const charactersRouter = require('./routes/characters');
const campaignsRouter = require('./routes/campaigns');
const gameRouter = require('./routes/game');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use('/api/users', usersRouter);
app.use('/api/characters', charactersRouter);
app.use('/api/campaigns', campaignsRouter);
app.use('/api/game', gameRouter);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Adventure Game server running on http://localhost:${PORT}`);
});
