const http=require('node:http'),fs=require('node:fs'),{DatabaseSync}=require('node:sqlite')
const {combinar,validarFicha,valido}=require('./datos.js')
const clave=process.env.CLAVE_SECRETARIA
if(!clave) throw Error('Define CLAVE_SECRETARIA')
const db=new DatabaseSync(process.env.DB||'cacao.sqlite')
db.exec('CREATE TABLE IF NOT EXISTS cambios(id TEXT, anterior REAL, nuevo REAL, fecha TEXT)')
db.exec('CREATE TABLE IF NOT EXISTS fichas(id TEXT PRIMARY KEY, datos TEXT NOT NULL)')
function estado(){
 const cambios=db.prepare('SELECT * FROM cambios ORDER BY rowid DESC').all()
 return combinar(cambios,Object.fromEntries(db.prepare('SELECT * FROM fichas').all().map(r=>[r.id,JSON.parse(r.datos)])))
}
async function handler(req,res){
 const path=req.url.split('?')[0]
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 function json(data,status=200){res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
 try{
 if(['/secretaria.html','/gestion'].includes(path)&&req.headers.authorization!=='Basic '+Buffer.from('secretaria:'+clave).toString('base64')){
   res.setHeader('WWW-Authenticate','Basic realm="Secretaria", charset="UTF-8"')
   return json({},401)
 }
 if(req.method==='POST'&&['/gestion','/consulta'].includes(path)){
   if(req.headers['content-type']!=='application/json')return json({},415)
   let body=''
   for await(const chunk of req){body+=chunk;if(body.length>1024)return json({},413)}
   const {id,pin,cupo,anterior,ficha,revision}=JSON.parse(body)
   const s=estado().lista.find(x=>x.id===id)
   if(path==='/consulta')return pin==='1234'&&s?.finca?json(s):json({},403)
   if(ficha){
    const cambios=validarFicha(ficha)
    if(!s?.finca||!cambios)return json({},400)
    if(revision!==s.revision)return json({},409)
    db.prepare('INSERT OR REPLACE INTO fichas VALUES(?,?)').run(id,JSON.stringify({...cambios,revision:revision+1}))
    return json(estado())
   }
   if(!valido(s,cupo))return json({},400)
   if(s.cupo!==anterior)return json({},409)
   if(cupo!==anterior)db.prepare('INSERT INTO cambios VALUES(?,?,?,?)').run(id,anterior,cupo,new Date().toISOString())
   return json(estado())
 }
 if(path==='/gestion')return json(estado())
 const file=path==='/'?'index.html':path.slice(1)
 const types={'index.html':'text/html','secretaria.html':'text/html','datos.js':'text/javascript','portal.js':'text/javascript','panel.js':'text/javascript','panel.css':'text/css'}
 if(!Object.hasOwn(types,file))return json({},404)
 res.setHeader('Content-Type',types[file]+'; charset=utf-8')
 res.end(fs.readFileSync(__dirname+'/'+file,'utf8').replace('data-modo="local"','data-modo="servidor"'))
 }catch{if(!res.headersSent)json({},500);else res.end()}
}
module.exports=handler
if(require.main===module)http.createServer(handler).listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1')
