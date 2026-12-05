const $=q=>document.querySelector(q)
const menu=[
 ['inicio','Inicio','M3 11 12 3l9 8v10h-6v-7H9v7H3z'],
 ['socios','Socios','M16 21v-2a7 7 0 0 0-14 0v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 4q6 3 0 6m1 4q4 1 4 7'],
 ['ventas','Ventas','M4 3h16v18l-4-2-4 2-4-2-4 2zM8 8h8M8 12h6'],
 ['fincas','Fincas','M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0'],
 ['cambios','Cambios','M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v6l4 2']
]
let state,query='',zona='',estado='',timer
const iniciales=s=>s.nombre.split(' ').slice(0,2).map(x=>x[0]).join('')
const avatar=s=>'<span class="avatar">'+iniciales(s)+'</span>'
const link=s=>'<a href="#socios/'+s.id+'">'+s.nombre+'</a>'
const route=s=>'<a target="_blank" rel="noreferrer" href="https://www.google.com/maps/dir/?api=1&destination='+s.coords+'">Cómo llegar ↗</a>'
const row=(a,b)=>'<div class="line"><span>'+a+'</span><b>'+b+'</b></div>'
const stats=items=>'<div class="stats">'+items.map(([a,b])=>'<div class="stat">'+a+'<b>'+fmt(b)+'</b></div>').join('')+'</div>'
const title=(a,b)=>'<h1>'+a+'</h1><p>'+b+'</p>'
const table=(cols,rows)=>'<div class="scroll"><table><thead><tr>'+cols.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((x,i)=>'<td data-label="'+cols[i]+'">'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
const date=d=>new Date(d+'T12:00:00').toLocaleDateString('es-EC',{dateStyle:'medium'})
function notify(t){clearTimeout(timer);$('#msg').textContent=t;timer=setTimeout(()=>$('#msg').textContent='',4500)}
function filter(){
 const list=state.lista.filter(s=>(!zona||zona===s.zona)&&(!estado||estado===(s.finca?'Completa':'Pendiente'))&&normal(s.nombre+' '+s.id).includes(normal(query.trim())))
 $('#count').textContent=list.length+' de '+state.lista.length+' socios · Cupos en quintales'
 $('#rows').innerHTML=list.length?table(['Socio','Cantón','Ficha','Asignado','Vendido','Disponible',''],list.map(s=>[
 '<div class="person">'+avatar(s)+'<div>'+(s.finca?link(s):s.nombre)+'<br><small>C.I. '+s.id+'</small></div></div>',s.zona,
 s.finca?'<span class="badge">Completa</span>':'<span class="badge pending">Pendiente</span>',
 ...(s.finca?[fmt(s.cupo),fmt(s.vendido),'<b>'+fmt(disponible(s))+'</b>','<a href="#socios/'+s.id+'">Ver ficha ›</a>']:['—','—','—','—'])
 ])):'<p>Sin coincidencias. Prueba otro nombre, cédula o filtro.</p>'
}
function directory(){
 $('article').innerHTML=title('Directorio de socios','Busca un socio para consultar su finca, revisar sus ventas o modificar su cupo.')+
 '<section><div class="actions"><input type="search" aria-label="Buscar socio" placeholder="Buscar por nombre o cédula"><select aria-label="Cantón"><option value="">Todos los cantones</option>'+[...new Set(state.lista.map(x=>x.zona))].map(z=>'<option>'+z+'</option>').join('')+'</select><select aria-label="Ficha"><option value="">Todas las fichas</option><option>Completa</option><option>Pendiente</option></select></div><p id="count"></p><div id="rows"></div></section>'
 const fields=document.querySelectorAll('.actions input,.actions select')
 fields.forEach((el,i)=>{el.value=[query,zona,estado][i];el.oninput=()=>{[query,zona,estado]=Array.from(fields,x=>x.value);filter()}})
 filter()
}
function share(s){
 const url=new URL('index.html',location.href)
 const params=new URLSearchParams({cupo:s.cupo,fecha:Date.now(),nombre:s.nombre,ha:s.ha,zona:s.zona,revision:s.revision})
 url.hash=slug(s)+(remoto?'':'?'+params)
 $('#url').value=url.href
 $('#open').href=url.href
 $('#recipient').textContent=s.nombre+' · Consulta con cédula y PIN de prueba 1234'
 $('#hint').textContent=remoto?'La consulta refleja el último cupo guardado.':'Demo local. En otro dispositivo el enlace muestra el cupo al compartirlo. Vuelve a compartir si cambia.'
 $('#copy').textContent='Copiar enlace'
 $('dialog').showModal()
}
$('#copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('#url').value);$('#copy').textContent='Copiado ✓'}
 catch{$('#url').select();$('#hint').textContent='Copia el enlace seleccionado con el menú de tu dispositivo.'}
}
function terreno(s){
 const [lat,lon]=s.coords.split(',').map(Number)
 const box=[lon-.018,lat-.009,lon+.018,lat+.009].join(',')
 const mapa='https://www.openstreetmap.org/export/embed.html?bbox='+box+'&layer=mapnik&marker='+s.coords
 return `<section class="landCard">
 <header><h2>Datos del terreno</h2><button id="editLand">Editar terreno</button></header>
 <div class="map">
 <iframe title="Mapa de ${s.finca}" tabindex="-1" referrerpolicy="no-referrer" src="${mapa}"></iframe>
 <a target="_blank" rel="noreferrer" href="https://www.google.com/maps/search/?api=1&query=${s.coords}"><span>Ver ubicación ↗</span></a>
 </div>
 <div class="directions"><small>Ubicación de ejemplo</small>${route(s)}</div>
 ${row('Finca',s.finca)}${row('Superficie',fmt(s.ha)+' hectáreas')}
 ${row('Cantón',s.zona)}${row('Provincia',s.provincia)}${row('Coordenadas',s.coords)}
 </section>`
}
function editar(s,nombre){
 const d=document.createElement('dialog')
 const [lat,lon]=s.coords.split(',')
 const campo=(label,key,value,opts='maxlength="80"')=>`<label>${label}<input required name="${key}" value="${value}" ${opts}></label>`
 d.innerHTML=`<form><h2>${nombre?'Editar nombre':'Editar datos del terreno'}</h2>
 ${nombre?campo('Nombre del socio','nombre',s.nombre):
 campo('Nombre de la finca','finca',s.finca)+campo('Superficie en hectáreas','ha',s.ha,'type="number" step="any" min="0.000001" max="999999"')+
 campo('Cantón','zona',s.zona)+campo('Provincia','provincia',s.provincia)+
 '<div class="pair">'+campo('Latitud','lat',lat,'type="number" step="any" min="-90" max="90"')+
 campo('Longitud','lon',lon,'type="number" step="any" min="-180" max="180"')+'</div><p>El mapa y la ruta usarán estas coordenadas.</p>'}
 <p role="alert"></p><div class="buttons"><button type="button">Cancelar</button><button class="green">Guardar cambios</button></div></form>`
 document.body.append(d)
 d.onclose=()=>d.remove()
 d.querySelector('button').onclick=()=>d.close()
 d.querySelector('form').onsubmit=async e=>{
  e.preventDefault()
  const fields=Object.fromEntries(new FormData(e.target))
  const ficha=validarFicha({...s,...fields,coords:nombre?s.coords:fields.lat+','+fields.lon})
  const error=d.querySelector('[role=alert]')
  if(!ficha){error.textContent='Revisa los nombres, la superficie y las coordenadas.';return}
  const save=d.querySelector('.green')
  save.disabled=true
  try{
   if(remoto){
    const r=await fetch('gestion',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:s.id,revision:s.revision,ficha})})
    if(!r.ok)throw Error()
    state=await r.json()
   }else{
    const fichas=leerFichas()
    if((fichas[s.id]?.revision||0)!==s.revision)throw Error()
    fichas[s.id]={...ficha,revision:s.revision+1}
    localStorage.setItem('cacao.fichas',JSON.stringify(fichas))
    state=local()
   }
   d.close()
   query=zona=''
   render()
   notify(nombre?'Nombre actualizado':'Datos del terreno guardados')
  }catch{save.disabled=false;error.textContent='No se pudo guardar. Recarga la ficha y vuelve a intentarlo.'}
 }
 d.showModal()
}
function detalle(ventas){
 return table(['Fecha',...(ventas[0]?.x?['Socio']:[]),'Quintales','Precio por quintal','Valor vendido'],
 ventas.map(v=>[date(v.fecha),...(v.x?[link(v.x)]:[]),fmt(v.quintales),moneda(v.precio),'<b>'+moneda(v.importe)+'</b>']))
}
let escala='dia',referencia=''
function etiqueta(inicio){
 if(escala==='dia')return date(inicio)
 if(escala==='mes')return new Date(inicio+'T12:00:00').toLocaleDateString('es-EC',{month:'long',year:'numeric'})
 const fin=new Date(inicio+'T00:00:00Z')
 fin.setUTCDate(fin.getUTCDate()+6)
 return date(inicio)+' – '+date(fin.toISOString().slice(0,10))
}
function ventasPanel(ventas){
 if(!referencia)referencia=ventas[0].fecha
 const opciones=[...new Set(ventas.map(v=>periodo(v.fecha,escala)))]
 const inicio=periodo(referencia,escala)
 const seleccion=ventas.filter(v=>periodo(v.fecha,escala)===inicio)
 const total=totales(seleccion)
 const tipos={dia:'Día',semana:'Semana',mes:'Mes'}
 const porSocio=[...new Set(seleccion.map(v=>v.x))].map(s=>{
  const filas=seleccion.filter(v=>v.x===s)
  const t=totales(filas)
  return [link(s),filas.length,fmt(t.quintales),'<b>'+moneda(t.importe)+'</b>']
 })
 $('article').innerHTML=title('Ventas de cacao','Importes de ejemplo en dólares estadounidenses. Las semanas van de lunes a domingo.')+
 `<div class="periodBar"><div class="tabs" role="tablist" aria-label="Agrupar ventas">${Object.entries(tipos).map(([id,label])=>
 '<button role="tab" aria-controls="report" data-period="'+id+'" aria-selected="'+(id===escala)+'" tabindex="'+(id===escala?0:-1)+'">'+label+'</button>').join('')}</div>
 <select aria-label="Período con ventas" id="period">${opciones.map(o=>'<option value="'+o+'" '+(inicio===o?'selected':'')+'>'+etiqueta(o)+'</option>').join('')}</select></div>
 <div id="report" role="tabpanel" aria-label="${tipos[escala]}">
 <div class="stats salesStats" aria-live="polite"><div class="stat">Total vendido · ${tipos[escala]}<b>${moneda(total.importe)}</b></div>
 <div class="stat">Quintales vendidos<b>${fmt(total.quintales)}</b></div><div class="stat">Ventas registradas<b>${seleccion.length}</b></div></div>
 <section><h2>Ventas por socio</h2><p>${etiqueta(inicio)}</p>${table(['Socio','Ventas','Quintales','Valor vendido'],porSocio)}</section>
 <section><h2>Detalle de ventas</h2>${detalle(seleccion)}</section></div>`
 $('#period').onchange=e=>{
  referencia=ventas.find(v=>periodo(v.fecha,escala)===e.target.value).fecha
  ventasPanel(ventas)
  $('#period').focus()
 }
 const tabs=[...document.querySelectorAll('[role=tab]')]
 tabs.forEach((tab,i)=>{
  tab.onclick=()=>{escala=tab.dataset.period;ventasPanel(ventas);$('[aria-selected=true]').focus()}
  tab.onkeydown=e=>{
   const next={ArrowRight:(i+1)%3,ArrowLeft:(i+2)%3,Home:0,End:2}[e.key]
   if(next!==undefined){e.preventDefault();tabs[next].click()}
  }
 })
}

function profile(s){
 $('article').innerHTML='<a href="#socios">‹ Volver al directorio</a><br><br><div class="line"><div class="person">'+avatar(s)+'<div>'+title(s.nombre,'Socio N.º '+s.numero+' · C.I. '+s.id)+'</div></div><div class="buttons"><button id="editName">Editar nombre</button><button class="green" id="share">Compartir</button></div></div>'+
 stats([['Quintales disponibles',disponible(s)],['Quintales asignados',s.cupo],['Quintales vendidos',s.vendido]])+
 '<div class="split profile"><section><h2>Cupo de venta</h2><progress aria-label="Cupo vendido" max="'+s.cupo+'" value="'+s.vendido+'"></progress><p>'+fmt(100*s.vendido/s.cupo)+' % vendido</p><form id="edit"><label>Cupo asignado en quintales<input required type="number" step=".01" min="'+s.vendido+'" max="999999" value="'+s.cupo+'"></label><p id="preview" aria-live="polite"></p><button class="green">Guardar cambios</button></form></section>'+
 terreno(s)+'</div><section><h2>Historial de ventas</h2>'+detalle(s.ventas)+'</section>'
 $('#editName').onclick=()=>editar(s,true)
 $('#editLand').onclick=()=>editar(s,false)
 $('#share').onclick=()=>share(s)
 const input=$('#edit input')
 input.oninput=()=>$('#preview').textContent=valido(s,input.valueAsNumber)?'Disponible al guardar: '+fmt(disponible({...s,cupo:input.valueAsNumber}))+' quintales':'Ingresa al menos '+fmt(s.vendido)+' quintales, con hasta dos decimales.'
 input.oninput()
 $('#edit').onsubmit=async e=>{
  e.preventDefault()
  const nuevo=input.valueAsNumber
  if(!valido(s,nuevo)||nuevo===s.cupo)return notify('Revisa el cupo. No se hicieron cambios.')
  $('#edit button').disabled=true
  try{
   if(remoto){
    const r=await fetch('gestion',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:s.id,cupo:nuevo,anterior:s.cupo})})
    if(!r.ok)throw Error()
    state=await r.json()
   }else{
    const actual=local()
    if(actual.lista.find(x=>x.id===s.id).cupo!==s.cupo)throw Error()
    localStorage.setItem('cacao.cambios',JSON.stringify([{id:s.id,anterior:s.cupo,nuevo,fecha:new Date().toISOString()},...actual.cambios]))
    state=local()
   }
   render();notify('Cupo guardado para '+s.nombre)
  }catch{notify('No se pudo guardar. Recarga la ficha y verifica el cupo.');if($('#edit button'))$('#edit button').disabled=false}
 }
}
function render(){
 const [page,id]=(location.hash.slice(1)||'socios').split('/')
 $('nav').innerHTML=menu.map(([key,label,path])=>'<a href="#'+key+'" '+(key===page?'aria-current="page"':'')+'><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>'+label+'</a>').join('')
 const full=state.lista.filter(s=>s.finca),s=full.find(x=>x.id===id),sum=f=>full.reduce((a,x)=>a+f(x),0)
 const sales=full.flatMap(x=>x.ventas.map(v=>({...v,x}))).sort((a,b)=>b.fecha.localeCompare(a.fecha))
 const salesTable=detalle
 const a=$('article')
 if(page==='inicio')a.innerHTML=title('Resumen de la asociación',state.lista.length+' socios registrados · Totales de las '+full.length+' fichas completas')+stats([['Quintales disponibles',sum(disponible)],['Quintales asignados',sum(x=>x.cupo)],['Quintales vendidos',sum(x=>x.vendido)]])+'<div class="split"><section><h2>Cupo disponible por socio</h2>'+full.map(x=>row(link(x),fmt(disponible(x))+' quintales')).join('')+'</section><section><h2>Digitalización de fichas</h2><progress aria-label="Fichas completas" max="'+state.lista.length+'" value="'+full.length+'"></progress><p>'+full.length+' completas · '+(state.lista.length-full.length)+' pendientes</p><a id="pending" href="#socios">Ver fichas pendientes →</a></section></div><section><h2>Últimas ventas</h2>'+salesTable(sales.slice(0,5))+'</section>'
 else if(page==='ventas')ventasPanel(sales)
 else if(page==='fincas')a.innerHTML=title('Fincas',sum(x=>x.ha)+' hectáreas registradas · Las rutas usan coordenadas ficticias.')+'<section>'+table(['Finca','Socio','Cantón','Superficie','Ruta'],full.map(x=>[x.finca,link(x),x.zona,fmt(x.ha)+' hectáreas',route(x)]))+'</section>'
 else if(page==='cambios')a.innerHTML=title('Cambios de cupo','Historial de ajustes en quintales. Hora de Ecuador.')+'<section>'+(state.cambios.length?table(['Fecha y hora','Socio','Anterior','Nuevo'],state.cambios.map(c=>[new Date(c.fecha).toLocaleString('es-EC',{timeZone:'America/Guayaquil'}),link(full.find(x=>x.id===c.id)),fmt(c.anterior),fmt(c.nuevo)])):'Todavía no hay ajustes de cupo.')+'</section>'
 else if(s)profile(s)
 else directory()
 if($('#pending'))$('#pending').onclick=()=>{estado='Pendiente';query=zona=''}
 window.scrollTo(0,0)
}
async function init(){
 $('#mode').textContent=remoto?'Secretaría · Demo conectada':'Secretaría · Demo local'
 try{
  state=remoto?await (await fetch('gestion')).json():local()
  render()
  window.onhashchange=render
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 }catch{$('article').textContent='No se pudieron cargar los socios. Recarga la página.'}
}
init()
