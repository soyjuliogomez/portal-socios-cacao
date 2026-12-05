const $=q=>document.querySelector(q)
const [key,params]=location.hash.slice(1).split('?')
const target=socios.find(s=>s.finca&&key.endsWith('-'+s.id))
const snapshot=new URLSearchParams(params)
const id=$('#cedula'),error=$('#error')
if(key){
 $('#admin').hidden=true
 $('.demo').textContent='PIN de prueba · 1234'
 if(!target){error.hidden=false;error.textContent='Enlace inválido. Solicita uno nuevo.'}
}
window.onhashchange=()=>location.reload()
function display(s,note){
 document.querySelectorAll('.avatar').forEach(el=>el.textContent=s.nombre.split(' ').slice(0,2).map(x=>x[0]).join(''))
 $('#welcome-title').textContent='Hola, '+s.nombre
 $('#dashboard-title').textContent=s.nombre
 $('.topline small').textContent='Socio N.º '+s.numero+' · '+s.zona
 $('.amount').innerHTML=fmt(disponible(s))+' <span>quintales</span>'
 const pct=Math.round(s.vendido*100/s.cupo)
 $('.progress').setAttribute('aria-valuenow',pct)
 $('.progress div').style.width=pct+'%'
 $('.balance small').textContent=pct+' % de tu cupo utilizado'+note
 document.querySelectorAll('.metric strong').forEach((el,i)=>el.innerHTML=fmt(i?s.vendido:s.cupo)+' <span>quintales</span>')
 $('.land b').textContent=fmt(s.ha)+' hectáreas'
 $('.history').innerHTML='<h3 id="sales-title">Últimas ventas</h3>'+s.ventas.map(v=>'<div class="sale"><time datetime="'+v.fecha+'">'+new Date(v.fecha+'T12:00:00').toLocaleDateString('es-EC',{dateStyle:'medium'})+'</time><b>'+fmt(v.quintales)+' quintales<br>'+moneda(v.importe)+'</b></div>').join('')
 $('#form').reset()
 error.hidden=true
 $('#login').hidden=true
 $('#welcome').hidden=false
 $('#welcome-title').focus()
 window.scrollTo(0,0)
 setTimeout(()=>{$('#welcome').hidden=true;$('#dashboard').hidden=false;$('#dashboard-title').focus()},1400)
}
$('#form').oninput=()=>error.hidden=true
$('#form').onsubmit=async e=>{
 e.preventDefault()
 const pin=$('#pin').value,number=id.value.trim()
 function fail(msg='La cédula o el PIN son incorrectos para esta consulta.'){error.textContent=msg;error.hidden=false}
 if(key&&target?.id!==number)return fail()
 $('.primary').disabled=true
 try{
  let s,note=''
  if(remoto){
   const r=await fetch('consulta',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:number,pin})})
   if(r.status===403)return fail()
   if(!r.ok)throw Error()
   s=await r.json()
  }else{
   const data=local()
   s=data.lista.find(x=>x.id===number&&x.finca)
   if(!s||pin!=='1234')return fail()
   if(target&&snapshot.has('nombre')&&Number(snapshot.get('revision'))>s.revision){
    const ficha=validarFicha({...s,nombre:snapshot.get('nombre'),ha:snapshot.get('ha'),zona:snapshot.get('zona')})
    if(ficha)s={...s,...ficha}
   }
   const last=data.cambios.find(x=>x.id===number)
   const n=Number(snapshot.get('cupo')),when=Number(snapshot.get('fecha'))
   if(target&&valido(s,n)&&when>(last?Date.parse(last.fecha):0)){
    s={...s,cupo:n}
    note=' · Copia de demostración del '+new Date(when).toLocaleString('es-EC')
   }
  }
  display(s,note)
 }catch{fail('No se pudo consultar el cupo. Intenta nuevamente.')}
 finally{$('.primary').disabled=false}
}
$('#logout').onclick=()=>{
 $('#dashboard').hidden=true
 $('#login').hidden=false
 id.focus()
 window.scrollTo(0,0)
}
