const byId=id=>document.getElementById(id);
const canvas=byId('world');
const music=createMusic(()=>audioContext??=newAudioContext());
// 用 playback 档的大缓冲：手机上边跑 3D 边合成音乐，小缓冲容易断流噼啪响；音效晚几十毫秒听不出来
function newAudioContext(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return null;
  try{return new Audio({latencyHint:'playback'})}catch{return new Audio()}
}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const DISMISSAL_SECONDS=1.8;
const RUN_SPEED=8.75;
const MIN_SPEED=3.15;
const MAX_SPEED=13.4;
const ROAD_LIMIT=3.18;
const MAX_STOCK=15;
const MISS_LIMIT=3;
const RIDE_NOTES={
  slow:{after:7,label:'slowNote'},
  fast:{after:8,label:'fastNote'}
};
const RIDE_NOTE_DURATION=3;
const THROW_HEIGHT=1.38;
const THROW_UP=3.05;
const THROW_ACROSS=11.75;
const THROW_GRAVITY=11.8;
const CATCH_X=4.72;
const CATCH_HALF_LENGTH=1.72;
const DIRECT_HALF_LENGTH=.68;
const MISS_GRACE=2.3;
const SIDEWALK_Y=.214;
const FALL_TIME=(THROW_UP+Math.sqrt(THROW_UP**2+2*THROW_GRAVITY*(THROW_HEIGHT-SIDEWALK_Y)))/THROW_GRAVITY;
const CATCH_TIME=.82;
const SUPPLY_FISH=5;
const coarsePointer=matchMedia('(pointer: coarse)');
const mobileRendering=coarsePointer.matches;
const MOBILE_PIXEL_RATIOS=[1.5,1.30,1.13,.86];
const DESKTOP_RENDER_SCALES=[1,.90,.78,.66];
const DELIVERY_ROUTE=[
  [16,'cat'],[28,'penguin'],[49,'otter'],[68,'seal'],[91,'fox'],[111,'raccoon'],
  [134,'cat'],[155,'penguin'],[176,'otter'],[197,'fox'],[218,'seal']
];
const SUPPLIES=[9,99,181];
const SUPPLY_X=HAZARD_LANES[2];

function getSetting(name,fallback){try{return localStorage.getItem(`fish-round-${name}`)??fallback}catch{return fallback}}
function setSetting(name,value){try{localStorage.setItem(`fish-round-${name}`,String(value))}catch{}}

let language=getSetting('language','zh-CN')==='en'?'en':'zh-CN';
function t(key,...args){
  const message=DELIVERY_COPY[key][language==='en'?1:0];
  return typeof message==='function'?message(...args):message;
}

const game={
  mode:'menu', time:0, distance:0, x:0, targetX:0, speed:RUN_SPEED, throttle:RUN_SPEED, steer:0, brake:0, phase:0,
  stage:0, courseOffset:0, nextStage:null, missedOrders:[], rideBand:'', rideBandTime:0, dismissal:null,
  fish:8, delivered:0, score:0, health:3, best:Math.max(0,Number(getSetting('arcade-best','0'))||0),
  cooldown:0, hurt:0, supplyPose:0, throwPose:0, shots:[], sparks:[]
};
let renderer,scene,camera,rider,street,sun,fishPrototype,badges,supplyGain;
let recipients=[],obstacles=[],detours=[],supplies=[];
const heldKeys=new Set();
const heldDrive=new Map();
const driveButtons=[...document.querySelectorAll('[data-drive]')];
let supplyGainMaterials;
let throwMarks;
let previousFrame=0,ready=false,sound=getSetting('sound','on')==='on',audioContext=null,swipe=null,lastHud='';
let renderTier=mobileRendering?1:0,renderSamples=0,renderElapsed=0,fastWindows=0,upgradeWindows=3,sinceUpgrade=Infinity,riderShadow;
let resultTitle='repairs',lastAnnouncement=null;
// 新手引导：先教换道、刹车、加速（这段路边不来客人），再在第一位客人面前定格教投鱼
// 学会一课就记在本地不再出现。手机教滑动，电脑教按键
const COACH_KEYS={throw:'coach2-throw',steer:'coach2-steer',up:'coach2-up',down:'coach2-down'};
const COACH_COPY={throw:['coachTap','coachWhy'],steer:['coachSteer','coachSteerWhy'],up:['coachUp','coachUpWhy'],down:['coachDown','coachDownWhy']};
const COACH_BUTTONS={throw:['throw-fish'],steer:['left','right'],up:['accelerate'],down:['brake']};
const learned=Object.fromEntries(Object.entries(COACH_KEYS).map(([kind,key])=>[kind,getSetting(key,'0')==='1']));
let coach=null,coachGap=0;
const CUSTOMER_SIGHT=mobileRendering?69:102;
const coachPoint=V();

function resize(){
  const width=canvas.clientWidth,height=canvas.clientHeight;
  const pixelRatio=devicePixelRatio||1;
  const budget=Math.max(1,Math.sqrt(735000/(Math.max(1,width)*Math.max(1,height))));
  const ratio=mobileRendering
    ?Math.min(pixelRatio,MOBILE_PIXEL_RATIOS[renderTier],budget)
    :Math.min(pixelRatio,1.5)*DESKTOP_RENDER_SCALES[renderTier];
  renderer.setDrawingBufferSize(width,height,ratio);
  const mappedShadows=!mobileRendering&&renderTier<3;
  renderer.shadowMap.enabled=mappedShadows;
  sun.castShadow=mappedShadows;
  camera.aspect=width/height;
  camera.updateProjectionMatrix();
}

function sampleRenderInterval(elapsed){
  if(!Number.isFinite(elapsed)||elapsed<=0)return;
  renderSamples++;
  // Clamp one-off stalls (round start, tab switch) so a single hitch can't drop a tier.
  renderElapsed+=Math.min(elapsed,.05);
  if(renderSamples<55&&(renderSamples<6||renderElapsed<.75))return;
  const average=renderElapsed/renderSamples;
  renderSamples=0;renderElapsed=0;
  const previous=renderTier;
  // Aim for 60 fps: drop a tier below ~54 fps. A tier that fails right after an
  // upgrade doubles the wait before the next try, so it settles instead of flickering.
  sinceUpgrade++;
  fastWindows=average<.0175?fastWindows+1:0;
  if(average>.0185){
    if(sinceUpgrade<=3)upgradeWindows=Math.min(upgradeWindows*2,64);
    renderTier=Math.min(renderTier+(average>.04?2:1),MOBILE_PIXEL_RATIOS.length-1);
    fastWindows=0;
  }else if(fastWindows>=upgradeWindows&&renderTier>0){renderTier--;fastWindows=0;sinceUpgrade=0}
  if(renderTier!==previous)resize();
}

function contactShadowMaterial(){
  const textureCanvas=document.createElement('canvas');
  textureCanvas.width=textureCanvas.height=64;
  const ctx=textureCanvas.getContext('2d');
  const gradient=ctx.createRadialGradient(32,32,4,32,32,31);
  gradient.addColorStop(0,'rgba(27,53,54,.36)');
  gradient.addColorStop(.56,'rgba(27,53,54,.23)');
  gradient.addColorStop(1,'rgba(27,53,54,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
  const texture=new T.CanvasTexture(textureCanvas);texture.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
}

function contactShadow(material,width,length){
  const shadow=new T.Mesh(G('contact shadow',()=>new T.PlaneGeometry(1,1)),material);
  shadow.rotation.x=-PI/2;
  shadow.scale.set(width,length,1);
  scene.add(shadow);
  return shadow;
}

function sidewalkMark(geometry,material,width,length){
  const mark=new T.Mesh(geometry,material);
  mark.rotation.x=-PI/2;
  mark.scale.set(width,length,1);
  mark.visible=false;
  scene.add(mark);
  return mark;
}

function boot(){
  renderer=new T.WebGLRenderer({canvas,antialias:!mobileRendering,powerPreference:'high-performance'});
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.outputColorSpace=T.SRGBColorSpace;
  scene=new T.Scene();scene.fog=new T.Fog(0xf1d4ac,42,mobileRendering?111:132);
  camera=new T.PerspectiveCamera(55,1,.08,165);
  scene.add(new T.HemisphereLight(0xdaf2ea,0xcba589,2.04));
  sun=new T.DirectionalLight(0xffe5bd,2.02);
  sun.position.set(-12,17,16);
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-14,right:14,top:18,bottom:-18,near:.2,far:58});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0006;sun.shadow.normalBias=.037;
  scene.add(sun,sun.target);
  street=buildStreet(scene,mobileRendering);
  resetStreetLooks(street,scene);
  rider=makeRider();scene.add(rider.root);
  const contact=contactShadowMaterial();
  riderShadow=contactShadow(contact,1.35,2.75);
  fishPrototype=fishModel();
  const ring=G('fish catch ring',()=>new T.RingGeometry(.82,1,26));
  const dimRing=new T.MeshBasicMaterial({color:0x457776,transparent:true,opacity:.64,depthWrite:false});
  const litRing=new T.MeshBasicMaterial({color:0xa6f0b2,depthWrite:false});
  const dot=G('fish projection dot',()=>new T.CircleGeometry(1,18));
  const dotTint=new T.MeshBasicMaterial({color:0xffcb62,depthWrite:false});
  const goldRing=new T.MeshBasicMaterial({color:0xffcf75,depthWrite:false});
  const directRing=new T.MeshBasicMaterial({color:0xd29d60,transparent:true,opacity:.76,depthWrite:false});
  throwMarks={
    dimRing,litRing,goldRing,directRing,
    landing:sidewalkMark(dot,dotTint,.18,.24)
  };
  badges={waiting:badgeMaterial('waiting'),ready:badgeMaterial('ready'),fed:badgeMaterial('fed')};
  supplyGainMaterials=Array.from({length:SUPPLY_FISH},(_,index)=>supplyGainMaterial(index+1));
  supplyGain=new T.Sprite(supplyGainMaterials[SUPPLY_FISH-1]);
  supplyGain.visible=false;scene.add(supplyGain);
  recipients=DELIVERY_ROUTE.map(([at,species])=>{
    const animal=customerModel(scene,species,1,at);
    const icon=new T.Sprite(badges.waiting);
    icon.position.set(5.33,animal.badgeHeight,-at);scene.add(icon);
    const shadow=contactShadow(contact,1.95,1.55);
    shadow.position.set(5.33,.211,-at);
    const catchZ=-at+.17;
    const mark=sidewalkMark(ring,dimRing,.52,CATCH_HALF_LENGTH);
    mark.position.set(CATCH_X,SIDEWALK_Y+.012,catchZ);
    const center=sidewalkMark(ring,directRing,.42,DIRECT_HALF_LENGTH);
    center.position.set(CATCH_X,SIDEWALK_Y+.017,catchZ);
    return {at,species,animal,icon,shadow,mark,center,catchZ,catchHeight:animal.catchHeight,catchOffset:0,
      result:'waiting',reaction:0,restingFish:null,quality:null};
  });
  supplies=SUPPLIES.map(at=>({at,model:supplyModel(scene,at),used:false}));
  resetTraffic();
  resize();window.addEventListener('resize',resize);
  // Creating an AudioContext blocks for ~90 ms; do it while loading (it starts suspended
  // and chime() resumes it on Start) so the first tap doesn't stall a frame.
  try{audioContext=newAudioContext()}catch{}
  ready=true;byId('start').disabled=false;byId('start').textContent=t('start');
  requestAnimationFrame(frame);
}

function updateSound(){
  byId('sound').setAttribute('aria-pressed',String(sound));
}
function toggleSound(){
  sound=!sound;
  setSetting('sound',sound?'on':'off');
  updateSound();syncMusic();chime([502,720]);
}

function updateLanguage(){
  document.documentElement.lang=language;
  document.title=t('pageTitle');
  document.querySelector('meta[name="description"]').content=t('pageDescription');
  for(const node of document.querySelectorAll('[data-i18n]'))node.textContent=t(node.dataset.i18n);
  for(const node of document.querySelectorAll('[data-i18n-label]'))node.setAttribute('aria-label',t(node.dataset.i18nLabel));
  for(const node of document.querySelectorAll('[data-i18n-title]'))node.title=t(node.dataset.i18nTitle);
  byId('language').lang=language==='en'?'zh-CN':'en';
  byId('start').textContent=t(ready?'start':'loading');
  updateBestScore();
  if(!ready)return;
  lastHud='';updateHud();
  if(game.mode==='pause'||game.mode==='over')renderResult(game.mode);
  if(lastAnnouncement)byId('status').textContent=t(...lastAnnouncement);
  setRideNote(byId('ride-note').dataset.kind||'',true);
  syncCoachUI();
}
function syncMusic(){
  if(sound&&game.mode==='play'&&!document.hidden)music.play().catch(()=>{});
  else music.pause();
}
function chime(notes){
  if(!sound)return;
  try{
    audioContext??=newAudioContext();
    if(!audioContext)return;
    if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
    notes.forEach((note,i)=>{
      const when=audioContext.currentTime+i*.064;
      const oscillator=audioContext.createOscillator(),volume=audioContext.createGain();
      oscillator.type='triangle';oscillator.frequency.setValueAtTime(note,when);
      volume.gain.setValueAtTime(.09,when);volume.gain.exponentialRampToValueAtTime(.001,when+.11);
      oscillator.connect(volume).connect(audioContext.destination);oscillator.start(when);oscillator.stop(when+.112);
    });
  }catch{}
}

function setMode(mode){
  const menu=mode==='menu',wasMenu=game.mode==='menu';
  game.mode=mode;
  clearDriveInput();
  renderSamples=0;renderElapsed=0;fastWindows=0;
  const playing=mode==='play';
  const modal=mode==='pause'||mode==='over';
  byId('menu').hidden=!menu;byId('hud').hidden=menu;
  byId('route').hidden=menu;byId('controls').hidden=!playing;
  byId('pause').hidden=!playing;byId('overlay').hidden=!modal;
  byId('dismissal').hidden=mode!=='dismissal';
  byId('delivery-report').hidden=mode!=='over';
  byId('ride-note').hidden=!playing;
  if(menu!==wasMenu)resize();
  if(playing)canvas.focus({preventScroll:true});
  else if(modal)byId('again').focus({preventScroll:true});
  else if(mode==='dismissal')byId('dismissal-card').focus({preventScroll:true});
  else byId('start').focus({preventScroll:true});
  syncMusic();
}

function clearStageRoad(road){
  for(const obstacle of road.obstacles)scene.remove(obstacle.model);
  for(const detour of road.detours)scene.remove(detour.model);
}

function createStageRoad(stage,offset=0){
  const {hazards,zones}=roadPlan(stage,SUPPLIES);
  const items=hazards.map(([at,x,type])=>roadModel(scene,type,x,at));
  const guides=zones.map(zone=>detourModel(scene,zone));
  for(const entry of [...items,...guides]){
    entry.model.position.z-=offset;
    entry.model.visible=false;
  }
  return {obstacles:items,detours:guides};
}

function resetStreetOrders(){
  for(const receiver of recipients){
    if(receiver.restingFish)scene.remove(receiver.restingFish);
    receiver.restingFish=null;receiver.quality=null;receiver.reaction=0;receiver.catchOffset=0;
    receiver.result='waiting';
  }
  for(const supply of supplies){supply.used=false;supply.model.visible=true}
}

function resetRound(){
  for(const shot of game.shots)scene.remove(shot.mesh);
  for(const spark of game.sparks)scene.remove(spark.mesh);
  clearStageRoad({obstacles,detours});
  if(game.nextStage)clearStageRoad(game.nextStage.road);
  ({obstacles,detours}=createStageRoad(0));
  resetStreetLooks(street,scene);
  Object.assign(game,{stage:0,courseOffset:0,distance:0,x:SUPPLY_X,targetX:SUPPLY_X,speed:RUN_SPEED,throttle:RUN_SPEED,
    steer:0,brake:0,phase:0,fish:8,health:3,score:0,delivered:0,
    missedOrders:[],rideBand:'',rideBandTime:0,dismissal:null,cooldown:0,hurt:0,supplyPose:0,throwPose:0,shots:[],sparks:[],nextStage:null});
  resetStreetOrders();resetTraffic();
  coach=null;coachGap=1;syncCoachUI();benchCustomers();
  setRideNote('');
  music.currentTime=0;
  announce();
}
function startRound(){
  if(!ready)return;
  resetRound();setMode('play');updateHud();chime([440,610,795]);
}
function showHome(){
  saveBest();
  resetRound();setMode('menu');
}

function nextStreetIndex(){
  return (game.stage+1)%STREET_STYLES.length;
}

function advanceStreet(){
  const next=game.nextStage;
  if(!next)return;
  clearStageRoad({obstacles,detours});
  ({obstacles,detours}=next.road);
  for(const entry of [...obstacles,...detours])entry.model.position.z+=STREET_LENGTH;
  for(const shot of game.shots){
    shot.path.startZ+=STREET_LENGTH;shot.path.curbZ+=STREET_LENGTH;shot.mesh.position.z+=STREET_LENGTH;
  }
  for(const spark of game.sparks)spark.mesh.position.z+=STREET_LENGTH;
  game.distance-=STREET_LENGTH;game.courseOffset+=STREET_LENGTH;
  game.stage=next.index;game.nextStage=null;
  advanceStreetLook(street,scene);
  if(recipients.every(receiver=>receiver.result==='fed'))game.score+=250;
  resetStreetOrders();
  saveBest();
  chime([496,660,850]);
}

function prepareNextStreet(){
  if(game.nextStage)return;
  const index=nextStreetIndex();
  preloadStreetLook(street,scene,index);
  const block=Math.round(game.courseOffset/STREET_LENGTH)+1;
  game.nextStage={index,road:createStageRoad(block,STREET_LENGTH)};
}

function damageBike(reason){
  game.health--;game.hurt=1.05;
  burst(game.x,.47,-game.distance,0xe99666);announce(reason);chime([218,130]);
  if(game.health===0)crashRound();
}

function saveBest(){
  if(game.score<=game.best)return;
  game.best=game.score;
  setSetting('arcade-best',game.best);
  updateBestScore();
}

function updateBestScore(){
  byId('best-score').textContent=game.best.toLocaleString(language);
}

function showDeliveryReport(){
  byId('result-delivered').textContent=t('orderCount',game.delivered);
  byId('result-ratings').textContent=t('ratingsCount',game.missedOrders.length);
  const list=byId('missed-orders'),entries=document.createDocumentFragment();
  for(const {street,species,distance} of game.missedOrders){
    const item=document.createElement('li'),customer=document.createElement('span'),marker=document.createElement('small');
    customer.textContent=t('customer',species);
    marker.textContent=distance+' m';
    item.append(customer,marker);
    entries.append(item);
  }
  list.replaceChildren(entries);
  list.scrollTop=0;
  list.hidden=byId('missed-title').hidden=game.missedOrders.length===0;
}

function renderResult(mode){
  const paused=mode==='pause';
  byId('result-title').textContent=t(paused?'paused':resultTitle);
  byId('result-detail').textContent=paused?t('pauseSummary',game.delivered):
    t('rideSummary',Math.floor(game.courseOffset+game.distance));
  byId('result-best').textContent=paused?'':t('scoreSummary',game.score,game.best);
  byId('again').textContent=t(paused?'resume':'retry');
  if(!paused)showDeliveryReport();
}

function crashRound(title='repairs'){
  resultTitle=title;
  saveBest();
  renderResult('over');
  updateHud();
  setMode('over');chime([252,170]);
}
function startDismissal(){
  const reduced=reducedMotion.matches;
  game.dismissal={elapsed:0,duration:reduced?.70:DISMISSAL_SECONDS,speed:reduced?0:pace()};
  saveBest();
  updateHud();
  setMode('dismissal');chime([440,331,247]);
}

function stepDismissal(dt){
  const dismissal=game.dismissal;
  const elapsed=Math.min(dismissal.duration,dismissal.elapsed+dt);
  const remaining=1-elapsed/dismissal.duration;
  const before=1-dismissal.elapsed/dismissal.duration;
  const travel=dismissal.speed*dismissal.duration*(before**3-remaining**3)/3;
  dismissal.elapsed=elapsed;
  game.distance+=travel;
  game.phase+=travel*.83;
  game.brake=1-remaining**3;
  game.steer*=Math.exp(-dt*8);
  if(elapsed===dismissal.duration)crashRound('jobLost');
}
function pauseRound(){
  if(game.mode==='pause'){setMode('play');updateHud();return}
  if(game.mode!=='play')return;
  renderResult('pause');
  setMode('pause');
}

function announce(key,...args){
  lastAnnouncement=key?[key,...args]:null;
  byId('status').textContent=key?t(key,...args):'';
}

function pace(){return Math.max(2.3,game.speed-(game.hurt>0?1.9:0))}

function setRideNote(kind,refresh=false){
  const note=byId('ride-note');
  if(!refresh&&(note.dataset.kind||'')===kind)return;
  note.dataset.kind=kind;
  note.textContent=kind?t(RIDE_NOTES[kind].label):'';
}

function updateRideNote(dt,speed){
  const kph=speed*3.6;
  const band=kph<=18?'slow':kph>=41?'fast':'';
  if(band!==game.rideBand){
    game.rideBand=band;
    game.rideBandTime=0;
  }
  if(!band){setRideNote('');return}
  const {after}=RIDE_NOTES[band];
  const end=after+RIDE_NOTE_DURATION;
  game.rideBandTime=Math.min(end,game.rideBandTime+dt);
  setRideNote(game.rideBandTime>=after&&game.rideBandTime<end?band:'');
}

function fishHeight(time){return THROW_HEIGHT+time*(THROW_UP-time*THROW_GRAVITY*.5)}

function throwPath(){
  const startX=game.x+.31;
  const startZ=-game.distance-.48;
  const forward=pace()*.72+2.75;
  const curbTime=(CATCH_X-startX)/THROW_ACROSS;
  const curbZ=startZ-forward*curbTime;
  const curbY=fishHeight(curbTime);
  return {startX,startZ,forward,curbTime,curbZ,curbY};
}

function throwEnd(path){
  let endTime=FALL_TIME;
  for(const look of street.looks){
    for(const facade of look.facades){
      const time=(facade.x-path.startX)/THROW_ACROSS;
      const at=facade.at+look.offset;
      if(time<endTime&&Math.abs(path.startZ-path.forward*time+at)<=facade.halfWidth)endTime=time;
    }
  }
  return endTime;
}

function catchAtCurb(path){
  return recipients.find(receiver=>{
    if(receiver.result!=='waiting')return false;
    const height=path.curbY-receiver.catchHeight;
    return Math.abs(path.curbZ-receiver.catchZ)<=CATCH_HALF_LENGTH&&height>=-.77&&height<=.82;
  });
}

function directDelivery(receiver,path){
  return Math.abs(path.curbZ-receiver.catchZ)<=DIRECT_HALF_LENGTH&&Math.abs(path.curbY-receiver.catchHeight)<.66;
}

function fishInFlightTo(receiver){
  return game.shots.find(shot=>shot.approaching===receiver&&shot.age<shot.path.curbTime);
}

function aimedCatch(path){
  const receiver=catchAtCurb(path);
  return receiver&&!fishInFlightTo(receiver)?receiver:undefined;
}

function updateHud(){
  const target=aimedCatch(throwPath());
  const progress=Math.min(100,Math.floor(game.distance/STREET_LENGTH*100));
  const speed=Math.round(pace()*3.6);
  const braking=game.brake>.18;
  const misses=game.missedOrders.length;
  const key=[game.delivered,game.fish,game.health,game.score,progress,target?.at,misses,game.cooldown<=0,speed,braking].join(':');
  if(lastHud===key)return;
  lastHud=key;
  byId('delivered').textContent=game.delivered;
  byId('score').textContent=game.score;
  byId('stock').textContent=game.fish;
  byId('stock').dataset.empty=String(game.fish===0);
  byId('health').textContent='●'.repeat(game.health)+'○'.repeat(3-game.health);
  byId('health').setAttribute('aria-label',t('healthStatus',game.health));
  byId('speed').textContent=speed;
  byId('speedometer').dataset.braking=String(braking);
  byId('route-fill').style.width=`${progress}%`;byId('route-progress').setAttribute('aria-valuenow',`${progress}`);
  const armed=game.fish>0&&game.cooldown<=0;
  byId('throw-fish').dataset.ready=String(armed&&!!target);
  const strikes=byId('misses');
  strikes.textContent=misses+' / '+MISS_LIMIT;
  strikes.dataset.count=String(misses);
}

function steerBike(direction,amount=.47){
  if(game.mode==='play')game.targetX=clamp(game.targetX+direction*amount,-ROAD_LIMIT,ROAD_LIMIT);
}

function adjustThrottle(amount){
  game.throttle=clamp(game.throttle+amount,MIN_SPEED,MAX_SPEED);
}

function placeOnCoast(model,x,y,z){
  model.position.set(x+coastCenter(-z),y,z);
}

function throwFish(){
  if(game.mode!=='play'||game.cooldown>0)return;
  if(game.fish===0){announce('noFish');chime([184]);return}
  const path=throwPath();
  const fish=fishPrototype.clone();scene.add(fish);fish.castShadow=true;
  placeOnCoast(fish,path.startX,THROW_HEIGHT,path.startZ);
  fish.rotation.y=Math.atan2(path.forward,THROW_ACROSS+coastSlope(-path.startZ)*path.forward);
  fish.scale.setScalar(1.18);
  const approaching=catchAtCurb(path);
  game.shots.push({mesh:fish,path,endTime:throwEnd(path),age:0,approaching});
  // 投鱼还没学会时，乱点扔空的鱼不扣库存，免得轮到投鱼课时手里没鱼
  if(learned.throw||approaching)game.fish--;game.cooldown=.25;game.throwPose=.30;
  if(coach?.kind==='throw'){coach=null;syncCoachUI()}
  chime([390,510]);
  updateHud();
}

function burst(x,y,z,color){
  const geometry=G('delivery spark',()=>new T.OctahedronGeometry(.087));
  const worldX=x+coastCenter(-z);
  for(let i=0;i<10;i++){
    const angle=i*TAU/10;
    const bit=mesh(scene,geometry,color,worldX,y,z);
    game.sparks.push({mesh:bit,dx:Math.sin(angle)*1.66,dy:.65+streetNoise(i+80)*2.2,dz:Math.cos(angle)*1.93,life:.53});
  }
}

function updateShots(dt){
  const flying=[];
  for(const shot of game.shots){
    const {path}=shot;
    const nextAge=Math.min(shot.age+dt,shot.endTime);
    // Evaluate the actual curb crossing even when a frame steps past it.
    const receiver=shot.age<path.curbTime&&nextAge>=path.curbTime?catchAtCurb(path):undefined;
    if(receiver){
      receiver.result='fed';
      const direct=directDelivery(receiver,path);
      game.delivered++;
      if(!learned.throw)learn('throw');
      game.score+=direct?150:50;
      receiver.reaction=CATCH_TIME;
      receiver.quality=direct?'direct':'mat';
      receiver.catchOffset=path.curbZ-receiver.catchZ;
      if(direct){
        scene.remove(shot.mesh);
      }else{
        receiver.restingFish=shot.mesh;
        receiver.restHeight=path.curbY;
        placeOnCoast(shot.mesh,CATCH_X,path.curbY,path.curbZ);
      }
      announce('caught',receiver.species,direct);
      burst(CATCH_X,path.curbY,path.curbZ,direct?0xffd181:0x9be7ba);
      chime(direct?[640,860,1120]:[520,760]);
      continue;
    }
    shot.age=nextAge;
    const x=path.startX+THROW_ACROSS*nextAge;
    const z=path.startZ-path.forward*nextAge;
    const y=fishHeight(nextAge);
    placeOnCoast(shot.mesh,x,y,z);
    shot.mesh.rotation.x+=dt*7.8;
    if(nextAge<shot.endTime){flying.push(shot);continue}
    scene.remove(shot.mesh);
    burst(x,y,z,0xe0ba94);
    announce('throwMiss');chime([292]);
  }
  game.shots=flying;
}
function updateSparks(dt){
  game.sparks=game.sparks.filter(spark=>{
    spark.life-=dt;
    if(spark.life<=0){scene.remove(spark.mesh);return false}
    spark.dy-=dt*6;
    spark.mesh.position.x+=spark.dx*dt;spark.mesh.position.y+=spark.dy*dt;spark.mesh.position.z+=spark.dz*dt;
    spark.mesh.scale.setScalar(clamp(spark.life/.26,0,1));
    return true;
  });
}

function step(dt){
  const oldDistance=game.distance,oldX=game.x;
  game.cooldown=Math.max(0,game.cooldown-dt);
  game.hurt=Math.max(0,game.hurt-dt);
  game.throwPose=Math.max(0,game.throwPose-dt);
  game.supplyPose=Math.max(0,game.supplyPose-dt);
  const keySteer=Number(heldKeys.has('KeyD')||heldKeys.has('ArrowRight'))-Number(heldKeys.has('KeyA')||heldKeys.has('ArrowLeft'));
  const gestureSteer=swipe?.axis==='x'?swipe.amount:0;
  const padSteer=Number(heldDrive.has('right'))-Number(heldDrive.has('left'));
  const steering=clamp(keySteer+gestureSteer+padSteer,-1,1);
  if(steering)steerBike(steering,dt*4.7);
  const gestureSpeed=swipe?.axis==='y'?swipe.amount:0;
  const padSpeed=Number(heldDrive.has('accelerate'))-Number(heldDrive.has('brake'));
  const driveSpeed=clamp(gestureSpeed+padSpeed,-1,1);
  if(driveSpeed)adjustThrottle(driveSpeed*dt*(driveSpeed<0?13.2:8.4));
  const speeding=heldKeys.has('KeyW')||heldKeys.has('ArrowUp');
  const braking=heldKeys.has('KeyS')||heldKeys.has('ArrowDown');
  const requested=braking?MIN_SPEED:speeding?MAX_SPEED:game.throttle;
  const speedError=requested-game.speed;
  game.speed+=clamp(speedError,-dt*14.4,dt*7.2);
  game.brake=mix(game.brake,braking||driveSpeed<0||speedError<-.14?1:0,1-Math.exp(-dt*13));
  const speed=pace();
  game.distance+=dt*speed;
  game.phase+=dt*speed*.83;
  const slide=clamp((game.targetX-game.x)*(1-Math.exp(-dt*12)),-dt*8.9,dt*8.9);
  game.x+=slide;
  const turn=dt>0?clamp(Math.atan2(slide/dt,speed)/.64,-1,1):0;
  game.steer=mix(game.steer,turn,1-Math.exp(-dt*13));
  for(const obstacle of obstacles){
    if(obstacle.at>game.distance+1.25)break;
    if(obstacle.used||obstacle.at+obstacle.halfDepth<oldDistance||obstacle.at-obstacle.halfDepth>game.distance||
      Math.abs(game.x-obstacle.x)>obstacle.halfWidth)continue;
    if(game.hurt>0)continue;
    obstacle.used=true;
    damageBike('hitObstacle');
    if(game.mode==='over')return;
  }
  stepTraffic(dt,game.courseOffset+oldDistance,oldX);
  if(game.mode==='over')return;
  for(const supply of supplies){
    if(supply.used||game.fish===MAX_STOCK||supply.at<oldDistance-1.05||supply.at>game.distance+.93||Math.abs(game.x-SUPPLY_X)>.93)continue;
    const added=Math.min(SUPPLY_FISH,MAX_STOCK-game.fish);
    supply.used=true;supply.model.visible=false;game.fish+=added;
    supplyGain.material=supplyGainMaterials[added-1];
    game.supplyPose=.88;
    burst(game.x,.68,-supply.at,0x96efd5);announce('restock',added);chime([525,680,970]);
  }
  for(const receiver of recipients){
    receiver.reaction=Math.max(0,receiver.reaction-dt);
    if(receiver.restingFish&&receiver.reaction===0){
      scene.remove(receiver.restingFish);
      receiver.restingFish=null;
    }
  }
  updateShots(dt);updateSparks(dt);
  benchCustomers();
  for(const receiver of recipients){
    if(receiver.result!=='waiting'||receiver.at>=game.distance-MISS_GRACE||fishInFlightTo(receiver))continue;
    receiver.result='missed';
    // 投鱼还没学会时错过的客人不算漏单
    if(!learned.throw){announce('coachMissFree');continue}
    game.missedOrders.push({street:game.stage,species:receiver.species,distance:game.courseOffset+receiver.at});
    const misses=game.missedOrders.length;
    if(misses>=MISS_LIMIT){startDismissal();return}
    announce('missedCount',misses,MISS_LIMIT);chime([302,240]);
  }
  if(game.distance>=STREET_LENGTH-150)prepareNextStreet();
  if(game.distance>=STREET_LENGTH)advanceStreet();
  updateRideNote(dt,speed);
  stepCoach(dt,{steer:!!steering,up:speeding||driveSpeed>0,down:braking||driveSpeed<0});
  updateHud();
}

const watch=V();
function drawThrowMark(mark,path){
  mark.visible=game.mode==='play'&&game.fish>0&&recipients.some(receiver=>
    receiver.result==='waiting'&&Math.abs(path.curbZ-receiver.catchZ)<4.5);
  if(mark.visible)placeOnCoast(mark,CATCH_X,SIDEWALK_Y+.024,path.curbZ);
}

function drawStageRoad(road,offset=0){
  for(const obstacle of road.obstacles){
    const gap=obstacle.at+offset-game.distance;
    obstacle.model.visible=gap>-14&&gap<(mobileRendering?80:110);
  }
  const local=game.distance-offset;
  for(const detour of road.detours)detour.model.visible=detour.end>local-16&&detour.start<local+94;
}

function draw(){
  const portrait=camera.aspect<.95;
  const menu=game.mode==='menu';
  const z=-game.distance;
  const center=coastCenter(game.distance);
  const softShadows=!renderer.shadowMap.enabled;
  rider.root.position.set(center+game.x,.025,z);
  riderShadow.visible=softShadows;
  if(softShadows)riderShadow.position.set(center+game.x,.033,z);
  pose(rider,menu?game.time:game.phase,game.steer,menu,game.brake);
  rider.root.rotation.y+=coastYaw(game.distance);
  if(game.dismissal?.speed>0){
    const stopped=T.MathUtils.smoothstep(game.dismissal.elapsed,.35,1.45);
    rider.head.rotation.x+=.36*stopped;
    rider.body.rotation.x+=.16*stopped;
  }
  if(game.throwPose>0){
    const toss=Math.sin(game.throwPose/.30*PI);
    rider.body.rotation.z+=.19*toss;
    rider.body.rotation.x-=.08*toss;
  }
  if(game.hurt>0)rider.root.rotation.z+=Math.sin(game.hurt*30)*game.hurt*.12;

  const fov=portrait?63:52;
  if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  const halfFov=Math.tan(camera.fov*PI/360);
  const back=portrait?Math.max(18,7.10/(camera.aspect*halfFov)-1):13.1;
  const lateral=back*(portrait ? .25 : .44);
  const height=back*(portrait?.65:.75);
  const anchorX=(portrait?-.06:.34)+game.x*(portrait?.125:.39);
  const eyeX=coastCenter(game.distance-back)+anchorX-lateral;
  const aimX=center+anchorX;
  const groundDistance=Math.hypot(back,aimX-eyeX);
  const pitch=Math.atan2(1.37-height,groundDistance)+Math.atan(.17*halfFov);
  const ahead=(back+12)/back;
  const bendAhead=coastCenter(game.distance+12)-center-coastSlope(game.distance)*12;
  camera.position.set(eyeX,height,z+back);
  if(menu&&!reducedMotion.matches){
    const sway=Math.sin(game.time*.53)*(PI/60);
    camera.position.sub(rider.root.position).applyAxisAngle(upVector,sway).add(rider.root.position);
  }
  watch.set(eyeX+(aimX-eyeX)*ahead+bendAhead*.64,height+Math.tan(pitch)*groundDistance*ahead,z-12);
  camera.lookAt(watch);
  if(!mobileRendering){
    sun.position.set(center-12,17,z+4);sun.target.position.set(center,0,z-12);
  }
  const reducedScenery=mobileRendering||renderTier>=2;
  updateStreetAtmosphere(street,camera,game.time,game.distance,reducedScenery,renderTier,game.courseOffset,scene.fog);

  const canThrow=game.mode==='play'&&game.fish>0&&game.cooldown===0;
  const path=throwPath();
  const readyReceiver=canThrow?aimedCatch(path):null;
  drawThrowMark(throwMarks.landing,path);
  drawTraffic();
  for(const receiver of recipients){
    const future=game.nextStage&&receiver.at-game.distance<-STREET_LENGTH*.5;
    const offset=future?STREET_LENGTH:0;
    const status=future?'waiting':receiver.result;
    const gap=receiver.at+offset-game.distance;
    receiver.animal.root.visible=status!=='off'&&gap>-19&&gap<CUSTOMER_SIGHT;
    receiver.shadow.visible=softShadows&&receiver.animal.root.visible;
    const aimed=receiver===readyReceiver;
    const precision=aimed&&directDelivery(receiver,path);
    receiver.mark.visible=game.mode==='play'&&status==='waiting'&&gap>-MISS_GRACE&&gap<19;
    receiver.mark.material=aimed?throwMarks.litRing:throwMarks.dimRing;
    receiver.center.visible=receiver.mark.visible;
    receiver.center.material=precision?throwMarks.goldRing:throwMarks.directRing;
    receiver.icon.visible=gap>-13&&gap<26&&status!=='missed'&&status!=='off'&&(status!=='fed'||receiver.reaction>0);
    if(!receiver.animal.root.visible)continue;
    const markerZ=receiver.catchZ-offset;
    placeOnCoast(receiver.mark,CATCH_X,SIDEWALK_Y+.012,markerZ);
    placeOnCoast(receiver.center,CATCH_X,SIDEWALK_Y+.017,markerZ);
    placeOnCoast(receiver.icon,5.33,receiver.animal.badgeHeight+Math.sin(game.time*3+receiver.at)*.062,-receiver.at-offset);
    const incoming=!future&&status==='waiting'?fishInFlightTo(receiver):null;
    const reach=incoming?incoming.age/incoming.path.curbTime:0;
    const celebration=status==='fed'?receiver.reaction/CATCH_TIME:0;
    const reachZ=incoming?(incoming.path.curbZ-receiver.catchZ)*reach:receiver.catchOffset*Math.min(1,celebration*2.6);
    poseCustomer(receiver.animal,game.time,receiver.at,aimed,reach,receiver.quality==='direct'?celebration:0);
    if(!future&&receiver.restingFish){
      const settle=clamp((1-celebration)*2.2,0,1);
      receiver.restingFish.position.y=mix(receiver.restHeight,SIDEWALK_Y+.12,settle*settle);
      receiver.restingFish.rotation.x=settle*PI*.5;
      receiver.animal.head.rotation.x+=Math.sin(settle*PI*.67)*.40*celebration;
    }
    const animalZ=-receiver.at-offset+reachZ*.83;
    placeOnCoast(receiver.animal.root,5.33,receiver.animal.root.position.y,animalZ);
    if(receiver.appearAt!=null){
      receiver.baseScale??=receiver.animal.root.scale.x;
      const grow=clamp((game.time-receiver.appearAt)/.45,0,1);
      if(grow>=1||game.time<receiver.appearAt)receiver.appearAt=null;
      receiver.animal.root.scale.setScalar(receiver.baseScale*(receiver.appearAt==null?1:1+2.2*(grow-1)**3+1.2*(grow-1)**2));
    }
    receiver.animal.root.rotation.y=-(PI/2-.33)+coastYaw(-animalZ);
    if(receiver.shadow.visible)placeOnCoast(receiver.shadow,5.33,.211,animalZ);
    receiver.icon.material=status==='fed'?badges.fed:aimed?badges.ready:badges.waiting;
    receiver.icon.scale.setScalar(aimed?1.10:.76);
  }
  for(const supply of supplies){
    const future=game.nextStage&&supply.at-game.distance<-STREET_LENGTH*.5;
    const at=supply.at+(future?STREET_LENGTH:0);
    const gap=at-game.distance;
    supply.model.visible=(future||!supply.used)&&gap>-4&&gap<55;
    if(supply.model.visible){
      placeOnCoast(supply.model,SUPPLY_X,.027,-at);
      supply.model.rotation.y=coastYaw(at);
      supply.model.userData.marker.position.y=2.11+Math.sin(game.time*4)*.13;
    }
  }
  drawStageRoad({obstacles,detours});
  if(game.nextStage)drawStageRoad(game.nextStage.road,STREET_LENGTH);
  supplyGain.visible=!menu&&game.supplyPose>0;
  if(supplyGain.visible){
    const elapsed=1-game.supplyPose/.88;
    placeOnCoast(supplyGain,game.x,3.10+elapsed*1.05,z-.38);
    supplyGain.scale.set(1.33,.73,1);
    supplyGain.material.opacity=clamp(game.supplyPose/.23,0,1);
  }
  drawCoach();
  renderer.render(scene,camera);
}

// 换道、加速、刹车还没学完时路边先不来客人：视野内的客人这一趟直接跳过，不算漏单
function benchCustomers(){
  if(learned.steer&&learned.up&&learned.down)return;
  for(const receiver of recipients)
    if(receiver.result==='waiting'&&receiver.at<game.distance+CUSTOMER_SIGHT+2)receiver.result='off';
}

// 三课学完：前方 25m 外先前跳过的客人重新上岗（缩放冒出来），不用空骑一大段才见到第一位客人
function reviveCustomers(){
  for(const receiver of recipients)
    if(receiver.result==='off'&&receiver.at>game.distance+25){receiver.result='waiting';receiver.appearAt=game.time}
}

function learn(kind){
  const moving=!(learned.steer&&learned.up&&learned.down);
  learned[kind]=true;setSetting(COACH_KEYS[kind],'1');
  if(moving&&learned.steer&&learned.up&&learned.down)reviveCustomers();
  if(coach?.kind===kind){coach=null;coachGap=2.5;syncCoachUI()}
}

function startCoach(kind,hold,point=null){
  coach={kind,hold,point,held:0,startX:game.targetX};
  syncCoachUI();announce(COACH_COPY[kind][0]);chime(hold?[660,880]:[560,740]);
}

// 本车道前方 0.9～1.5 秒内会撞上的路障或骑手，返回取它头顶位置的函数
function laneBlocker(){
  if(game.hurt>0)return null;
  const speed=pace();
  for(const o of obstacles){
    const contact=(o.at-game.distance)/speed;
    if(!o.used&&contact>.9&&contact<1.5&&Math.abs(game.x-o.x)<o.halfWidth)
      return ()=>coachPoint.set(o.x+coastCenter(o.at),1.1,-o.at);
  }
  const total=game.courseOffset+game.distance;
  for(const r of traffic.riders){
    const closing=speed-r.speed,contact=(r.at-total)/closing;
    if(!r.hit&&closing>0&&contact>.9&&contact<1.5&&Math.abs(r.x-game.x)<.65)
      return ()=>{const at=r.at-game.courseOffset;return coachPoint.set(coastCenter(at)+r.x,1.6,-at)};
  }
  return null;
}

function stepCoach(dt,input){
  // 换道还没学会时，本车道前方真有东西挡路就定格，箭头指着它
  if(!learned.steer&&!coach?.hold){
    const blocker=laneBlocker();
    if(blocker)return startCoach('steer',true,blocker);
  }
  if(coach){
    if(coach.kind==='steer'&&input.steer)learn('steer');
    else if(coach.kind==='up'||coach.kind==='down'){
      if(input[coach.kind])coach.held+=dt;
      if(coach.held>=.3)learn(coach.kind);
    }
    return;
  }
  coachGap=Math.max(0,coachGap-dt);
  if(coachGap>0)return;
  if(!learned.throw&&game.fish>0&&game.cooldown===0&&!game.shots.length){
    const path=throwPath(),receiver=aimedCatch(path);
    if(receiver&&Math.abs(path.curbZ-receiver.catchZ)<.4)
      return startCoach('throw',true,()=>coachPoint.set(5.33+coastCenter(receiver.at),receiver.animal.badgeHeight+.35,-receiver.at));
  }
  if(!learned.steer)startCoach('steer',false);
  else if(!learned.down)startCoach('down',false);
  else if(!learned.up)startCoach('up',false);
}

// 手机上滑一下就算学会
function coachSwipe(kind){
  if(coach?.kind===kind)learn(kind);
}

// 定格等换道时，按下任何转向操作就放行，按住的键接着转
function steerPressed(){
  return ['KeyA','KeyD','ArrowLeft','ArrowRight'].some(code=>heldKeys.has(code))||
    heldDrive.has('left')||heldDrive.has('right')||swipe?.axis==='x'||game.targetX!==coach.startX;
}

function syncCoachUI(){
  const box=byId('coach'),kind=coach?.kind||'';
  const highlight=new Set(kind?COACH_BUTTONS[kind]:[]);
  for(const button of driveButtons)button.dataset.coach=String(highlight.has(button.dataset.drive));
  byId('throw-fish').dataset.coach=String(highlight.has('throw-fish'));
  if(!kind)return;
  const [title,why]=COACH_COPY[kind];
  box.dataset.hold=String(coach.hold);
  box.dataset.kind=kind;
  box.dataset.anchor=coach.point?'world':coarsePointer.matches?'swipe':'buttons';
  box.querySelector('strong').textContent=t(title);
  box.querySelector('small').textContent=t(kind==='steer'&&!coach.point?'coachSteerFree':why);
}

function drawCoach(){
  const box=byId('coach'),show=game.mode==='play'&&!!coach;
  if(box.hidden===show)box.hidden=!show;
  if(!show)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  let x,y,by;
  if(coach.point){
    coach.point().project(camera);
    x=(coachPoint.x+1)/2*w;y=(1-coachPoint.y)/2*h;
  }else if(box.dataset.anchor==='swipe'){
    // 手机：鹈鹕下方的空路面上画一个手指来回滑，气泡在手指上方
    x=w/2;y=h*.82;by=y;
  }else{
    // 按钮类提示：气泡放在方向键上方，不画箭头，靠按钮发光指示
    const stage=canvas.getBoundingClientRect(),pad=document.querySelector('.steering').getBoundingClientRect();
    x=pad.left+pad.width/2-stage.left;y=pad.top-stage.top+30;
  }
  box.style.setProperty('--x',`${x}px`);
  box.style.setProperty('--y',`${y}px`);
  box.style.setProperty('--by',`${by??y}px`);
  box.style.setProperty('--bx',`${clamp(x,120,w-120)}px`);
}

function frame(now){
  const elapsed=previousFrame?Math.max(0,(now-previousFrame)/1000):0;
  const dt=Math.min(elapsed,.12);
  previousFrame=now;game.time+=dt;
  if(game.mode==='menu'||game.mode==='play')sampleRenderInterval(elapsed);
  if(game.mode==='play'){
    // Keep collision checks small even if a rendered frame is late.
    const slices=Math.max(1,Math.ceil(dt/.03));
    if(coach?.hold&&coach.kind==='steer'&&steerPressed())learn('steer');
    for(let i=0;i<slices&&game.mode==='play'&&!coach?.hold;i++)step(dt/slices);
  }else if(game.mode==='dismissal')stepDismissal(dt);
  draw();requestAnimationFrame(frame);
}

byId('start').onclick=startRound;byId('pause').onclick=pauseRound;
byId('home').onclick=showHome;byId('again').onclick=()=>game.mode==='pause'?pauseRound():startRound();
byId('reload').onclick=()=>location.reload();
byId('sound').onclick=toggleSound;
byId('language').onclick=()=>{
  language=language==='en'?'zh-CN':'en';
  setSetting('language',language);updateLanguage();
};
byId('throw-fish').onclick=()=>throwFish();

const MOVES={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1};
const SPEED_KEYS={ArrowDown:-1,KeyS:-1,ArrowUp:1,KeyW:1};
const THROWS=new Set(['Space','KeyE','KeyX']);
function clearDriveInput(){
  heldKeys.clear();
  heldDrive.clear();
  swipe=null;
  for(const button of driveButtons)button.removeAttribute('data-held');
}

function nudgeDrive(action){
  if(action==='left'||action==='right')steerBike(action==='left'?-1:1,.24);
  else adjustThrottle(action==='brake'?-1.05:1.05);
}

for(const button of driveButtons){
  const action=button.dataset.drive;
  button.addEventListener('pointerdown',event=>{
    if(game.mode!=='play'||event.button!==0||heldDrive.has(action))return;
    heldDrive.set(action,event.pointerId);
    button.dataset.held='true';
    button.setPointerCapture(event.pointerId);
    nudgeDrive(action);
    event.preventDefault();
  });
  function release(event){
    if(heldDrive.get(action)!==event.pointerId)return;
    heldDrive.delete(action);
    button.removeAttribute('data-held');
  }
  button.addEventListener('pointerup',release);
  button.addEventListener('pointercancel',release);
  button.addEventListener('lostpointercapture',release);
  button.addEventListener('contextmenu',event=>event.preventDefault());
  button.addEventListener('click',event=>{
    if(event.detail===0&&game.mode==='play')nudgeDrive(action);
  });
}

window.addEventListener('keydown',event=>{
  if(event.altKey||event.ctrlKey||event.metaKey||event.repeat||!ready)return;
  if(event.code==='KeyM'){toggleSound();return}
  if((event.code==='KeyP'||event.code==='Escape')&&(game.mode==='play'||game.mode==='pause')){
    event.preventDefault();pauseRound();return;
  }
  if(game.mode!=='play')return;
  if(MOVES[event.code]||SPEED_KEYS[event.code]){
    event.preventDefault();
    heldKeys.add(event.code);
    if(MOVES[event.code])steerBike(MOVES[event.code],.16);
    if(SPEED_KEYS[event.code])adjustThrottle(SPEED_KEYS[event.code]*2.5);
  }
  if(THROWS.has(event.code)&&!(event.code==='Space'&&event.target instanceof HTMLButtonElement)){
    event.preventDefault();throwFish();
  }
});
window.addEventListener('keyup',event=>{
  if(!heldKeys.delete(event.code)||game.mode!=='play')return;
  const direction=SPEED_KEYS[event.code];
  if(direction<0)game.throttle=Math.min(game.throttle,game.speed);
  if(direction>0)game.throttle=Math.max(game.throttle,game.speed);
});
window.addEventListener('blur',clearDriveInput);
canvas.addEventListener('pointerdown',event=>{
  if(game.mode!=='play'||event.button!==0||swipe)return;
  swipe={id:event.pointerId,x:event.clientX,y:event.clientY,started:event.timeStamp,axis:null,amount:0};
  canvas.setPointerCapture(event.pointerId);
});
function trackGesture(event){
  if(!swipe||swipe.id!==event.pointerId)return;
  const dx=event.clientX-swipe.x,dy=event.clientY-swipe.y;
  if(!swipe.axis){
    const horizontal=Math.abs(dx),vertical=Math.abs(dy);
    if(vertical>=11&&vertical>=horizontal*1.08)swipe.axis='y';
    else if(horizontal>=13&&horizontal>=vertical)swipe.axis='x';
    else if(Math.hypot(dx,dy)>20)swipe.axis='y';
    if(swipe.axis==='x')steerBike(Math.sign(dx),.24);
    if(swipe.axis==='y')adjustThrottle(-Math.sign(dy)*.62);
    if(swipe.axis)coachSwipe(swipe.axis==='x'?'steer':dy<0?'up':'down');
  }
  if(!swipe.axis)return;
  const displacement=swipe.axis==='x'?dx:-dy;
  swipe.amount=Math.sign(displacement)*clamp((Math.abs(displacement)-7)/31,0,1);
}
canvas.addEventListener('pointermove',trackGesture);
canvas.addEventListener('pointerrawupdate',trackGesture);
canvas.addEventListener('pointerup',event=>{
  if(!swipe||swipe.id!==event.pointerId)return;
  trackGesture(event);
  const tap=!swipe.axis&&event.timeStamp-swipe.started<=450;
  swipe=null;
  if(tap)throwFish();
});
function cancelGesture(event){if(swipe?.id===event.pointerId)swipe=null}
canvas.addEventListener('pointercancel',cancelGesture);
canvas.addEventListener('lostpointercapture',cancelGesture);
canvas.addEventListener('contextmenu',event=>{if(game.mode==='play')event.preventDefault()});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&game.mode==='play')pauseRound();
  previousFrame=0;
});

try{updateLanguage();updateSound();boot()}catch(error){console.error(error);byId('no-graphics').hidden=false}
