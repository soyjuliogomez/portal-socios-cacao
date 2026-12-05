const zonas = ['Mocache','El Empalme','Naranjal']
const nombres = 'Juan Infante|María Zambrano|Carlos Vera|Rosa Mendoza|Luis Cedeño|Ana Macías|Pedro Torres|Elena Bravo|José García|Carmen Ortiz|Miguel Castro|Diana Reyes|Manuel Solís|Lucía Mora|Ángel Díaz|Patricia León|Andrés Flores|Teresa Ruiz|Jorge Palma|Isabel Ríos'.split('|')
const fincas = [
 ['La Esperanza',12,300,[50,75,25],'-1.182,-79.505'],
 ['El Porvenir',8,200,[40,25],'-1.045,-79.626'],
 ['Las Palmas',15,375,[100,80,30],'-2.676,-79.617'],
 ['San José',6,150,[60,75],'-1.195,-79.492'],
 ['El Rocío',10,250,[80,20],'-1.037,-79.642']
]
const socios = nombres.map((nombre,i)=>{
 const base={nombre,id:i?String(9900000000+i):'1234',numero:String(i+1).padStart(3,'0'),zona:zonas[i%3]}
 if(!fincas[i]) return base
 const [finca,ha,cupo,cantidades,coords]=fincas[i]
 // Fechas y precios ficticios. Los importes se suman en centavos.
 const dias=[[25,18,10],[24,16],[23,19,11],[25,17],[24,12]][i]
 const ventas=cantidades.map((quintales,j)=>{
  const precio=17500+i*250-j*500
  return {quintales,precio,importe:quintales*precio,fecha:'2026-11-'+dias[j]}
 })
 return {...base,provincia:base.zona==="Mocache"?"Los Ríos":"Guayas",revision:0,finca,ha,cupo,coords,ventas,vendido:cantidades.reduce((a,b)=>a+b,0)}
})
const disponible=s=>Math.round((s.cupo-s.vendido)*100)/100
const slug=s=>normal(s.nombre).replace(/[^a-z0-9]+/g,'-')+'-'+s.id
function normal(v){return v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
function valido(s,n){return !!s?.finca && Number.isFinite(n)&&n>=s.vendido&&n<=999999&&Math.round(n*100)/100===n}
const fmt=n=>n.toLocaleString('es-EC',{maximumFractionDigits:2})

const remoto=typeof document!=='undefined'&&document.documentElement.dataset.modo==='servidor'
const historial=()=>JSON.parse(localStorage.getItem('cacao.cambios')||'[]')
function local(){
 const cambios=historial()
 return combinar(cambios,leerFichas())
}
const moneda=centavos=>new Intl.NumberFormat('es-EC',{style:'currency',currency:'USD'}).format(centavos/100)
const leerFichas=()=>JSON.parse(localStorage.getItem('cacao.fichas')||'{}')
function validarFicha(f){
 const datos={}
 for(const campo of ['nombre','finca','zona','provincia']){
  const valor=String(f?.[campo]??'').trim().replace(/\s+/g,' ')
  if(!/^[\p{L}\p{M}\d .'’()-]{1,80}$/u.test(valor)||!/[\p{L}\d]/u.test(valor))return null
  datos[campo]=valor
 }
 const partes=String(f.coords).split(',')
 if(partes.length!==2||partes.some(v=>!v.trim()))return null
 const [lat,lon]=partes.map(Number)
 if(!(Math.abs(lat)<=90&&Math.abs(lon)<=180&&Number(f.ha)>0&&Number(f.ha)<=999999))return null
 return {...datos,ha:Number(f.ha),coords:lat+','+lon}
}
function combinar(cambios,fichas){
 const lista=socios.map(s=>{
  if(!s.finca)return s
  const f=fichas[s.id]
  return {...s,...validarFicha(f),revision:f?.revision||0,cupo:cambios.find(c=>c.id===s.id)?.nuevo??s.cupo}
 })
 return {lista,cambios}
}
function periodo(fecha,tipo){
 const inicio=new Date(fecha+'T00:00:00Z')
 if(tipo==='semana')inicio.setUTCDate(inicio.getUTCDate()-(inicio.getUTCDay()+6)%7)
 if(tipo==='mes')inicio.setUTCDate(1)
 return inicio.toISOString().slice(0,10)
}
function totales(ventas){
 return ventas.reduce((t,v)=>({importe:t.importe+v.importe,quintales:t.quintales+v.quintales}),{importe:0,quintales:0})
}
if(typeof module!=='undefined')module.exports={socios,valido,combinar,validarFicha,periodo,totales}
