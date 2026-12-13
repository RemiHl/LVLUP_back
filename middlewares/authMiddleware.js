const crypto = require('node:crypto');
const Session = require('../models/AdminSession');
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const cookieName = 'lvlup_session';
const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/' };
function token(req) { return (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(cookieName + '='))?.slice(cookieName.length + 1) || ''; }
async function requireAdmin(req,res,next) {
  res.set('Cache-Control','no-store');
  const value = token(req);
  if (!/^[a-f0-9]{64}$/.test(value) || !await Session.exists({ digest: hash(value), expiresAt: { $gt: new Date() } })) return res.status(401).json({message:'Connexion requise'});
  next();
}
function requireOrigin(req,res,next) {
  const allowed = (process.env.FRONTEND_ORIGINS || 'http://localhost:5173').split(',').map(x=>x.trim());
  if (!allowed.includes(req.get('origin'))) return res.status(403).json({message:'Origine refusée'});
  next();
}
module.exports = {hash, token, cookieName, cookieOptions, requireAdmin, requireOrigin};
