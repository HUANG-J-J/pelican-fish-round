'use strict';
const T=THREE, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const TAU=Math.PI*2, PI=Math.PI, matCache=new Map(),geoCache=new Map();
const G=(key,fn)=>{if(!geoCache.has(key))geoCache.set(key,fn());return geoCache.get(key)};
// Characters are small on screen: ~60% of the authored segments keeps the silhouette and cuts triangles by ~60%.
const seg=(n,min=6)=>Math.max(min,Math.round(n*.6));
function material(color){if(!matCache.has(color))matCache.set(color,new T.MeshLambertMaterial({color,flatShading:true}));return matCache.get(color)}
function group(parent){const g=new T.Group();if(parent)parent.add(g);return g}
function mesh(parent,geo,color,x=0,y=0,z=0){const m=new T.Mesh(geo,typeof color==='object'?color:material(color));m.position.set(x,y,z);parent.add(m);return m}
function box(p,x,y,z,w,h,d,c){const m=mesh(p,G('box',()=>new T.BoxGeometry()),c,x,y,z);m.scale.set(w,h,d);return m}
function egg(p,x,y,z,w,h,d,c,n=12){n=seg(n);const m=mesh(p,G('egg'+n,()=>new T.SphereGeometry(1,n,Math.max(5,n/2))),c,x,y,z);m.scale.set(w,h,d);return m}
function cyl(p,x,y,z,rt,rb,h,c,n=12){n=seg(n);return mesh(p,G([rt,rb,h,n].join('/'),()=>new T.CylinderGeometry(rt,rb,h,n)),c,x,y,z)}
function rod(p,a,b,r,c,r2=r,n=8){const A=V(...a),B=V(...b),delta=B.clone().sub(A);const m=cyl(p,0,0,0,r2,r,delta.length(),c,n);m.position.copy(A).lerp(B,.5);m.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());return m}
function ring(p,x,y,z,r,tube,c,n=28,arc=TAU){n=seg(n,10);return mesh(p,G(['ring',r,tube,n,arc].join('/'),()=>new T.TorusGeometry(r,tube,5,n,arc)),c,x,y,z)}
function prism(p,outline,depth,color){const s=new T.Shape();outline.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();const m=mesh(p,new T.ExtrudeGeometry(s,{depth,bevelEnabled:false}),color);m.position.z=-depth/2;return m}
const bakedMaterial=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
const riderFinish=new T.MeshLambertMaterial({vertexColors:true});
function bake(src,finish=bakedMaterial){
  src.updateMatrixWorld(true);
  const origin=src.matrixWorld.clone().invert(), parts=[];
  let vertexCount=0, indexCount=0;
  src.traverse(part=>{
    if(!part.isMesh)return;
    parts.push(part);
    const geometry=part.geometry;
    vertexCount+=geometry.attributes.position.count;
    indexCount+=geometry.index?.count??geometry.attributes.position.count;
  });
  const positions=new Float32Array(vertexCount*3), normals=new Float32Array(vertexCount*3), colors=new Float32Array(vertexCount*3);
  const surface=finish.userData.surfaceAtlas?new Float32Array(vertexCount*3):null;
  const indices=vertexCount>65535?new Uint32Array(indexCount):new Uint16Array(indexCount);
  const local=new T.Matrix4(), normalMatrix=new T.Matrix3(), v=V(), n=V();
  let vertex=0, index=0;
  for(const part of parts){
    local.multiplyMatrices(origin,part.matrixWorld);
    normalMatrix.getNormalMatrix(local);
    const {position,normal,color:tint}=part.geometry.attributes, color=part.material.color;
    const source=part.geometry.index, count=source?.count??position.count;
    for(let i=0;i<count;i++)indices[index++]=vertex+(source?source.getX(i):i);
    for(let i=0;i<position.count;i++,vertex++){
      const offset=vertex*3;
      v.fromBufferAttribute(position,i).applyMatrix4(local).toArray(positions,offset);
      n.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix).toArray(normals,offset);
      if(surface&&part.userData.surface)writeArchitectureUV(surface,offset,part,v,n,i);
      colors[offset]=color.r*(tint?tint.getX(i):1);
      colors[offset+1]=color.g*(tint?tint.getY(i):1);
      colors[offset+2]=color.b*(tint?tint.getZ(i):1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(new T.BufferAttribute(indices,1));
  for(const [name,array] of [['position',positions],['normal',normals],['color',colors]])
    geo.setAttribute(name,new T.BufferAttribute(array,3));
  if(surface)geo.setAttribute('architectureUV',new T.BufferAttribute(surface,3));
  geo.computeBoundingSphere();
  return new T.Mesh(geo,finish);
}
function solid(parent,draw,finish){const raw=group();draw(raw);const m=bake(raw,finish);parent?.add(m);return m}
const C={white:0xfff0cf,light:0xfff9e2,shade:0xdedbbe,tail:0x415659,mint:0x35b7a9,teal:0x176567,deep:0x233e46,orange:0xf77945,gold:0xffb43f,rim:0xe3e0b8,metal:0x8ab0a8,red:0xe85847,tire:0x263e45};
function billSurface(p, sections) {
  const points=[], colors=[], faces=[], sides=20;
  for(const [z,width,center,top,bottom,baseColor] of sections){
    const color=new T.Color(baseColor);
    for(let i=0;i<sides;i++){
      const angle=i*TAU/sides, sine=Math.sin(angle);
      const shade=.84+.16*(sine+1)/2;
      points.push(width*Math.cos(angle),center+sine*(sine>=0?top:bottom),z);
      colors.push(color.r*shade,color.g*shade,color.b*shade);
    }
  }
  for(let ringIndex=0;ringIndex<sections.length-1;ringIndex++)for(let i=0;i<sides;i++){
    const a=ringIndex*sides+i,b=a+sides,c=ringIndex*sides+(i+1)%sides,d=c+sides;
    faces.push(a,b,c,c,b,d);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  mesh(p,geometry,0xffffff);
}
function pelicanBill(p){
  billSurface(p,[
    [-.23,.138,.016,.029,.090,0xd9853e],[-.45,.265,.008,.032,.232,0xe7903f],
    [-.72,.292,.002,.024,.307,0xef9d48],[-1.01,.261,.008,.027,.274,0xf1ab51],
    [-1.27,.158,.019,.022,.141,0xf2b055],[-1.48,.014,.021,.012,.020,0xcf7d39]
  ]);
  billSurface(p,[
    [-.23,.151,.074,.094,.024,0xf5bb62],[-.44,.267,.064,.113,.027,0xffce71],
    [-.74,.302,.056,.103,.027,0xffd883],[-1.04,.261,.059,.082,.028,0xffdd91],
    [-1.31,.133,.060,.055,.025,0xf9cb72],[-1.49,.010,.041,.014,.022,0xea9a47]
  ]);
  for(const side of [-1,1]){
    egg(p,side*.205,.106,-.389,.019,.021,.048,0x9b612d,14);
    const seam=[[-.43,.25],[-.72,.288],[-1.01,.257],[-1.27,.158],[-1.46,.025]];
    for(let i=1;i<seam.length;i++){
      const [za,xa]=seam[i-1],[zb,xb]=seam[i];rod(p,[side*xa,.041,za],[side*xb,.039,zb],.013,0xa76835,.012,8);
    }
  }
}
function featherShape(p,x,y,z,w,h,length,color){
  const geo=G('taperedFeather',()=>{
    const shape=new T.SphereGeometry(1,10,7),pos=shape.attributes.position;
    for(let i=0;i<pos.count;i++){
      const z=pos.getZ(i),taper=1-z*.39;
      pos.setXYZ(i,pos.getX(i)*taper,pos.getY(i)*taper,z);
    }
    shape.computeVertexNormals();return shape;
  });
  const feather=mesh(p,geo,color,x,y,z);
  feather.scale.set(w,h,length);
  return feather;
}
const bird={body:0xfff0cf, head:0xfff9e2, wing:0xe4dcc6, feather:[0xf5ebd3,0xdae0d4,0x617c80], coverts:[0xfff5df,0xf1e7d1],tail:0x496268,eyeRing:0xd5b482,iris:0x435d62,
    cap:0x35b7a9, brim:0x176567, trim:0xffd382, scarf:0xe85847, leg:0xe69c38, foot:0xfbb141, neck:1, bodyWidth:1};
const ride={bodyY:1.37,radius:.50,grip:.44,gripY:1.29,gripZ:-.66};
function makeRider(){
 const root=group(),chassis=group(root),body=group(root),neck=group(body),head=group(neck),wheels=[],legs=[],arms=[];
 let steeringFork,brakeLamp;
 steeringFork=group(chassis);
 steeringFork.position.set(0,1.10,-.69);
 solid(chassis,p=>{
   for(const side of [-1,1]){let x=.13*side;
     rod(p,[x,.5,.90],[x*.65,1.03,.16],.044,C.orange);rod(p,[x,.5,.90],[x*.65,.54,-.08],.046,C.orange);
   }
   rod(p,[0,.55,-.08],[0,1.04,.16],.066,C.orange);rod(p,[0,.55,-.08],[0,1.04,-.67],.083,C.orange);
   rod(p,[0,1.02,.16],[0,1.04,-.67],.061,C.orange);rod(p,[0,1.04,.16],[0,1.21,.23],.041,C.metal);
   egg(p,0,1.215,.22,.24,.075,.30,C.deep);
   egg(p,0,1.248,.22,.219,.052,.284,0x57463d,18);
   box(p,0,1.01,.98,.23,.08,.15,C.deep);
   // The rear rack and chain guard read clearly from the chase camera.
   box(p,0,1.09,.87,.31,.055,.53,C.mint);for(const side of [-1,1])rod(p,[side*.12,.51,.9],[side*.12,1.09,1.04],.018,C.metal);
   egg(p,.105,.565,.34,.042,.115,.49,C.teal);
   ring(p,0,.50,.90,.524,.026,0x357b7d,38,PI*.87).rotation.set(0,PI/2,PI*.064);
 });
 solid(steeringFork,p=>{
   rod(p,[0,-.10,.03],[0,.14,-.03],.05,C.teal);
   egg(p,0,.02,-.11,.11,.10,.1,0xffdf8d);
   ring(p,0,-.60,-.21,.524,.026,0x357b7d,38,PI*.87).rotation.set(0,PI/2,PI*.064);
   for(const side of [-1,1]){
     const x=side*.13;
     rod(p,[x,-.59,-.21],[x*.55,-.06,.02],.041,C.mint);
     rod(p,[x,.04,0],[side*.38,.18,.03],.035,C.metal);
     rod(p,[side*.33,.18,.03],[side*.49,.19,.05],.045,C.deep);
     rod(p,[side*.095,-.41,.01],[side*.120,-.19,.25],.009,0xffc889);
     cyl(p,side*.25,.20,.04,.048,.048,.023,0xb6ccbc,14).rotation.z=PI/2;
   }
 });
 const lampFinish=new T.MeshLambertMaterial({color:C.red,emissive:0xff3b22,emissiveIntensity:.12});
 brakeLamp=egg(chassis,0,1.04,1.01,.15,.09,.075,lampFinish);
 for(const z of [.90,-.90]){
   const front=z<0;
   const w=group(front?steeringFork:chassis);
   w.position.set(0,front?-.60:.50,front?-.21:z);
   wheels.push(w);
   solid(w,p=>{ring(p,0,0,0,.433,.066,C.tire,48).rotation.y=PI/2;ring(p,0,0,0,.397,.030,C.rim,44).rotation.y=PI/2;
     for(const side of [-1,1])ring(p,side*.043,0,0,.438,.009,0xa58260,44).rotation.y=PI/2;
     for(let i=0;i<16;i++){const a=i*TAU/16;rod(p,[.038*(i%2?1:-1),0,0],[0,.395*Math.cos(a),.395*Math.sin(a)],.007,C.metal,undefined,6)}
     rod(p,[-.105,0,0],[.105,0,0],.053,C.deep);box(p,.015,.31,.14,.03,.063,.115,0xf4ad43)
   })
 }
 body.position.set(0,ride.bodyY,.05);
 solid(body,p=>{
   egg(p,0,.29,.15,.51*bird.bodyWidth,.48,.78,bird.body,28);
   for(const s of [-1,1]){
     const wing=egg(p,s*.387,.33,.17,.192,.33,.59,bird.wing,24);wing.rotation.x=.19;
     for(let i=0;i<5;i++){
       const f=featherShape(p,s*(.455+i*.019),.34-i*.057,.37+i*.043,.111,.070,.29+i*.025,bird.feather[Math.min(2,Math.floor(i*.62))]);
       f.rotation.x=.15+i*.039;f.rotation.y=s*(.065+i*.026);
     }
     for(let i=0;i<4;i++){
       const covert=featherShape(p,s*(.530+i*.006),.45-i*.062,.23+i*.040,.058,.061,.235-i*.022,bird.coverts[i%2]);
       covert.rotation.x=.11;covert.rotation.y=s*.13;
     }
   }
   for(let i=-2;i<=2;i++){
     const length=.33-Math.abs(i)*.037;
     const feather=featherShape(p,i*.087,.275,.69+length*.42,.094,.055,length,i%2===0?bird.tail:bird.feather[2]);
     feather.rotation.x=-.14;feather.rotation.y=i*.105;
   }
 });
 neck.position.set(0,.34,-.34);
 solid(neck,p=>{
   egg(p,0,.38*bird.neck,-.04,.225,.51*bird.neck,.235,bird.head,24).rotation.x=-.14;
   egg(p,0,.12,.02,.267,.15,.27,bird.scarf,24);
   const scarf=egg(p,.22,.065,.25,.085,.09,.30,bird.scarf);scarf.rotation.x=.30;
   for(const s of [-1,1]){const flap=egg(p,s*.15,.05,.30+s*.06,.095,.052,.34,bird.scarf);flap.rotation.y=s*.29;flap.rotation.x=.20}
 });
 head.position.set(0,.86*bird.neck,-.12);
 solid(head,p=>{
   egg(p,0,0,0,.36,.36,.40,bird.head,28);
   pelicanBill(p);
   for(const s of [-1,1]){
     egg(p,s*.327,.050,-.17,.065,.074,.073,bird.eyeRing,20);
     egg(p,s*.371,.052,-.182,.038,.054,.055,bird.iris,20);
     egg(p,s*.4,.051,-.195,.015,.041,.035,0x15272b,16);
     egg(p,s*.412,.07,-.208,.012,.014,.013,0xfffcf1,12);
   }
   const cap=mesh(p,G('helmet',()=>new T.SphereGeometry(1,20,9,0,TAU,0,1.51)),bird.cap,0,.07,.02);cap.scale.set(.38,.312,.411);
   egg(p,0,.133,-.264,.331,.044,.199,bird.brim,24);
   for(const x of [-.17,-.09,.09,.17]){let y=.376-Math.abs(x)*.30;egg(p,x,y,.018,.021,.012,.125,bird.brim,16)}
   for(let i=0;i<8;i++){const a=-1.13+i*.30,b=a+.30;rod(p,[0,.071+.329*Math.cos(a),.02+.415*Math.sin(a)],[0,.071+.329*Math.cos(b),.02+.415*Math.sin(b)],.022,bird.trim,undefined,6)}
   box(p,0,.17,.389,.19,.066,.023,bird.trim)
 });
 for(const side of [-1,1]){
   const a=cyl(root,0,0,0,.058,.077,1,bird.leg,7),b=cyl(root,0,0,0,.045,.052,1,bird.foot,7);
   const foot=solid(root,p=>{egg(p,0,0,-.03,.106,.046,.19,bird.foot);for(const dx of [-.055,.055])egg(p,dx,-.004,-.15,.056,.034,.10,bird.foot);box(p,0,-.058,-.06,.22,.047,.15,C.deep)});
   legs.push({side,a,b,foot});
   const arm=cyl(root,0,0,0,.069,.096,1,bird.wing,8);
   const tip=egg(root,0,0,0,.091,.080,.145,bird.feather[0],10);
   arms.push({side,arm,tip});
 }
 root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false;if(o.material===bakedMaterial)o.material=riderFinish}});
 return {root,body,neck,head,wheels,legs,arms,steeringFork,brakeLamp}
}
const upVector=V(0,1,0),diff=V();
function joint(m,a,b){diff.subVectors(b,a);m.position.copy(a).lerp(b,.5);m.scale.y=diff.length();m.quaternion.setFromUnitVectors(upVector,diff.normalize())}
const hip=V(),knee=V(),foot=V(),shoulder=V(),grip=V();
function pose(r,t,steer,idle,brake){
 const ped=idle?.84:t, bob=idle?Math.sin(t*1.8)*.024:Math.sin(ped*2)*.013;
 r.body.position.set(0,ride.bodyY+bob,.05+brake*.056);
 r.body.rotation.set(brake*.12,-steer*.063,-steer*.076);
 r.head.rotation.x=brake*.05;
 r.head.rotation.y=idle?-.13+Math.sin(t*.95)*.16:-steer*.26;
 r.root.rotation.z=-steer*.23;r.root.rotation.y=-steer*.19;
 r.steeringFork.rotation.y=-steer*.44;
 r.brakeLamp.material.emissiveIntensity=.12+brake*1.32;
 for(const w of r.wheels)w.rotation.x=-ped/(.66*ride.radius);
 for(const l of r.legs){
   const phase=-ped+(l.side<0?PI:0), x=l.side*.235, cos=Math.cos(phase), sin=Math.sin(phase);
   hip.set(x,ride.bodyY+.09+bob,.15);
   foot.set(x,.60+cos*.21,-.09+sin*.21);
   knee.set(x*1.12,1.03+cos*.11,-.18+sin*.12);
   joint(l.a,hip,knee);joint(l.b,knee,foot);l.foot.position.copy(foot);
   l.foot.rotation.set(sin*.14,0,0);
 }
 for(const a of r.arms){
   shoulder.set(a.side*.345,.31,.015).applyEuler(r.body.rotation).add(r.body.position);
   grip.set(a.side*ride.grip,ride.gripY,ride.gripZ);
   grip.sub(r.steeringFork.position).applyEuler(r.steeringFork.rotation).add(r.steeringFork.position);
   joint(a.arm,shoulder,grip);a.tip.position.copy(grip);
 }
}
function fishModel(){
 return solid(null,p=>{
   egg(p,0,0,0,.32,.16,.105,0xffca47,10);
   prism(p,[[-.23,0],[-.46,.15],[-.46,-.15]],.12,0xffa92c);
   for(const z of [-.086,.086])egg(p,.17,.027,z,.031,.035,.019,C.deep,8);
 });
}
