const express = require('express');
const router = express.Router();
const Article = require('../models/Article');

const {requireAdmin, requireOrigin} = require('../middlewares/authMiddleware');

// Obtenir tous les articles
router.get('/', async (req, res) => {
  try {
    const articles = await Article.find().sort({ createdAt: -1 });
    res.json(articles);
  } catch (error) {
    console.error("❌ Erreur lors de la récupération des articles :", error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Obtenir un article par ID
router.get('/:id', async (req, res) => {
  try {
    const article = await Article.findById(req.params.id);
    if (!article) return res.status(404).json({ message: 'Article non trouvé' });
    res.json(article);
  } catch (error) {
    console.error('❌ Erreur lors de la récupération de l’article :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Créer un nouvel article (protégé)
router.post('/', requireOrigin, requireAdmin, async (req, res) => {
  try {
    const { title, content, imageUrl, redirectUrl } = req.body;
    if (![title,content].every(x=>typeof x==='string' && x.trim()) || title.length>300 || content.length>200000 || ![imageUrl,redirectUrl].every(x=>x===undefined || x==='' || (typeof x==='string' && x.length<=2048 && /^https?:\/\//i.test(x)))) return res.status(400).json({message:'Article invalide'});
    const newArticle = new Article({ title, content, imageUrl, redirectUrl });
    await newArticle.save();
    res.status(201).json(newArticle);
  } catch (error) {
    console.error('❌ Erreur création article :', error);
    res.status(400).json({ message: 'Erreur lors de la création de l’article' });
  }
});

// Modifier un article (protégé, champs explicitement autorisés)
router.put('/:id', requireOrigin, requireAdmin, async (req, res) => {
  if (!/^[a-f0-9]{24}$/i.test(req.params.id)) return res.status(400).json({message:'Identifiant invalide'});
  const { title, content, imageUrl = '', redirectUrl = '' } = req.body || {};
  if (![title,content].every(x=>typeof x==='string' && x.trim()) || title.length>300 || content.length>200000 || ![imageUrl,redirectUrl].every(x=>x==='' || (typeof x==='string' && x.length<=2048 && /^https?:\/\//i.test(x)))) return res.status(400).json({message:'Article invalide'});
  try {
    const article = await Article.findByIdAndUpdate(req.params.id,
      { $set: { title, content, imageUrl, redirectUrl } },
      { new: true, runValidators: true });
    if (!article) return res.status(404).json({message:'Article non trouvé'});
    res.json(article);
  } catch (error) {
    res.status(500).json({message:'Erreur lors de la modification de l’article'});
  }
});

// Supprimer un article (protégé)
router.delete('/:id', requireOrigin, requireAdmin, async (req, res) => {
  try {
    const deleted = await Article.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Article non trouvé' });
    res.json({ message: 'Article supprimé' });
  } catch (error) {
    console.error('❌ Erreur suppression article :', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;