const router=require('express').Router();
let count=0, reset=0;
router.get(/.*/,async(req,res)=>{
  if(Date.now()>reset){count=0;reset=Date.now()+60000;}
  if(++count>120)return res.status(429).json({message:'Trop de requêtes'});
  if(!process.env.RAWG_API_KEY)return res.status(503).json({message:'RAWG non configuré'});
  const path=req.path;
  if(!/^\/games(?:\/\d{1,12}(?:\/screenshots)?)?$/.test(path))return res.sendStatus(404);
  const url=new URL('https://api.rawg.io/api'+path);
  if(path==='/games'){
    const {search,dates,ordering,page_size}=req.query;
    if(typeof search==='string'&&search.length<=200)url.searchParams.set('search',search);
    if(typeof dates==='string'&&/^\d{4}-\d{2}-\d{2},\d{4}-\d{2}-\d{2}$/.test(dates))url.searchParams.set('dates',dates);
    if(['released','-released','name','-name','-added','-metacritic'].includes(ordering))url.searchParams.set('ordering',ordering);
    for(const field of ['platforms','genres']) {
      const value=req.query[field];
      if(typeof value==='string' && /^\d{1,8}$/.test(value))url.searchParams.set(field,value);
    }
    const {page,metacritic}=req.query;
    if(typeof page==='string' && /^[1-9]\d{0,3}$/.test(page))url.searchParams.set('page',page);
    if(typeof metacritic==='string' && /^(?:0,49|50,74|75,100|90,100)$/.test(metacritic))url.searchParams.set('metacritic',metacritic);
    if(page_size==='20')url.searchParams.set('page_size','20');
  }
  url.searchParams.set('key',process.env.RAWG_API_KEY);
  try {const response=await fetch(url,{signal:AbortSignal.timeout(12000),redirect:'error'});if(!response.ok)return res.status(response.status===429?429:502).json({message:'RAWG indisponible'});
    const data=await response.json();
    
    const clean=JSON.parse(JSON.stringify(data).split(process.env.RAWG_API_KEY).join('[redacted]').split(encodeURIComponent(process.env.RAWG_API_KEY)).join('[redacted]'));
    if(clean&&typeof clean==='object'){const hasNext=typeof clean.next==='string' && !!clean.next; const hasPrevious=typeof clean.previous==='string' && !!clean.previous; delete clean.next;delete clean.previous; if(path==='/games'){clean.hasNext=hasNext;clean.hasPrevious=hasPrevious;}}
    res.json(clean);
  }catch{return res.status(502).json({message:'RAWG indisponible'});}
});
module.exports=router;
