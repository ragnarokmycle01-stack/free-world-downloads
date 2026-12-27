// A browser host runs the same room engine as the Wi-Fi host.
const webLobby=(()=>{
 let peer,channel,owned='',sequence=0
 const waiting=new Map(),prefix='freeworld-sm-19-'
 function connect(code,hosting){
  return new Promise((resolve,reject)=>{
   peer?.destroy()
   const next=peer=new Peer(hosting?prefix+code:undefined)
   const timer=setTimeout(()=>fail('Room timed out. Check the code or try another network.'),14000)
   function fail(msg){clearTimeout(timer);next.destroy();reject(Error(msg))}
   next.on('error',e=>fail(e.type==='peer-unavailable'?'Room offline. Check your code.':'Room connection failed. Try again.'))
   next.on('connection',c=>{
    if(!hosting){c.close();return}
    const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
    c.on('data',msg=>{
     if(!msg||msg.b?.code!==code||!Number.isSafeInteger(msg.n)||['host','hosts'].includes(msg.b.cmd))return
     try{c.send({n:msg.n,result:directory({...msg.b,id})})}catch{c.close()}
    })
    c.on('close',()=>directory({cmd:'leave',code,id}))
   })
   next.on('open',()=>{
    if(hosting){clearTimeout(timer);owned=code;resolve();return}
    channel=next.connect(prefix+code,{reliable:true})
    channel.on('open',()=>{clearTimeout(timer);resolve()})
    channel.on('data',m=>waiting.get(m.n)?.(m.result))
    channel.on('close',()=>{if(connected){$('room').textContent='Host disconnected • reload to rejoin';if(!choosing)showRoster()}})
   })
  })
 }
 return async b=>{
  if(b.cmd==='host'){
   const room=directory(b);await connect(room.code,true);return room
  }
  if(b.cmd==='enter')await connect(b.code,false)
  if(owned)return directory(b)
  return new Promise((resolve,reject)=>{
   const n=++sequence
   const timeout=setTimeout(()=>{waiting.delete(n);reject(Error('Host did not reply'))},6000)
   waiting.set(n,res=>{clearTimeout(timeout);waiting.delete(n);resolve(res)})
   channel.send({n,b:{...b,id:undefined}})
  })
 }
})()

window.webTransport=webLobby
