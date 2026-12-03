// The junction guides and street art repeat. Obstacle placement uses the absolute block number.
const ROAD_DETOURS=[
  {stage:2,rows:[[54,2],[70,3],[86,2]]},
  {stage:5,rows:[[126,1],[142,0],[158,1]]}
];

const TRAFFIC_PROPS={
  cone:{width:1.00,depth:.96,draw(p){
    box(p,0,.064,0,1,.128,.96,0x3b5559);
    cyl(p,0,.57,0,.085,.37,.97,0xf8763a,16);
    cyl(p,0,.40,0,.245,.298,.18,0xffead0,16);
    cyl(p,0,.70,0,.156,.210,.16,0xffead0,16);
  }},
  crate:{width:1.28,depth:1.13,draw(p){
    box(p,0,.49,0,1.22,.98,1.09,0x8f6247);
    for(const h of [.18,.49,.78]){
      box(p,0,h,0,1.27,.267,1.12,0xc18a5e);
      for(const side of [-1,1])box(p,side*.548,h,0,.14,.282,1.13,0xeeba7e);
    }
    box(p,0,.49,.585,.105,1.20,.049,0x996248).rotation.z=.72;
  }},
  barrel:{width:1.02,depth:1.02,draw(p){
    cyl(p,0,.52,0,.485,.485,1.04,0x35808b,18);
    cyl(p,0,.99,0,.428,.445,.095,0xabc2ab,18);
    for(const h of [.13,.48,.87])cyl(p,0,h,0,.508,.508,.075,0x315f63,18);
    box(p,0,.63,.493,.37,.22,.028,0xe2d79b);
    box(p,0,.63,.51,.20,.095,.030,0x526b69).rotation.z=.45;
  }},
  bollard:{width:.68,depth:.69,draw(p){
    cyl(p,0,.07,0,.32,.34,.14,0x596668,14);
    cyl(p,0,.61,0,.21,.22,1.09,0xeab54d,14);
    for(const h of [.37,.71])cyl(p,0,h,0,.216,.216,.15,0x3a5052,14);
    egg(p,0,1.155,0,.205,.10,.205,0xf2c15a,14);
  }},
  pallet:{width:1.48,depth:1.28,draw(p){
    for(const x of [-.56,0,.56])box(p,x,.095,0,.19,.19,1.24,0x94664e);
    for(const y of [.22,.42,.59]){
      for(const z of [-.49,-.16,.16,.49])box(p,0,y,z,1.48,.13,.253,y===.59?0xe0ae73:0xb48457);
    }
    for(const x of [-.41,.41])box(p,x,.668,0,.083,.033,1.28,0x687a6e);
  }},
  cart:{width:1.58,depth:1.39,draw(p){
    for(const side of [-1,1]){
      const w=cyl(p,side*.63,.31,.22,.30,.30,.10,0x324e56,16);w.rotation.z=PI/2;
      const hub=cyl(p,side*.694,.31,.22,.12,.12,.055,0xd3b692,12);hub.rotation.z=PI/2;
      rod(p,[side*.49,.42,-.35],[side*.62,.94,-.67],.043,0xd7b493);
      box(p,side*.53,.65,.04,.095,.36,1.03,0x568e85);
    }
    box(p,0,.48,.02,1.10,.14,1.07,0x376c6d);
    box(p,0,.68,.535,1.15,.32,.087,0x79ada0);
    box(p,0,.55,.647,.45,.092,.031,0xf6c572);
  }},
  net:{width:1.50,depth:1.36,draw(p){
    egg(p,0,.32,0,.72,.35,.62,0x668b72,16);
    for(const y of [.16,.29,.42]){
      const strand=ring(p,0,y,0,.55-y*.21,.039,0xaac689,18);
      strand.rotation.x=PI/2;
    }
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      egg(p,Math.cos(a)*.56,.38,Math.sin(a)*.51,.13,.10,.12,0xf2c790,10);
    }
  }},
  barrier:{width:1.96,depth:.68,draw(p){
    for(const x of [-.77,.77]){
      box(p,x,.069,0,.32,.138,.68,0x3e6063);
      box(p,x,.415,0,.102,.71,.108,0x785d4d);
    }
    box(p,0,.67,0,1.96,.32,.125,0xdc714a);
    for(const x of [-.72,-.36,0,.36,.72])box(p,x,.67,.070,.15,.32,.026,0xffe5bb).rotation.z=.39;
    box(p,0,.48,0,1.91,.08,.11,0xa35440);
  }},
  float:{width:1.55,depth:1.02,draw(p){
    box(p,0,.095,0,1.55,.19,1.02,0x577974);
    for(const x of [-.55,.55])box(p,x,.50,0,.10,1.0,.15,0x55706b);
    ring(p,0,.76,.10,.46,.123,0xd56850,24);
    for(let i=0;i<4;i++){
      const a=(i+.5)*PI*.5;
      const band=ring(p,0,.76,.103,.462,.128,0xffebbd,7,.22);
      band.rotation.z=a;
    }
  }},
  pothole:{width:1.57,depth:1.06,draw(p){
    const cut=prism(p,[[-.77,-.13],[-.61,-.47],[.16,-.53],[.71,-.36],[.78,.17],[.45,.52],[-.41,.44]],.008,0x3f5357);
    cut.rotation.x=-PI/2;cut.position.y=.016;
    for(const [x,z,angle] of [[-.66,.26,.22],[.49,-.33,-.29],[-.12,.43,.02],[.36,.37,-.13]]){
      const stone=box(p,x,.039,z,.29,.065,.16,0xa5ac9b);stone.rotation.y=angle;
    }
    box(p,0,.029,.51,1.16,.025,.074,0xeac37e);
  }}
};

const roadMeshes=new Map();
function roadModel(scene,type,x,at){
  const spec=TRAFFIC_PROPS[type];
  if(!roadMeshes.has(type))roadMeshes.set(type,solid(null,spec.draw));
  const model=roadMeshes.get(type).clone();
  model.position.set(x+coastCenter(at),.024,-at);
  model.rotation.y=coastYaw(at);
  model.castShadow=type!=='pothole';model.receiveShadow=true;
  scene.add(model);
  return {at,x,type,model,halfWidth:spec.width*.5+.27,halfDepth:spec.depth*.5+.53,used:false};
}

function roadPlan(block,supplies){
  const zones=ROAD_DETOURS.filter(zone=>zone.stage<=block);
  const hazards=zones.flatMap(zone=>zone.rows.map(([at,open])=>[at,HAZARD_LANES[open^1],'barrier']));
  const kinds=Object.keys(TRAFFIC_PROPS).slice(0,Math.min(10,4+2*block));
  const count=Math.min(13,3+block);
  const candidates=[26,40,54,70,86,110,126,142,158,171,191,205,220]
    .map(at=>at+.9*(streetNoise(at+block*13)-.5))
    .filter(at=>supplies.every(s=>Math.abs(s-at)>5))
    .sort((a,b)=>streetNoise(a+block*19)-streetNoise(b+block*19));
  for(const at of candidates){
    if(hazards.length>=count)break;
    if(hazards.some(([existing])=>Math.abs(existing-at)<12))continue;
    const n=hazards.length,lane=Math.floor(streetNoise(at+block*7)*4);
    hazards.push([at,HAZARD_LANES[lane],kinds[(n+block)%kinds.length]]);
  }
  hazards.sort((a,b)=>a[0]-b[0]);
  return {hazards,zones};
}

const detourMeshes=new Map();
function detourModel(scene,zone){
  let prototype=detourMeshes.get(zone);
  if(!prototype){
    prototype=makeDetour(zone);
    detourMeshes.set(zone,prototype);
  }
  const model=prototype.clone();
  scene.add(model);
  return {model,start:zone.rows[0][0],end:zone.rows.at(-1)[0]};
}
function makeDetour(zone){
  const guide=solid(null,p=>{
    let previous;
    for(const [at,open] of zone.rows){
      const x=HAZARD_LANES[open], z=-at;
      const arrow=prism(p,[[-.16,0],[.16,0],[.16,.63],[.56,.63],[0,1.39],[-.56,.63],[-.16,.63]],.012,0x9dd6ae);
      arrow.rotation.x=-PI/2;arrow.position.set(x,.030,z+3.65);
      for(const offset of [-.67,.67])box(p,x+offset,.027,z+.34,.082,.018,3.2,0xf2d296);
      if(previous){
        const dx=x-previous.x,dz=z-previous.z;
        const distance=Math.hypot(dx,dz),heading=Math.atan2(dx,dz);
        for(const fraction of [.24,.49,.73]){
          const mark=box(p,previous.x+dx*fraction,.028,previous.z+dz*fraction,.12,.017,distance*.135,0x81b79e);
          mark.rotation.y=heading;
        }
      }
      previous={x,z};
    }
  });
  bendRoadMesh(guide);
  return guide;
}
