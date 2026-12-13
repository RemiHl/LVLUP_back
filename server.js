const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middlewares globaux
app.use(cors({origin: (process.env.FRONTEND_ORIGINS || 'http://localhost:5173').split(',').map(x=>x.trim())}));
app.use(express.json({limit:'256kb'}));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/rawg', require('./routes/rawgRoutes'));

// Import des routes
const articleRoutes = require('./routes/articleRoutes');
app.use('/api/articles', articleRoutes);

// Route de test
app.get('/', (req, res) => {
    res.send('✅ API LVLUP opérationnelle !');
});

// Route ping 
app.get('/health', (req, res) => {
    res.status(200).send('OK');
});

// Connexion MongoDB
mongoose
    .connect(process.env.MONGO_URI)
    .then(() => console.log('✅ Connecté à MongoDB'))
    .catch((err) => console.error('❌ Erreur MongoDB :', err.message));

// Lancement serveur
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Serveur en ligne sur http://localhost:${PORT}`);
});