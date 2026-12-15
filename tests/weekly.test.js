const {test}=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const Article=require('../models/Article');
const Session=require('../models/AdminSession');
test('weekly visibility, private history and period validation',async()=>{
 const latest={_id:'123456789012345678901234',type:'weekly'}, old={_id:'123456789012345678901235',type:'weekly'}, news={_id:'123456789012345678901236'};
 Article.findOne=()=>({sort:async()=>latest});
 Article.findById=async id=>[latest,old,news].find(a=>a._id===id);
 Article.find=filter=>({sort:async()=>filter?(assert.deepEqual(filter,{$or:[{type:'news'},{type:{$exists:false}}]}),[news]):[latest,old,news]});
 Session.exists=async()=>true;
 Article.findByIdAndUpdate=async(id,update)=>({...update.$set,_id:id});
 const app=express();app.use(express.json());app.use('/articles',require('../routes/articleRoutes'));
 const server=app.listen(0,'127.0.0.1');
 try {await new Promise(r=>server.once('listening',r));const url=`http://127.0.0.1:${server.address().port}/articles`;
 const headers={cookie:'lvlup_session='+'a'.repeat(64),origin:'http://localhost:5173','Content-Type':'application/json'};
 assert.deepEqual(await (await fetch(url)).json(),[news]);
 assert.deepEqual(await (await fetch(url+'/weekly/latest')).json(),latest);
 assert.equal((await fetch(url+'/'+old._id)).status,404);
 assert.equal((await fetch(url+'/'+latest._id)).status,200);
 assert.equal((await fetch(url+'/admin')).status,401);
 assert.deepEqual(await (await fetch(url+'/admin',{headers})).json(),[latest,old,news]);
 const send=body=>fetch(url+'/'+old._id,{method:'PUT',headers,body:JSON.stringify({title:'Test',content:'Test',type:'weekly',...body})});
 assert.equal((await send({weekStart:'2026-12-08',weekEnd:'2026-12-13'})).status,400);
 assert.equal((await send({weekStart:'2026-12-07',weekEnd:'2026-12-13'})).status,200);
 } finally {server.close();}
});
