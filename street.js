const ROAD_WIDTH = 8.2;
const STREET_LENGTH = 240;
const LANE_WIDTH = ROAD_WIDTH/4;
const HAZARD_LANES = [-1.5,-.5,.5,1.5].map(lane=>lane*LANE_WIDTH);
const CELL_LENGTH = 24;
const COAST_RATE = TAU/STREET_LENGTH;
const COAST_WIDE = 5.8;
const COAST_TIGHT = 1.28;
const COAST_PHASE = -.72;
const COAST_BIAS = -COAST_TIGHT*Math.sin(COAST_PHASE);
const QUAY_WIDTH = 2.08;
const SEA_EDGE = -(ROAD_WIDTH*.5+QUAY_WIDTH);
const STREET_COLOR = {
  curb:0xdac1a8, curbLight:0xf7dcc0, foundation:0x9d7868, trim:0xffe4af,
  leaf:0x69966c, darkLeaf:0x3e765f, lamp:0x315960, wood:0x966953,
  glass:0x528286, paleGlass:0x95bab0, water:0x679ba1, warm:0xf8c38d
};

function streetNoise(i){const n=Math.sin(i*127.31+.37)*43758.5453;return n-Math.floor(n)}

function coastCenter(at){
  const angle=at*COAST_RATE;
  return COAST_BIAS+COAST_WIDE*Math.sin(2*angle)+COAST_TIGHT*Math.sin(4*angle+COAST_PHASE);
}

function coastSlope(at){
  const angle=at*COAST_RATE;
  return COAST_RATE*(2*COAST_WIDE*Math.cos(2*angle)+4*COAST_TIGHT*Math.cos(4*angle+COAST_PHASE));
}

function coastYaw(at){return -Math.atan(coastSlope(at))}

function bendRoadMesh(model){
  const geometry=model.geometry;
  const {position,normal}=geometry.attributes;
  const nz=V();
  for(let i=0;i<position.count;i++){
    const at=-(position.getZ(i)+model.position.z);
    position.setX(i,position.getX(i)+coastCenter(at));
    nz.fromBufferAttribute(normal,i);
    nz.z+=coastSlope(at)*nz.x;
    nz.normalize();
    normal.setXYZ(i,nz.x,nz.y,nz.z);
  }
  position.needsUpdate=normal.needsUpdate=true;
  geometry.computeBoundingSphere();
}

function paintedStone(mobile){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.scale(2,2);
  ctx.fillStyle='#8a9b9e';ctx.fillRect(0,0,256,256);
  const colors=['#95a5a7','#9ba9aa','#99a9a9','#a3adab','#8e9fa1','#9ba7aa'];
  for(let row=0;row<12;row++)for(let col=-1;col<8;col++){
    const x=col*32+row%2*16;
    const y=row*21.333;
    ctx.fillStyle=colors[Math.floor(streetNoise(row*21+col+101)*colors.length)];
    ctx.beginPath();ctx.roundRect(x+.55,y+.55,30.9,20.25,2);ctx.fill();
  }
  for(let j=0;j<2100;j++){
    ctx.fillStyle=j%3?'#e6e4cd1a':'#395e6540';
    ctx.fillRect(streetNoise(j*2+51)*256,streetNoise(j*2+53)*256,1+j%2,1);
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.repeat.set(2.5,6);texture.anisotropy=mobile?2:8;
  return new T.MeshStandardMaterial({map:texture,roughness:1});
}

const storefrontSigns=new Map();
function signMaterial(name){
  if(storefrontSigns.has(name))return storefrontSigns.get(name);
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=96;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#294e53';ctx.fillRect(0,0,256,96);
  ctx.strokeStyle='#edbd81';ctx.lineWidth=5;ctx.strokeRect(7,7,242,82);
  ctx.fillStyle='#fff0bd';ctx.font='bold 43px "Microsoft YaHei", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(name,128,49,205);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshStandardMaterial({map:texture,roughness:.9});storefrontSigns.set(name,mat);return mat;
}

function flowerBox(p,x,y,z,seed){
  box(p,x,y,z,.88,.20,.27,0xa96457);
  box(p,x,y+.10,z,.94,.055,.29,0xc88968);
  for(let i=0;i<6;i++){
    const xx=x-.36+i*.145;
    const bloom=.14+streetNoise(seed+i)*.15;
    egg(p,xx,y+.15,z,.11,.12,.13,i%2?STREET_COLOR.leaf:STREET_COLOR.darkLeaf,9);
    egg(p,xx,y+bloom+.09,z+.026,.082,.084,.069,[0xdf776e,0xf6b75d,0xf5d5a2,0xe8a7a3][(i+seed)%4],10);
  }
}

function awning(p,x,y,width,tint){
  const sections=11;
  const step=width/sections;
  const canopy=[[-.014,.025],[.20,-.040],[.46,-.147],[.69,-.254],[.846,-.291]];
  for(let k=0;k<sections;k++){
    const xx=x-width/2+step*(k+.5);
    const cloth=k%2?0xffeabd:tint;
    for(let s=0;s<canopy.length-1;s++){
      const [z0,y0]=canopy[s],[z1,y1]=canopy[s+1];
      const fold=box(p,xx,y+(y0+y1)/2,(z0+z1)/2,step+.003,.025,Math.hypot(z1-z0,y1-y0)+.013,cloth);
      fold.rotation.x=-Math.atan2(y1-y0,z1-z0);
    }
    const edge=prism(p,[[-step*.49,.029],[-step*.49,-.073],[-step*.31,-.113],[0,-.136],[step*.31,-.113],[step*.49,-.073],[step*.49,.029]],.028,cloth);
    edge.position.set(xx,y-.319,.843);
  }
  for(const side of [-1,1])rod(p,[x+side*(width*.48),y-.42,.80],[x+side*(width*.48),y-.67,.05],.03,STREET_COLOR.wood);
}

function streetTree(p,x,distance,seed,mobile){
  const z=-distance;
  const height=2.60+streetNoise(seed+1)*1.25;
  const colors=[0x426745,0x5e8955,0x73995b,0x90ad61,0x9bb369];
  const bend=streetNoise(seed+5)*.54-.27,trunk=0x876a50;
  rod(p,[x,0,z],[x+bend,height*.6,z+.09],.20,trunk,.112,9);
  rod(p,[x+bend,height*.6,z+.09],[x-bend*.3,height,z-.12],.112,trunk,.052,9);
  egg(p,x-.08,height*.92,z,.77,.71,.76,colors[0],12);
  for(let branch=0;branch<6;branch++){
    const angle=branch*2.39996+seed,reach=.75+streetNoise(branch+seed)*.40;
    const xx=x+Math.cos(angle)*reach,zz=z+Math.sin(angle)*reach;
    const yy=height*(.89+streetNoise(branch+seed*2)*.24);
    rod(p,[x+bend,height*.62,z],[xx,yy,zz],.060,trunk,.019,7);
    const clusters=mobile?3:4;
    for(let leaf=0;leaf<clusters;leaf++){
      const spin=angle+leaf*1.9,r=.22+streetNoise(leaf+branch*7)*.29;
      const pack=egg(p,xx+Math.sin(spin)*r,yy+leaf*.13,zz+Math.cos(spin)*r,
        .40+r*.19,.26+r*.24,.43,colors[1+(leaf+branch)%4],mobile?8:10);
      pack.rotation.z=Math.sin(spin)*.31;
    }
  }
  const rim=.86;
  box(p,x,.049,z,1.06,.094,1.09,0xc2b599);
  box(p,x,.101,z,rim,.019,rim,0x8e795f);
  for(let i=-2;i<=2;i++)box(p,x+i*.146,.115,z,.038,.012,.80,0x796e5a);
}

function streetLamp(p,x,distance){
  const z=-distance;
  cyl(p,x,.19,z,.14,.19,.38,STREET_COLOR.lamp,9);
  cyl(p,x,1.56,z,.048,.073,2.75,STREET_COLOR.lamp,8);
  rod(p,[x,2.84,z],[x-Math.sign(x)*.32,3.12,z],.046,STREET_COLOR.lamp);
  const lightX=x-Math.sign(x)*.35;
  cyl(p,lightX,3.07,z,.12,.17,.34,0xffcf78,8);
  cyl(p,lightX,3.26,z,.045,.20,.18,STREET_COLOR.lamp,8);
  for(const offset of [-.105,.105])rod(p,[lightX+offset,2.91,z],[lightX+offset*.75,3.21,z],.026,STREET_COLOR.lamp);
}

function bench(p,x,distance){
  const z=-distance;
  for(const offset of [-.56,.56]){
    box(p,x,.27,z+offset,.37,.43,.061,STREET_COLOR.lamp);
    const back=x+Math.sign(x)*.253;
    rod(p,[back,.40,z+offset],[back,.94,z+offset],.028,STREET_COLOR.lamp);
    rod(p,[x-.13,.67,z+offset],[back,.71,z+offset],.028,STREET_COLOR.lamp);
  }
  for(let i=0;i<3;i++)box(p,x-.16+i*.16,.52,z,.14,.077,1.38,0xb47858);
  for(let i=0;i<2;i++)box(p,x+Math.sign(x)*.22,.76+i*.15,z,.073,.115,1.38,0xb47858);
}

function cratesOnQuay(p,x,distance,seed){
  const z=-distance;
  for(let k=0;k<2;k++){
    const zz=z+k*.76;
    box(p,x,.25,zz,.73,.50,.69,0xbc825d);
    box(p,x,.25,zz+.354,.63,.07,.025,0xe3ae81);
    for(const sign of [-1,1])box(p,x+sign*.30,.26,zz+.357,.085,.49,.035,0x94654d);
    if(k===1){const crate=box(p,x,.65,zz,.57,.30,.51,0xc79469);crate.rotation.y=seed%2?.12:-.10}
  }
}

function flagsOverRoad(p,distance,seed){
  const z=-distance;
  const height=x=>4.55+x*x*.031;
  for(const side of [-1,1])rod(p,[side*5.42,0,z],[side*5.42,height(5.42),z],.061,STREET_COLOR.lamp);
  const colors=[0xd77d70,0xebbc79,0x62a8a3,0xead5aa];
  for(let i=0;i<19;i++){
    const x=-5.42+i*.57;
    rod(p,[x,height(x),z],[x+.57,height(x+.57),z],.018,0x6b8173);
    const flag=prism(p,[[0,0],[.41,0],[.25,-.34]],.018,colors[(i+seed)%colors.length]);
    flag.position.set(x+.10,height(x+.10)-.025,z);flag.rotation.y=(i%3-1)*.19;
  }
}

function sailOnWater(p,x,z,seed){
  const boat=group(p);boat.position.set(x,-.65,z);boat.rotation.y=(streetNoise(seed)-.46)*1.24;
  egg(boat,0,.08,0,.49,.23,1.47,0xad735b,12);
  egg(boat,0,.24,0,.44,.076,1.29,0xf0ce95,12);
  rod(boat,[0,.18,.16],[0,2.74,.16],.031,STREET_COLOR.wood);
  const sail=prism(boat,[[0,.24],[0,2.21],[.89,.29]],.029,[0xf8e5ad,0xeaa784,0xa9d0bb][seed%3]);
  sail.position.set(.024,.27,.17);sail.rotation.y=-.24;
}

function seabedTexture(){
  const tile=document.createElement('canvas');tile.width=tile.height=512;
  const ctx=tile.getContext('2d');
  const depth=ctx.createLinearGradient(0,0,512,0);
  for(const [at,color] of [[0,'#99d7ba'],[.09,'#68cdb0'],[.24,'#39ad9d'],[.59,'#24848b'],[1,'#21596d']]){
    depth.addColorStop(at,color);
  }
  ctx.fillStyle=depth;ctx.fillRect(0,0,512,512);
  for(let i=0;i<90;i++){
    const x=10+Math.pow(streetNoise(i+177),1.58)*475;
    const y=streetNoise(i+621)*512;
    const radius=5+streetNoise(i+203)*25;
    const rock=ctx.createRadialGradient(x-radius*.26,y-radius*.27,1,x,y,radius*1.18);
    rock.addColorStop(0,i%3?'#d1d8a960':'#e5dfad71');
    rock.addColorStop(.64,i%3?'#4a82736b':'#6e9d8183');
    rock.addColorStop(1,'#13586a00');
    ctx.fillStyle=rock;ctx.beginPath();ctx.ellipse(x,y,radius*1.17,radius*.74,i*.79,0,TAU);ctx.fill();
  }
  for(let i=0;i<1350;i++){
    const x=streetNoise(i+809)*512;
    ctx.fillStyle=i%4?'#d2ffc821':'#2f737438';
    ctx.fillRect(x,512*streetNoise(i+392),1+i%3,1+i%2);
  }
  ctx.lineWidth=1.4;
  for(let i=0;i<158;i++){
    const x=4+Math.pow(streetNoise(i+971),1.65)*500,y=streetNoise(i+812)*512;
    const length=3+streetNoise(i+481)*19;
    ctx.strokeStyle=i%4?'#c9ffe535':'#efffd363';
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+length*.55,y-3,x+length,y-1);ctx.stroke();
  }
  const texture=new T.CanvasTexture(tile);
  texture.colorSpace=T.SRGBColorSpace;texture.wrapT=T.RepeatWrapping;
  return texture;
}

function atmosphere(scene,mobile){
  const sky=new T.Mesh(new T.SphereGeometry(155,40,20),new T.ShaderMaterial({
    uniforms:{zenith:{value:new T.Color(0x83c7ce)},horizon:{value:new T.Color(0xffdcb1)},sun:{value:V(-.48,.34,-.81).normalize()}},
    side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}',
    fragmentShader:'varying vec3 v;uniform vec3 zenith,horizon,sun;void main(){vec3 d=normalize(v);vec3 c=mix(horizon,zenith,smoothstep(-.09,.67,d.y));float dotSun=dot(d,sun);c=mix(c,vec3(1.,.91,.63),smoothstep(.994,.995,dotSun));c+=vec3(.10,.073,.030)*pow(max(0.,dotSun),55.);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'
  }));sky.renderOrder=20;scene.add(sky);
  const water=new T.Mesh(new T.PlaneGeometry(215,1000),new T.ShaderMaterial({
    uniforms:{time:{value:0},courseOffset:{value:0},details:{value:mobile?0:1},shoreX:{value:SEA_EDGE},
      waterTint:{value:new T.Color(0xc6e3bd)},seabed:{value:seabedTexture()}},
    vertexShader:'varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}',
    fragmentShader:`varying vec3 v;
      uniform float time,courseOffset,details,shoreX;
      uniform vec3 waterTint;
      uniform sampler2D seabed;
      void main(){
        vec2 p=v.xz;
        float angle=-v.z*${COAST_RATE.toPrecision(12)};
        float bend=${COAST_BIAS.toFixed(9)}+${COAST_WIDE.toFixed(3)}*sin(angle*2.)
          +${COAST_TIGHT.toFixed(3)}*sin(angle*4.+(${COAST_PHASE.toFixed(3)}));
        p.y-=courseOffset;
        float edge=shoreX+bend;
        if(p.x>edge+.17)discard;
        float depth=max(0.,edge-p.x);
        float first=sin(p.y*.75 + p.x*.34 + time*.94);
        float second=sin(p.y*.27 - p.x*1.4 - time*.67);
        vec2 uv=vec2(depth/43.,p.y/46.)+vec2(first*.005,second*.005);
        vec3 c=mix(texture2D(seabed,uv).rgb,waterTint,.21);
        float shallows=1.-smoothstep(1.,31.,depth);
        c+=vec3(.043,.095,.087)*shallows*(first*.42+second*.39);
        float surf=1.-smoothstep(.035,.28,abs(depth-(.16+first*.09)));
        c=mix(c,vec3(.61,.87,.73),surf*(.16+.47*smoothstep(-.22,.82,second)));
        float glint=smoothstep(.915,1.,first*second)*shallows;
        c+=vec3(.13,.22,.163)*glint;
        if(details>.5){
          float crest=smoothstep(.975,1.,sin(p.y*3.7+p.x*.41+time*.72)*sin(p.x*2.3-time*.48));
          c+=vec3(.19,.26,.19)*crest;
        }
        float mist=smoothstep(79.,151.,distance(cameraPosition,v));
        gl_FragColor=vec4(mix(c,vec3(.56,.66,.58),mist*.72),1.);
        #include <colorspace_fragment>
      }`
  }));water.renderOrder=10;water.rotation.x=-PI/2;water.position.set(SEA_EDGE-91.9,-.84,-255);scene.add(water);
  const shoreland=mesh(scene,new T.PlaneGeometry(106,1000),0x91a77d,73.6,-.70,-255);
  shoreland.rotation.x=-PI/2;
  const clouds=[];
  for(let i=0;i<7;i++){
    const cluster=solid(scene,p=>{
      for(let j=0;j<5;j++)egg(p,j*1.55,Math.sin(j*.73)*.50,streetNoise(j+i)*1.12,2.11,.68+Math.sin(j*.74)*.23,1.35,0xffeed5,10);
    });
    cluster.material=new T.MeshBasicMaterial({color:i%2?0xffecd3:0xfff3dd,fog:false});
    clouds.push(cluster);
  }
  return {sky,water,clouds,tiles:[],looks:[],lookCache:new Map()};
}

function streetTile(env,model,at,kind='scenery'){
  bendRoadMesh(model);
  env.tiles.push({model,at,z:model.position.z,kind});
}

function buildStreet(scene,mobile){
  const env=atmosphere(scene,mobile),pavement=paintedStone(mobile);
  env.pavement=pavement;
  const pavingGeometry=new T.PlaneGeometry(ROAD_WIDTH,CELL_LENGTH,1,12).rotateX(-PI/2);
  for(let start=0;start<STREET_LENGTH;start+=CELL_LENGTH){
    const center=start+CELL_LENGTH*.5;
    const road=mesh(scene,pavingGeometry.clone(),pavement,0,.004,-center);
    road.receiveShadow=true;
    streetTile(env,road,center,'surface');
    const strip=solid(scene,p=>{
      for(let row=0;row<CELL_LENGTH;row+=3){
        const z=-(start+row+1.5);
        for(const x of [-.095,.095])box(p,x,.016,z,.078,.015,3,0xeab860);
        box(p,0,-.31,z,ROAD_WIDTH,.62,3,0x596f72);
        box(p,22,-.29,z,30,.87,3,0x91a77d);
        for(const side of [-1,1]){
          const width=side<0?QUAY_WIDTH:3.22;
          const x=side*(ROAD_WIDTH*.5+width*.5);
          box(p,x,-.375,z,width,1.05,3,STREET_COLOR.foundation);
          box(p,x,.085,z,width-.09,.16,3,STREET_COLOR.curb);
          box(p,side*4.16,.095,z,.18,.19,3,STREET_COLOR.curbLight);
        }
      }
      for(const side of [-1,1]){
        const width=side<0?QUAY_WIDTH:3.22;
        const x=side*(ROAD_WIDTH*.5+width*.5);
        for(let n=0;n<12;n++){
          const z=-(start+n*2+.98);
          dressedBox(p,x,.182,z,width-.33,.04,1.965,n%3?0xf2d9ba:0xeacdb0,'paving');
          box(p,side*4.21,.196,z,.105,.064,1.93,0xf5dbb8);
        }
      }
      for(let n=0;n<6;n++){
        const z=-(start+n*4+1.4);
        for(const x of [-LANE_WIDTH,LANE_WIDTH])box(p,x,.017,z,.092,.018,1.85,0xffecc5);
      }
      if(start%72===24){
        HAZARD_LANES.forEach((x,lane)=>{
          const arrow=prism(p,[[-.085,-.73],[.085,-.73],[.085,.16],[.32,.16],[0,.81],[-.32,.16],[-.085,.16]],.012,0xf5e3b9);
          arrow.position.set(x,.031,-start-6);arrow.rotation.x=lane<2?PI/2:-PI/2;
        });
      }
      if(start===96||start===192){
        for(let n=0;n<9;n++)box(p,-3.5+n*.87,.013,-(start+12),.47,.018,1.22,0xf1dab1);
      }
    },buildingFinish());strip.receiveShadow=true;
    streetTile(env,strip,center,'surface');
    const decor=solid(scene,p=>{
      const seed=1+Math.floor((start+24)/24);
      streetLamp(p,5.95,start+4.2);
      if(start>=12&&(seed%3!==0||start>=144))streetTree(p,6.95,start+16.1,seed+4,mobile);
      if(seed%3!==1)cratesOnQuay(p,6.69,start+9.4,seed);
      if(seed%2===0||start>302)bench(p,6.60,start+20.8);
      const railX=SEA_EDGE+.085;
      for(let n=0;n<6;n++){
        const z=-(start+n*4);
        box(p,railX,.25,z-2,.22,.32,4,0xaaa68f);
        box(p,railX,.425,z-2,.27,.055,4,0xd0c5a9);
        box(p,railX,.58,z,.22,.55,.22,0xada78c);
        box(p,railX,.86,z,.28,.069,.28,0xded0b0);
        for(let i=1;i<8;i++)box(p,railX,.57,z-i*.50,.035,.286,.037,0x4e6663);
        for(const y of [.487,.72])rod(p,[railX,y,z],[railX,y,z-4],.027,0x566e69);
      }
      if(seed%3===1){
        const z=-(start+10);
        cyl(p,-9.6,-.57,z,.20,.34,.49,0xe89263,12);
        cyl(p,-9.6,-.54,z,.26,.30,.11,0xffe7b0,12);
        egg(p,-9.6,-.30,z,.11,.10,.11,0xdc794f,12);
      }
      const x=seed%2?-(28+streetNoise(seed+2)*29):(27+streetNoise(seed+8)*18);
      const radius=6+streetNoise(seed+4)*12;
      egg(p,x,-1.7,-center,radius,2.4+streetNoise(seed+3)*4.3,radius*.70,seed%2?0x8cac96:0x90ad78,10);
      if(seed%2)sailOnWater(p,-10.8-streetNoise(seed+20)*17,-center-5,seed);
    });decor.castShadow=true;decor.receiveShadow=true;
    streetTile(env,decor,center);
    if(start>=0&&start%48===0){
      const at=start+12;
      const model=solid(scene,p=>flagsOverRoad(p,at,1+start/24));
      model.castShadow=true;streetTile(env,model,at,'banner');
    }
  }
  {
    const at=STREET_LENGTH-2,color=0x5a9990;
    const arch=solid(scene,p=>{
      for(const side of [-1,1]){
        cyl(p,side*4.57,2.04,-at,.063,.13,3.82,0x597e76,9);
        box(p,side*4.57,.25,-at,.33,.19,.35,0xbd9380);
      }
      box(p,0,3.95,-at,9.15,.48,.13,0xf1dda8);
      for(let i=0;i<18;i++){
        const x=(i-8.5)*.49;
        box(p,x,3.95+(i%2?.109:-.109),-at,.49,.218,.15,color);
      }
    });
    arch.castShadow=true;
    streetTile(env,arch,at,'arch');
  }
  return env;
}

function wrappedStreetDistance(at,distance){
  return at+Math.ceil((distance-46-at)/STREET_LENGTH)*STREET_LENGTH;
}

function attachStreetLook(env,scene,index,offset){
  let look=env.lookCache.get(index);
  if(!look){
    look=buildStyledStreet(scene,index,offset);
    env.lookCache.set(index,look);
  }else{
    scene.add(look.root);
    look.offset=offset;
    look.root.position.z=-offset;
  }
  return look;
}

function resetStreetLooks(env,scene){
  for(const look of env.looks)scene.remove(look.root);
  env.looks=[attachStreetLook(env,scene,0,0)];
}

function preloadStreetLook(env,scene,index){
  if(!env.looks.some(look=>look.offset===STREET_LENGTH))env.looks.push(attachStreetLook(env,scene,index,STREET_LENGTH));
}

function advanceStreetLook(env,scene){
  env.looks=env.looks.filter(look=>{
    if(look.offset>=0)return true;
    scene.remove(look.root);
    return false;
  });
  for(const look of env.looks){
    look.offset-=STREET_LENGTH;
    look.root.position.z=-look.offset;
  }
}

function updateStreetAtmosphere(env,camera,time,distance,reducedDetail,tier,courseOffset,fog){
  env.sky.position.copy(camera.position);
  env.water.material.uniforms.time.value=time;
  env.water.material.uniforms.courseOffset.value=courseOffset;
  const currentIndex=env.looks.find(look=>look.offset===0).index;
  const current=STREET_STYLES[currentIndex];
  const next=env.looks.find(look=>look.offset===STREET_LENGTH);
  const look=next?STREET_STYLES[next.index]:current;
  const fade=T.MathUtils.smoothstep(distance,STREET_LENGTH-40,STREET_LENGTH);
  env.pavement.color.copy(FRONTAGE[currentIndex].paving).lerp(FRONTAGE[next?.index??currentIndex].paving,fade);
  env.sky.material.uniforms.zenith.value.copy(current.sky).lerp(look.sky,fade);
  env.sky.material.uniforms.horizon.value.copy(current.horizon).lerp(look.horizon,fade);
  env.water.material.uniforms.waterTint.value.copy(current.water).lerp(look.water,fade);
  fog.color.copy(current.horizon).lerp(look.horizon,fade);
  env.clouds.forEach((cloud,i)=>cloud.position.set(-53+i*15+time*.14,15+(i%3)*3,camera.position.z-70-i%3*9));
  for(const tile of env.tiles){
    const at=wrappedStreetDistance(tile.at,distance);
    const gap=at-distance;
    const behindStart=at<0&&courseOffset===0;
    const surface=tile.kind==='surface';
    const range=reducedDetail&&!surface?107:164;
    tile.model.visible=gap>-46&&gap<range&&
      (tile.kind!=='banner'||gap>-.5)&&!(tile.kind==='arch'&&behindStart);
    if(!tile.model.visible)continue;
    tile.model.position.z=tile.z-(at-tile.at);
  }
  for(const segment of env.looks){
    for(const tile of segment.tiles){
      const gap=tile.at+segment.offset-distance;
      const range=reducedDetail?(tile.kind==='horizon'?76:tile.kind==='skyline'?82:101):158;
      tile.model.visible=gap>-37&&gap<range;
      const detail=tile.model.userData.facadeDetail;
      if(tile.model.visible&&detail){
        const nearby=!reducedDetail||gap<39-tier*6;
        detail.shell.visible=nearby;
        if(detail.sign)detail.sign.visible=!reducedDetail||gap<53;
        detail.distant.visible=!nearby;
      }
    }
  }
}
