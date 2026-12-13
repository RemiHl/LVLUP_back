const express = require('express');
const crypto = require('node:crypto');
const Session = require('../models/AdminSession');
const {hash,token,cookieName,cookieOptions,requireAdmin,requireOrigin} = require('../middlewares/authMiddleware');
const router = express.Router();
let attempts = 0, reset = 0;
router.use((req,res,next)=>{res.set('Cache-Control','no-store');next();});
router.post('/login', requireOrigin, async (req,res)=>{
  if(Date.now()>reset){attempts=0;reset=Date.now()+60000;}
  if(++attempts>10)return res.status(429).json({message:'Réessayez dans une minute'});
  const key=req.body?.key, secret=process.env.ADMIN_KEY;
  if(typeof key!=='string'||!secret||secret.length<32||!crypto.timingSafeEqual(Buffer.from(hash(key)),Buffer.from(hash(secret))))return res.status(401).json({message:'Clé invalide'});
  const old=token(req); if(old)await Session.deleteOne({digest:hash(old)});
  const value=crypto.randomBytes(32).toString('hex');
  const maxAge=4*60*60*1000;
  await Session.create({digest:hash(value),expiresAt:new Date(Date.now()+maxAge)});
  res.cookie(cookieName,value,{...cookieOptions,maxAge}).json({authenticated:true});
});
router.get('/session',requireAdmin,(req,res)=>res.json({authenticated:true}));
router.post('/logout',requireOrigin,async(req,res)=>{const value=token(req);if(value)await Session.deleteOne({digest:hash(value)});res.clearCookie(cookieName,cookieOptions).json({authenticated:false});});
module.exports=router;
