const FLOCK=[
  {name:'绿头鸭',body:0x997957,wing:0x685648,head:0x27665b,bill:0xeac447,frame:0xbd6742},
  {name:'岩鸽',body:0xa2a7bb,wing:0x646b85,head:0x677c86,bill:0x454953,frame:0x509797},
  {name:'巨嘴鸟',body:0x364150,wing:0x24313d,head:0x303a43,bill:0xf5a335,frame:0xd2a348},
  {name:'喜鹊',body:0xf3e6cb,wing:0x344757,head:0x253943,bill:0x35454a,frame:0x955966},
  {name:'凤头鹦鹉',body:0xf1dcb3,wing:0xe1c895,head:0xffedc8,bill:0x586468,frame:0x7a8a5e},
  {name:'翠鸟',body:0xc9844f,wing:0x258e9c,head:0x347f92,bill:0x40525b,frame:0xb37053},
  {name:'猫头鹰',body:0x96775c,wing:0x785c50,head:0x9d8065,bill:0xd09c54,frame:0x667f9d}
];
const trafficModels=new Map();
const traffic={riders:[],next:0,serial:0};

function commuterModel(kind){
  if(!trafficModels.has(kind)){
    const c=FLOCK[kind],root=group();
    const body=solid(root,p=>{
      // A bicycle with open frame triangles, mudguards and a rear reflector.
      for(const side of [-1,1]){
        rod(p,[side*.10,.32,.62],[side*.08,.78,.12],.038,c.frame);
        rod(p,[side*.10,.32,.62],[side*.08,.37,-.13],.033,c.frame);
        rod(p,[side*.10,.32,-.65],[side*.06,.85,-.46],.034,c.frame);
      }
      rod(p,[0,.78,.12],[0,.82,-.46],.047,c.frame);
      rod(p,[0,.37,-.13],[0,.82,-.46],.047,c.frame);
      rod(p,[0,.37,-.13],[0,.83,.12],.044,c.frame);
      egg(p,0,.85,.13,.16,.047,.20,0x444347);
      rod(p,[0,.78,-.46],[0,1.10,-.52],.033,0xa7b5ab);
      rod(p,[-.32,1.10,-.52],[.32,1.10,-.52],.036,0x414e53);
      egg(p,0,.72,-.60,.082,.077,.071,0xffe7a3,8);
      box(p,0,.71,.66,.14,.07,.045,0xdc634c);
      egg(p,0,1.18,.12,.35,.37,.48,c.body,16);
      const tail=egg(p,0,1.17,.54,.20,.10,kind===3?.48:kind===1?.35:.24,c.wing,12);tail.rotation.x=-.30;
      if(kind===0){
        egg(p,0,1.43,-.10,.23,.18,.24,0x8a5943,12);
        egg(p,0,1.54,-.12,.192,.065,.202,0xf0e1c7,12);
      }else if(kind===1){
        egg(p,0,1.47,-.09,.218,.23,.23,0x55756f,12);
      }else if(kind===2||kind===5){
        egg(p,0,1.47,-.17,.233,.24,.247,0xffe7ae,12);
      }
      egg(p,0,1.68,-.15,kind===6?.29:.24,.24,.26,c.head,16);
      const bill=egg(p,0,1.64,kind===2||kind===5?-.49:-.41,kind===0?.147:.101,kind===2?.133:.058,
        kind===2?.34:kind===5?.28:kind===0?.193:.108,c.bill,14);
      if(kind===2)egg(p,0,1.625,-.75,.073,.093,.091,0x563d3a,10);
      if(kind===1)bill.rotation.x=.19;
      if(kind===4)for(let j=-1;j<=1;j++){
        const crest=egg(p,j*.078,1.93-Math.abs(j)*.044,-.075,.061,.206,.073,0xeab151,10);
        crest.rotation.x=.52;crest.rotation.z=-j*.25;
      }
      if(kind===5)egg(p,0,1.81,-.073,.217,.13,.224,0x4fa5aa,12);
      for(const side of [-1,1]){
        if(kind===6){
          egg(p,side*.176,1.89,-.13,.084,.126,.065,0x795e50,10).rotation.z=-side*.33;
          egg(p,side*.140,1.708,-.347,.135,.136,.073,0xe4cfad,12);
          egg(p,side*.143,1.717,-.409,.052,.059,.022,0xe2ab49,10);
          egg(p,side*.143,1.718,-.426,.028,.039,.012,0x28282b,10);
        }else{
          egg(p,side*.206,1.72,-.24,.049,.055,.057,kind===1?0xeaa765:0xf6e5bd,10);
          egg(p,side*.245,1.72,-.25,.022,.036,.038,0x232f33,10);
        }
        const wing=egg(p,side*.286,1.24,.15,.112,.21,.34,c.wing,14);
        wing.rotation.x=.23;
        if(kind===1)for(const dz of [.13,.23])egg(p,side*.385,1.23,dz,.017,.12,.038,0x42475f,8).rotation.x=.28;
        rod(p,[side*.22,1.05,.12],[side*.2,.60,-.04],.041,0xc68a57);
        egg(p,side*.20,.59,-.099,.075,.04,.119,0xda9b61,8);
      }
    });
    body.castShadow=true;
    const wheel=solid(null,p=>{
      ring(p,0,0,0,.27,.046,0x33464a,20).rotation.y=PI/2;
      for(let i=0;i<4;i++){
        const a=i*PI/4,y=.26*Math.cos(a),z=.26*Math.sin(a);
        rod(p,[0,y,z],[0,-y,-z],.012,0xc6c8b2,undefined,5);
      }
      box(p,.026,.21,0,.027,.043,.065,0xf3bb5e);
    });
    for(const z of [-.65,.62]){const w=wheel.clone();w.position.set(0,.315,z);root.add(w)}
    trafficModels.set(kind,root);
  }
  return trafficModels.get(kind).clone();
}

function congestion(total){return 1-Math.exp(-Math.max(0,total-80)/1050)}

function spawnCommuter(lane,at,total=0){
  const direction=lane<2?-1:1;
  // Equal speeds and spacing per direction keep the flock from piling into a single row.
  const late=T.MathUtils.smoothstep(total,480,2100);
  const minGap=mix(10,8,late);
  if(traffic.riders.some(r=>r.direction===direction&&Math.abs(r.at-at)<minGap))return;
  const kind=traffic.serial%(total>=480?FLOCK.length:3),model=commuterModel(kind);
  scene.add(model);
  traffic.riders.push({lane,direction,at,x:HAZARD_LANES[lane],speed:direction<0?-6.8:3.7,
    model,kind,spin:0,heading:0,hit:false});
}

function resetTraffic(){
  for(const r of traffic.riders)scene.remove(r.model);
  traffic.riders.length=0;traffic.serial=0;
  spawnCommuter(3,36);traffic.serial++;
  spawnCommuter(1,59);traffic.serial++;
  traffic.next=6;
}

function commuterX(r){
  const local=r.at-game.courseOffset,home=HAZARD_LANES[r.lane];
  let blend=0;
  function avoid(items,offset){
    for(const o of items){
      if(o.x!==home)continue;
      const gap=Math.abs(o.at+offset-local);
      if(gap<10)blend=Math.max(blend,1-T.MathUtils.smoothstep(gap,3,10));
    }
  }
  avoid(obstacles,0);
  if(game.nextStage)avoid(game.nextStage.road.obstacles,STREET_LENGTH);
  return mix(home,HAZARD_LANES[r.lane^1],blend);
}

// Intersect both swept intervals at the same instant, including an entire pass between frames.
function crossedCommuter(z0,z1,x0,x1){
  let enter=0,leave=1;
  for(const [a,b,radius] of [[z0,z1,1.44],[x0,x1,.65]]){
    if(a===b){if(Math.abs(a)>radius)return false;continue}
    const t1=(-radius-a)/(b-a),t2=(radius-a)/(b-a);
    enter=Math.max(enter,Math.min(t1,t2));leave=Math.min(leave,Math.max(t1,t2));
  }
  return enter<=leave;
}

function stepTraffic(dt,previousDistance,previousX){
  const total=game.courseOffset+game.distance,load=congestion(total);
  const late=T.MathUtils.smoothstep(total,480,2100);
  traffic.next-=dt;
  if(traffic.next<=0){
    const n=traffic.serial++;
    const lane=(n%2?0:2)+Number(streetNoise(n+71)>.5);
    const cap=12+Math.floor(late*7);
    if(traffic.riders.length<cap)spawnCommuter(lane,total+70+streetNoise(n+37)*(16+late*12),total);
    traffic.next=(7.8-6.45*load)*(1-late*.33)*(.86+.28*streetNoise(n+19));
  }
  for(let i=traffic.riders.length-1;i>=0;i--){
    const r=traffic.riders[i],oldAt=r.at,oldX=r.x;
    r.at+=dt*r.speed;r.x=commuterX(r);
    if(r.at<total-19||r.at>total+116){
      scene.remove(r.model);traffic.riders.splice(i,1);continue;
    }
    if(dt>0)r.heading=Math.atan2((r.x-oldX)*r.direction,Math.abs(r.speed)*dt);
    r.spin-=dt*Math.abs(r.speed)/.315;
    if(!r.hit&&crossedCommuter(oldAt-previousDistance,r.at-total,oldX-previousX,r.x-game.x)){
      r.hit=true;
      if(game.hurt===0)damageBike('hitRider');
      if(game.mode==='over')return;
    }
  }
}

function drawTraffic(){
  for(const r of traffic.riders){
    const at=r.at-game.courseOffset,m=r.model;
    m.visible=at-game.distance<(mobileRendering?84:109);
    if(!m.visible)continue;
    m.position.set(coastCenter(at)+r.x,.025,-at);
    m.rotation.y=coastYaw(at)+(r.direction<0?PI:0)-r.heading;
    m.rotation.z=r.heading*.13;
    m.children[0].position.y=.013*Math.sin(r.spin*.65);
    m.children[1].rotation.x=m.children[2].rotation.x=r.spin;
  }
}
