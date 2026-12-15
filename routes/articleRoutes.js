const express = require('express');
const router = express.Router();
const Article = require('../models/Article');

const {requireAdmin, requireOrigin} = require('../middlewares/authMiddleware');

const weeklySort = { weekStart: -1, createdAt: -1, _id: -1 };
const latestWeekly = () => Article.findOne({ type: 'weekly' }).sort(weeklySort);
function publication(body) {
  const { type = 'news', weekStart, weekEnd } = body || {};
  if (type === 'news') return { type, weekStart: null, weekEnd: null };
  const valid = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
  if (type !== 'weekly' || !valid(weekStart) || !valid(weekEnd)) return null;
  if (new Date(weekStart).getUTCDay() !== 1 || Date.parse(weekEnd)-Date.parse(weekStart) !== 6*86400000) return null;
  return { type, weekStart, weekEnd };
}
router.get('/admin', requireAdmin, async (req,res) => {
  try { res.json(await Article.find().sort({createdAt:-1})); }
  catch { res.status(500).json({message:'Erreur serveur'}); }
});
router.get('/weekly/latest', async (req,res) => {
  res.set('Cache-Control','no-store');
  try { res.json(await latestWeekly()); }
  catch { res.status(500).json({message:'Erreur serveur'}); }
});
// Obtenir tous les articles
router.get('/', async (req, res) => {
  try {
    const articles = await Article.find({ $or: [{type: 'news'}, {type: {$exists:false}}] }).sort({ createdAt: -1 });
    res.json(articles);
  } catch (error) {
    console.error("❌ Erreur lors de la récupération des articles :", error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Obtenir un article par ID
router.get('/:id', async (req, res) => {
  try {
    res.set('Cache-Control','no-store');
    if (!/^[a-f0-9]{24}$/i.test(req.params.id)) return res.status(404).json({message:'Article non trouvé'});
    const article = await Article.findById(req.params.id);
    if (article?.type === 'weekly' && String((await latestWeekly())?._id) !== String(article._id)) return res.status(404).json({message:'Article non trouvé'});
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
    const fields = publication(req.body);
    if (!fields) return res.status(400).json({message:'Période ou type invalide (lundi à dimanche)'});
    const newArticle = new Article({ title, content, imageUrl, redirectUrl, ...fields });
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
  const fields = publication(req.body);
  if (!fields) return res.status(400).json({message:'Période ou type invalide (lundi à dimanche)'});
  try {
    const article = await Article.findByIdAndUpdate(req.params.id,
      { $set: { title, content, imageUrl, redirectUrl, ...fields } },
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