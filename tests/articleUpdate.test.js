const {test}=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const Article=require('../models/Article');
const Session=require('../models/AdminSession');
test('PUT article: origin, session, validation, allowed fields and missing article',async()=>{
 const oldOrigin=process.env.FRONTEND_ORIGINS, oldExists=Session.exists, oldUpdate=Article.findByIdAndUpdate;
 const origin='https://example.test'; process.env.FRONTEND_ORIGINS=origin;
 Session.exists=async()=>true;
 let calls=0, missing=false;
 Article.findByIdAndUpdate=async(id,update,options)=>{calls++;assert.deepEqual(Object.keys(update.$set).sort(),['content','imageUrl','redirectUrl','title','type','weekEnd','weekStart']);assert.equal(options.runValidators,true);return missing?null:{_id:id,createdAt:'2025-01-01',...update.$set};};
 const app=express();app.use(express.json());app.use('/articles',require('../routes/articleRoutes'));
 const server=app.listen(0,'127.0.0.1');
 try {
 await new Promise(r=>server.once('listening',r));
 const url=`http://127.0.0.1:${server.address().port}/articles/123456789012345678901234`;
 const body={title:'Test',content:'<p>Test</p>',createdAt:'evil',_id:'evil'};
 const send=(o=origin,cookie=true,data=body,target=url)=>fetch(target,{method:'PUT',headers:{origin:o,'Content-Type':'application/json',...(cookie?{cookie:'lvlup_session='+'a'.repeat(64)}:{})},body:JSON.stringify(data)});
 assert.equal((await send('https://bad.test')).status,403);
 assert.equal((await send(origin,false)).status,401);
 assert.equal((await send(origin,true,{...body,imageUrl:'javascript:alert(1)'})).status,400);
 assert.equal((await send(origin,true,body,url+'x')).status,400);
 assert.equal(calls,0);
 const res=await send();assert.equal(res.status,200);assert.equal((await res.json()).createdAt,'2025-01-01');
 missing=true;assert.equal((await send()).status,404);
 } finally {server.close();Session.exists=oldExists;Article.findByIdAndUpdate=oldUpdate;if(oldOrigin===undefined)delete process.env.FRONTEND_ORIGINS;else process.env.FRONTEND_ORIGINS=oldOrigin;}
});
