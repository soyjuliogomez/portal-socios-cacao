const assert=require('node:assert/strict')
process.env.DB=':memory:'
process.env.CLAVE_SECRETARIA='test'
const handler=require('./servidor.cjs')
const {socios,valido,periodo,totales}=require('./datos.js')
async function call(url,body,auth=false,status=200){
 const headers={'content-type':'application/json'}
 if(auth)headers.authorization='Basic '+Buffer.from('secretaria:test').toString('base64')
 let result
 await handler({url,headers,method:body?'POST':'GET',async *[Symbol.asyncIterator](){yield JSON.stringify(body)}},
 {setHeader(){},writeHead(code){assert.equal(code,status)},end(v){result=v}})
 return JSON.parse(result)
}
async function test(){
 assert.equal(socios.length,20)
 assert.equal(new Set(socios.map(s=>s.id)).size,20)
 assert.equal(socios.filter(s=>s.finca).length,5)
 await call('/gestion',null,false,401)
 await call('/cacao.sqlite',null,false,404)
 const login={id:'1234',pin:'1234'}
 await call('/consulta',{...login,pin:'0000'},false,403)
 const juan=await call('/consulta',login)
 assert.equal(juan.nombre,'Juan Infante')
 assert.equal(juan.cupo-juan.vendido,150)
 assert(!valido(juan,150.001))
 const edit={id:juan.id,anterior:300,cupo:325.5}
 await call('/gestion',{...edit,cupo:149},true,400)
 await call('/gestion',edit,true)
 await call('/gestion',edit,true,409)
 const actual=await call('/consulta',login)
 assert.equal(actual.cupo-actual.vendido,175.5)
 assert.equal((await call('/gestion',null,true)).cambios.length,1)
 for(const s of socios.slice(1,5))assert.equal((await call('/consulta',{...login,id:s.id})).nombre,s.nombre)
 const ficha={...juan,nombre:'Juan Pérez',finca:'Las Flores',ha:14.5,coords:'-1.2,-79.6',zona:'El Empalme',provincia:'Guayas'}
 const cambio={id:juan.id,revision:0,ficha}
 await call('/gestion',{...cambio,ficha:{...ficha,coords:'91,0'}},true,400)
 await call('/gestion',cambio,true)
 await call('/gestion',cambio,true,409)
 const guardado=await call('/consulta',login)
 assert.equal(guardado.nombre,ficha.nombre)
 assert.equal(guardado.coords,ficha.coords)
 assert.equal(guardado.ha,14.5)
 assert.equal(guardado.cupo,325.5)
 assert.equal(periodo('2027-01-03','semana'),'2026-12-28')
 assert.equal(periodo('2027-01-04','semana'),'2027-01-04')
 const ventas=socios.flatMap(s=>s.ventas||[])
 const resumen=['dia','semana','mes'].map(tipo=>totales(ventas.filter(v=>periodo(v.fecha,tipo)===periodo('2026-11-25',tipo))))
 assert.deepEqual(resumen.map(x=>x.quintales),[110,330,660])
 assert.deepEqual(resumen.map(x=>x.importe),[1970000,5960000,11680000])
 console.log('Pruebas correctas')
}
test().catch(e=>{console.error(e);process.exitCode=1})
