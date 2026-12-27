window.directory=(()=>{
// Shared rules, metric map coordinates relative to Poblacion.
const Battle=(()=>{
 const zone='14.819,120.962',x=640,z=20,radius=96
 const skillNames=['Snapback','Piercer','Moonbeam','Quickdraw','Carve','Briar','Wingcut','Railshot']
 const focusDelay=12000
 const reward=type=>type==='Human'?1:1.5
 function precision(p,targets,time,npc=false){
  if(!p.active||!p.hp||p.car>=0||p.partner!=null||!(p.shards>=30)||p.focusUntil>time||p.ready>time||p.guard>time)return null
  const field=onFloor(p)
  if(field===npc)return null
  let q=null,range=reach
  for(const o of targets){
   if(!o||o===p||o.hp===0||!Number.isFinite(o.x)||!Number.isFinite(o.z))continue
   if(field&&(!valid(o)||blocked(p,o)))continue
   const d=dist(p,o)
   if(d<=range){q=o;range=d}
  }
  if(!q)return null
  p.focusUntil=time+focusDelay;p.ready=time+650;p.safe=0
  p.focusX=q.x;p.focusZ=q.z;p.rot=Math.atan2(p.x-q.x,p.z-q.z)
  let amount=[3,2,2,3,2,2,2,3][p.hero]
  if(p.hero===3&&q.hp<=3)amount=4
  if(p.hero===7&&range>6)amount=4
  if(field&&p.hero===1&&q.guard<=time&&q.safe<=time)q.armor=0
  const damage=field?hurt(q,amount,time):amount
  if(damage){
   if(p.hero===2||p.hero===4)p.hp=Math.min(10,p.hp+1)
   if(p.hero===5)p.armor=Math.min(5,p.armor+1)
   if(p.hero===6)p.safe=time+1200
   if(field&&p.hero===0)q.ready=Math.max(q.ready,time+580)
  }
  if(field&&!q.hp)p.kills++
  return {hero:q.hero,damage}
 }

 const reach=10,cooldown=30000
 const species={Human:3,Alien:5,Hunter:6,Dinosaur:8}
 function nova(p,players,time){
  if(!p.active||!p.hp||p.car>=0||p.partner!=null||p.superUntil>time||p.guard>time||p.ready>time)return false
  p.superUntil=time+cooldown;p.ready=time+940;p.safe=0
  if(p.hero===2)p.hp=Math.min(10,p.hp+2)
  if(p.hero===4){p.hp=Math.min(10,p.hp+1);p.armor=Math.min(5,p.armor+1)}
  if(p.hero===5)p.armor=Math.min(5,p.armor+2)
  if(p.hero===6)p.safe=time+2300
  const hits=[]
  if(onFloor(p))for(const q of players){
   if(p===q||!valid(q)||dist(p,q)>reach||blocked(p,q))continue
   const damage=hurt(q,finisher(p.hero,q.hp,dist(p,q)),time)
   if(damage&&p.hero===0)q.ready=Math.max(q.ready,time+650)
   if(damage&&p.hero===1)q.armor=Math.max(0,q.armor-2)
   hits.push({hero:q.hero,damage})
   if(!q.hp)p.kills++
  }
  return hits
 }
 function finisher(hero,hp,d){
  if(hero===3&&hp<=5)return 5
  if(hero===7&&d<=4)return 5
  return 4
 }
 function damageNpc(previous,type,amount,time){
  if(!Object.hasOwn(species,type))return null
  const max=species[type],hp=previous&&previous.until>time?previous.hp:max
  if(!hp)return null
  const left=Math.max(0,hp-amount)
  return {hp:left,until:time+(left?15000:24000),hit:time}
 }

 const weapons=[
 ['Signature',reach,2,475,.58],['Pulse hammer',reach,3,1030,-1],['Prism disc',reach,2,760,.88],
 ['Plasma gun',reach,2,475,.987],['Magic wand',reach,3,1050,.935],['Power sword',reach,3,735,.25]]
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 const onFloor=p=>p.area===zone&&Math.hypot(p.x-x,p.z-z)<=radius
 const ring=(n,r,phase=0)=>Array.from({length:n},(_,i)=>({x:x+r*Math.sin(phase+i*2*Math.PI/n),z:z+r*Math.cos(phase+i*2*Math.PI/n)}))
 const cover=[...ring(6,24,.51),...ring(10,58,.31)]
 const drops=[...ring(8,42).map(p=>({...p,type:'armor'})),...ring(4,76,.76).map(p=>({...p,type:'heart'})),...[ [89,-54],[65,-67],[62,-25],[102,-45],[550,-320],[1100,-560],[2034,-795] ].map(([x,z])=>({x,z,type:'heart'}))]
 function initialize(p){Object.assign(p,{hp:10,armor:0,kills:0,life:0,ready:0,guard:0,safe:0,hit:0})}
 function valid(p){return p.active&&p.hp>0&&p.car<0&&onFloor(p)&&p.partner==null}
 function blocked(a,b){
 const dx=b.x-a.x,dz=b.z-a.z
 return cover.some(c=>{
 const k=Math.min(1,Math.max(0,((c.x-a.x)*dx+(c.z-a.z)*dz)/(dx*dx+dz*dz||1)))
 return Math.hypot(a.x+dx*k-c.x,a.z+dz*k-c.z)<2.2
 })
 }
 function hurt(q,amount,time){
 if(q.safe>time||q.hp<=0)return 0
 if(q.guard>time)amount=0
 if(q.armor&&amount){amount=Math.floor(amount/2);q.armor--}
 q.hp=Math.max(0,q.hp-amount)
 if(amount)q.hit++
 if(q.hp===0){q.life++;q.down=time+1800;q.armor=0}
 return amount
 }
 function attack(p,players,time){
 if(!valid(p)||p.ready>time||p.guard>time)return []
 const weapon=weapons[p.tool]||weapons[0],hits=[]
 p.ready=time+weapon[3];p.safe=0
 const targets=[...players].filter(q=>q!==p&&valid(q)).sort((a,b)=>dist(a,p)-dist(b,p))
 for(const q of targets){
 const d=dist(p,q),dot=(-(q.x-p.x)*Math.sin(p.rot)-(q.z-p.z)*Math.cos(p.rot))/(d||1)
 if(d>weapon[1]||d>.7&&dot<weapon[4]||blocked(p,q)||q.alt>1.05&&p.tool===1)continue
 const damage=hurt(q,weapon[2],time)
 if(!q.hp)p.kills++
 hits.push({hero:q.hero,damage})
 if(p.tool!==1&&p.tool!==5)break
 }
 return hits
 }
 function guard(p,time){
 if(!valid(p)||time<(p.blockReady||0)||p.ready>time)return false
 p.guard=time+850;p.blockReady=time+2600;return true
 }
 function grab(p,i,timers,time){
 const o=drops[i]
 if(!o||!p.active||p.car>=0||p.hp<=0||p.area!==zone||dist(p,o)>3.6||timers[i]>time)return false
 if(o.type==='heart'){if(p.hp>=10)return false;p.hp=Math.min(10,p.hp+2)}
 else{if(p.armor>=5)return false;p.armor=5}
 timers[i]=time+25000;return true
 }
 function respawn(p,time){
 if(p.hp||!p.down||p.down>time)return false
 Object.assign(p,{down:0,x:82.32,z:-57.06,rot:-1.6,hp:10,area:zone,car:-1,safe:time+4000})
 return true
 }
 return {precision,focusDelay,skillNames,reward,finisher,reach,cooldown,species,nova,damageNpc,x,z,zone,radius,ring,dist,cover,drops,weapons,onFloor,blocked,initialize,attack,hurt,guard,grab,respawn}
})()
if(typeof module!=='undefined')module.exports=Battle


function createWorld(){
const progress=new Map(),timers={},messages=[];let messageId=0
const seats=new Map(),vehicles=new Map(),crowd=new Map(),supers=new Map()
const now=()=>Date.now(),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function unlink(p){
 for(const q of seats.values()){
 if(q.partner===p.hero){q.partner=null;q.follow=false}
 if(q.ask===p.hero)q.ask=null
 }
 p.partner=null;p.follow=false;p.ask=null
}
// One invitation per player, with a shared server clock and authoritative results.
let roundId=0
function exitRound(p){
 const r=p.round
 if(!r)return
 if(r.phase==='running'){r.phase='ended';r.reason='Player left';r.until=now()+5500}
 if(r.phase==='waiting')r.phase='closed'
 delete p.round
}
function advanceRound(p,b,time){
 let r=p.round
 if(r&&(r.phase==='closed'||time>r.until)){exitRound(p);r=null}
 if(b.cmd==='quitRound'){exitRound(p);return ''}
 if(b.cmd==='inviteRound'){
  const q=seats.get(b.friend)
  if(![3,4,5].includes(b.game)||!q||q===p||q.inside!=null||!p.active||!q.active||!q.hp||!p.hp||q.partner!=null||p.partner!=null||r||q.round)return 'Player unavailable • try again'
  p.round=q.round={key:++roundId,game:b.game,players:[p.hero,q.hero],phase:'waiting',until:time+25000,score:[0,0]}
  return ''
 }
 if(!r)return ''
 const i=r.players.indexOf(p.hero)
 if(r.phase==='waiting'&&i===1&&b.cmd==='acceptRound'&&b.key===r.key){
  r.phase='running';r.start=time+3500;r.until=time+303500
  for(const h of r.players){const q=seats.get(h);q.lastShot=0;q.nextGate=0}
 }
 if(r.phase!=='running'||time<r.start||!p.active||!p.hp)return ''
 if(b.cmd==='shot'&&r.key===b.key&&r.game!==5&&time-p.lastShot>(r.game===3?1100:760)){
  p.lastShot=time
  const hoops=r.game===3
  if(Math.hypot(p.x-(hoops?424:457),p.z-(hoops?199:192))<10&&Number.isFinite(b.aim)&&Math.abs(b.aim)<=.28)
   r.score[i]=Math.min(21,r.score[i]+(hoops?2:1))
 }
 if(r.game===5&&b.cmd==='sync'){
  const a=(p.nextGate+1)*Math.PI/4
  if(Math.hypot(p.x-490-36*Math.cos(a),p.z-313+36*Math.sin(a))<8.5){
   p.nextGate++;r.score[i]=p.nextGate
  }
 }
 if(r.score[i]>=(r.game===5?24:21)){
  r.phase='ended';r.winner=p.hero;r.until=time+6000
 }
 return ''
}

const houses=new Map()
function abandon(p){
 houses.delete(p.hero)
 for(const q of seats.values()){
  if(q.inside===p.hero){delete q.inside;delete q.indoorPose}
  if(q.invitation?.host===p.hero)delete q.invitation
 }
 delete p.inside;delete p.indoorPose;delete p.invitation
}
function designOf(d){
 if(!d||!Array.isArray(d.items)||d.items.length>40||!Number.isInteger(d.lot)||d.lot<0||d.lot>5)return null
 const range=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
 if(!range(d.paint,4)||!range(d.floor,3)||!range(d.level,2))return null
 const items=[]
 for(const o of d.items){
  if(!o||!range(o.type,9)||!range(o.rot,3)||!Number.isFinite(o.x)||!Number.isFinite(o.z)||Math.max(Math.abs(o.x),Math.abs(o.z))>8)return null
  items.push({type:o.type,rot:o.rot,x:o.x,z:o.z,on:o.on===true})
 }
 return {lot:d.lot,paint:d.paint,floor:d.floor,level:d.level,items}
}
function visitCommand(p,b){
 if(p.invitation?.expires<now())delete p.invitation
 if(!p.active||!p.hp||b.cmd==='leaveHome'){abandon(p);return ''}
 const free=q=>q?.active&&q.hp&&q.partner==null&&q.car<0&&!q.round&&!Battle.onFloor(q)
 if(b.cmd==='openHome'){
  const house=designOf(b.design)
  if(!house||!free(p)||p.inside!=null&&p.inside!==p.hero)return 'Cannot open this house now'
  houses.set(p.hero,house);p.inside=p.hero
 }
 if(b.cmd==='inviteHome'){
  const q=seats.get(b.friend)
  if(p.inside!==p.hero||!free(q)||q.inside!=null||q.invitation)return 'Friend unavailable'
  q.invitation={host:p.hero,expires:now()+30000}
 }
 if(b.cmd==='declineHome')delete p.invitation
 if(b.cmd==='acceptHome'){
  if(!p.invitation||p.invitation.host!==b.host||!houses.has(b.host)||!free(p)||p.inside!=null)return 'Invitation expired'
  p.inside=b.host;delete p.invitation
 }
 if(b.cmd==='switchTV'){
  const tv=houses.get(p.inside)?.items[b.index]
  if(tv?.type===9)tv.on=!tv.on
 }
 if(p.inside!=null&&b.cmd==='sync'&&b.pose){
  const {x,z,r,state}=b.pose
  p.indoorPose={x:num(x,9),z:num(z,8),r:num(r,10),state:['sit','sleep'].includes(state)?state:''}
 }
 return ''
}

function drop(p){abandon(p);exitRound(p);unlink(p);seats.delete(p.hero)}
function clean(){
 for(const [k,v] of crowd)if(v.until<=now())crowd.delete(k)
 for(const [k,v] of supers)if(v<=now())supers.delete(k)
 for(const p of seats.values()){
 if(now()-p.last>18000)drop(p)
 else if(p.ask!=null&&now()>p.until)p.ask=null
 }
}
const num=(v,n)=>Number.isFinite(v)&&Math.abs(v)<n?v:0
function update(b){
 clean()
 const {id,cmd,hero}=b
 if(typeof id!=='string'||!/^\w{32}$/.test(id))return {error:'Invalid session'}
 let p=[...seats.values()].find(q=>q.id===id)
 let error=''
 if(cmd==='claim'){
 if(!Number.isInteger(hero)||hero<0||hero>7)return {error:'Invalid player'}
 if(seats.has(hero)&&seats.get(hero)!==p)error='Already Alive • choose another character'
 else if(p?.hero!==hero){
 if(p)drop(p)
 p={hero,id,partner:null,ask:null,follow:false,area:'',car:-1,event:0,active:false}
 Battle.initialize(p)
 const saved=progress.get(id+'|'+hero)
 p.shards=saved?.shards??(Number.isInteger(b.half)&&b.half>=0&&b.half<=99999998?b.half/2:0)
 p.focusUntil=saved?.focusUntil||0
 p.superUntil=supers.get(id)||0;seats.set(hero,p)
 }
 }
 if(p&&cmd==='leave'){drop(p);p=null}
 if(p){
 p.last=now()
 const time=p.last
 if(Battle.respawn(p,time))p.warp=true
 if(p.warp&&b.life===p.life&&b.hp>0&&Math.hypot(b.x-82,b.z+57)<12)p.warp=false
 if(cmd==='loot'&&!Battle.grab(p,b.index,timers,time))error='Move closer or check your health and armor'
 if(cmd==='chat'&&p.active&&typeof b.text==='string'){
 const text=b.text.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,160)
 if(time-(p.lastChat||0)<1000)error='Wait a second before sending again'
 else if(text){messages.push({n:++messageId,hero:p.hero,text});p.lastChat=time;if(messages.length>40)messages.shift()}
 }
 if(cmd==='focus'){
  const field=Battle.onFloor(p),target=b.targets?.[0]
  const previous=crowd.get(p.area+'|'+target?.index)
  const valid=target&&Number.isInteger(target.index)&&target.index>=0&&target.index<500&&Object.hasOwn(Battle.species,target.type)&&previous?.hp!==0
  const hit=Battle.precision(p,field?seats.values():valid?[{...target,hp:previous?.hp??Battle.species[target.type]}]:[],time,!field)
  if(!hit)error='Skill locked, cooling down or no target within 10 m'
  else if(field){p.results=[hit];p.resultEvent='focus'+time}
  else{
   const rec=Battle.damageNpc(previous,target.type,hit.damage,time)
   if(rec){
    crowd.set(p.area+'|'+target.index,{...rec,index:target.index,area:p.area,source:p.hero,type:target.type})
    if(!rec.hp)p.shards+=Battle.reward(target.type)
   }
  }
 }
 if(cmd==='super'||cmd==='npcHit'){
  const isSuper=cmd==='super'
  const ok=isSuper?Battle.nova(p,seats.values(),time):
   p.active&&p.hp&&p.car<0&&p.partner==null&&!Battle.onFloor(p)&&time>=(p.nextNpc||0)&&time>=p.ready
  if(!ok)error='Move unavailable'
  else{
   if(isSuper){supers.set(id,p.superUntil);p.results=ok;p.resultEvent='nova'+time}
   p.nextNpc=time+(isSuper?940:320)
   if(!Battle.onFloor(p)&&Array.isArray(b.targets)){
    const seen=new Set()
    for(const target of b.targets.slice(0,isSuper?32:1)){
     if(!target||!Number.isInteger(target.index)||target.index<0||target.index>499||seen.has(target.index))continue
     if(!Number.isFinite(target.x)||!Number.isFinite(target.z)||dist(p,target)>Battle.reach+.1)continue
     seen.add(target.index)
     const key=p.area+'|'+target.index
     const old=crowd.get(key)
     const damage=isSuper?Battle.finisher(p.hero,old?.hp??Battle.species[target.type],dist(p,target)):1
     const record=Battle.damageNpc(old,target.type,damage,time)
     if(record){
      crowd.set(key,{...record,index:target.index,area:p.area,source:p.hero,type:target.type})
      if(!record.hp)p.shards+=Battle.reward(target.type)
     }
    }
   }
  }
 }

 if(cmd==='retaliate'&&p.active&&p.car<0&&p.hp>1&&time-(p.lastCounter||0)>4000&&!Battle.onFloor(p)){
 p.hp--;p.lastCounter=time
 }
 if(cmd==='block')Battle.guard(p,time)
 if(cmd==='parcel'&&p.area===Battle.zone&&p.x<600&&p.hp)p.parcel=true
 if(cmd==='reward'&&p.parcel&&p.area===Battle.zone&&Math.hypot(p.x-2037.53,p.z+796.03)<6){p.hp=Math.min(10,p.hp+3);p.parcel=false}
 const previous=p.event
 if(cmd==='sync'&&b.hero===p.hero&&!p.warp&&p.hp&&(b.life??0)===p.life){
 p.ball19=p.round?.phase==='running'&&Array.isArray(b.ball19)&&b.ball19.length===3?b.ball19.map(v=>num(v,50)):null
 p.active=!!b.active;p.area=String(b.area||'').slice(0,50)
 for(let k of ['x','z','rot','alt','stride','strike','event','tool','wave'])p[k]=num(b[k],k==='event'?1e12:10000)
 p.tool=0
 p.pet=Number.isInteger(b.pet)&&b.pet>=0&&b.pet<=40?b.pet:null
 const car=Number.isInteger(b.car)&&b.car>=0&&b.car<40?b.car:-1
 if(car>=0&&[...seats.values()].some(q=>q!==p&&q.area===p.area&&q.car===car)){p.car=-1;error='That car has a driver'}
 else p.car=car
 if(p.car>=0&&['14.819,120.962','14.573,120.988'].includes(p.area))vehicles.set(p.area+'|'+p.car,{area:p.area,index:p.car,x:p.x,z:p.z,rot:p.rot})
 }
 if(p.event>previous&&p.active){
 p.results=Battle.attack(p,seats.values(),time)
 p.resultEvent=p.event
 }
 const other=seats.get(b.target)
 if(cmd==='hands'&&p.hp){
 if(p.partner!=null)unlink(p)
 else if(!other||!other.hp||other===p||other.area!==p.area||!other.active||!p.active||other.car>=0||p.car>=0||other.partner!=null||dist(p,other)>3.5)error='Move closer to another player on foot'
 else if(p.ask===other.hero){
 unlink(p);unlink(other);p.partner=other.hero;other.partner=p.hero;p.follow=true
 }else{other.ask=p.hero;other.until=now()+12000}
 }
 if(p.round&&(!p.active||!p.hp))exitRound(p)
 error=visitCommand(p,b)||error
 if(p.inside==null)error=advanceRound(p,b,time)||error
 if(cmd==='focus'||cmd==='super'||cmd==='npcHit'||cmd==='claim')progress.set(id+'|'+p.hero,{shards:p.shards,focusUntil:p.focusUntil})
 const q=seats.get(p.partner)
 if(q&&(!p.active||!q.active||p.area!==q.area||p.car>=0||q.car>=0||dist(p,q)>7))unlink(p)
 }
 return {house:houses.get(p?.inside),crowd:p?.active?[...crowd.values()].filter(o=>o.area===p.area):[],messages:p?.active?messages.filter(m=>m.n>(Number(b.after)||0)):[],mine:p?.hero??null,error,serverTime:now(),timers,players:[...seats.values()].map(({id,last,until,...v})=>v),vehicles:[...vehicles.values()]}
}
return {update,seats,clean}
}
const {update,seats}=createWorld()
const hosts=new Map()
function directory(b){
 const time=Date.now()
 for(const [code,h] of hosts){
  h.clean()
  for(const [id,t] of h.members)if(time-t>18000)h.members.delete(id)
  if(!h.members.size&&time-h.seen>600000)hosts.delete(code)
 }
 if(b.cmd==='hosts')return {hosts:[...hosts.values()].map(h=>({rid:h.rid,count:h.members.size}))}
 const session=typeof b.id==='string'&&/^\w{32}$/.test(b.id)
 if(b.cmd==='host'){
  if(hosts.size>=20)return {error:'Too many rooms. Join an existing host.'}
  let code,rid
  do{code=Array.from(crypto.getRandomValues(new Uint8Array(4)),v=>String.fromCharCode(65+v%26)).join('')}while(hosts.has(code))
  do{rid=String(10000+new DataView(Uint8Array.from(crypto.getRandomValues(new Uint8Array(4))).buffer).getUint32(0)%90000)}while([...hosts.values()].some(h=>h.rid===rid))
  const members=new Map()
  if(session)members.set(b.id,time)
  hosts.set(code,{...createWorld(),rid,members,seen:time})
  return {code,rid}
 }
 const code=String(b.code||'').toUpperCase(),h=hosts.get(code)
 if(b.cmd==='enter'&&(!h||b.rid&&b.rid!==h.rid))return {error:'That code does not match this room.'}
 if(!h)return {error:'Host ended. Choose another room.',ended:true}
 if(!session)return {error:'Invalid session'}
 if(b.cmd==='leave')h.members.delete(b.id)
 else{
  if(!h.members.has(b.id)&&h.members.size>=8)return {error:'Room full • 8 of 8 players',full:true}
  h.members.set(b.id,time)
 }
 h.seen=time
 if(b.cmd==='enter')return {code,rid:h.rid,count:h.members.size}
 return {...h.update(b),count:h.members.size,rid:h.rid}
}


return directory;
})();