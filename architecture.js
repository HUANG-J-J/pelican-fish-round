// One texture atlas keeps each baked facade in a single draw call.
const SURFACES={
  plaster:[1,3.4,2.8],brick:[2,1.57,.79],stone:[3,3.12,1.65],wood:[4,.72,3.40],
  tile:[5,1.74,1.58],slate:[6,2.58,1.52],cladding:[7,1.84,1.84],
  paving:[8,2.40,1.62],glass:[9,1,1]
};
const ATLAS_SIDE=4,CELL=256;
let architectureFinish;

function skin(part,name,uv=false){
  part.userData.surface={spec:SURFACES[name],uv};
  return part;
}

function dressedBox(parent,x,y,z,w,h,d,color,name){
  return skin(box(parent,x,y,z,w,h,d,color),name);
}

function writeArchitectureUV(data,offset,part,v,n,index){
  const {spec:[slot,w,h],uv}=part.userData.surface;
  const coords=part.geometry.attributes.uv;
  if(uv&&coords){
    data[offset]=.008+coords.getX(index)*.984;
    data[offset+1]=.008+coords.getY(index)*.984;
  }else{
    const ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z);
    if(ay>ax&&ay>az){
      data[offset]=v.x/w;data[offset+1]=v.z/h;
    }else{
      data[offset]=(az>=ax?v.x:v.z)/w;data[offset+1]=-v.y/h;
    }
  }
  data[offset+2]=slot;
}

function grey(value){
  const c=Math.round(clamp(value,0,255));
  return 'rgb('+c+','+c+','+c+')';
}

function coursedMaterial(ctx,slot,columns,rows,mortar,shade,variation,bevel,stagger){
  const width=CELL/columns,height=CELL/rows;
  ctx.fillStyle=grey(mortar);ctx.fillRect(0,0,CELL,CELL);
  for(let row=0;row<rows;row++)for(let col=-1;col<columns;col++){
    const x=(col+(stagger&&row%2?.5:0))*width,y=row*height;
    const value=shade+variation*(streetNoise(slot*188+row*21+(col+columns)%columns)-.5);
    const body=ctx.createLinearGradient(0,y,0,y+height);
    for(const [at,delta] of [[0,14],[.20,2],[.79,-2],[1,-21]])body.addColorStop(at,grey(value+delta));
    ctx.fillStyle=body;
    ctx.fillRect(x+bevel*.5,y+bevel*.5,width-bevel,height-bevel);
    ctx.fillStyle=grey(value+17);
    ctx.fillRect(x+bevel*.5,y+bevel*.5,1,height-bevel);
  }
}

function makeArchitectureAtlas(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=ATLAS_SIDE*CELL;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  function layer(slot,draw){
    ctx.save();ctx.translate(slot%ATLAS_SIDE*CELL,Math.floor(slot/ATLAS_SIDE)*CELL);
    ctx.beginPath();ctx.rect(0,0,CELL,CELL);ctx.clip();
    draw();ctx.restore();
  }
  function speckle(slot,tone,count,grain){
    for(let i=0;i<count;i++){
      const k=slot*4410+i*3;
      ctx.fillStyle=grey(tone+grain*(streetNoise(k)-.5));
      ctx.fillRect(streetNoise(k+1)*CELL,streetNoise(k+2)*CELL,1+i%3,1+i%2);
    }
  }
  layer(1,()=>{
    ctx.fillStyle='#efefef';ctx.fillRect(0,0,CELL,CELL);
    ctx.globalAlpha=.35;speckle(1,210,3800,72);ctx.globalAlpha=1;
    for(let i=0;i<24;i++){
      const x=streetNoise(i+62)*CELL,y=streetNoise(i+89)*CELL,r=22+streetNoise(i+11)*39;
      const stain=ctx.createRadialGradient(x,y,0,x,y,r);
      stain.addColorStop(0,'#a0a0a024');stain.addColorStop(1,'#a0a0a000');
      ctx.fillStyle=stain;ctx.fillRect(0,0,CELL,CELL);
    }
  });
  layer(2,()=>{
    coursedMaterial(ctx,2,5,8,143,233,48,3.1,true);
    ctx.globalAlpha=.20;speckle(2,186,2400,85);
  });
  layer(3,()=>{
    coursedMaterial(ctx,3,3,4,163,235,25,2.8,true);
    ctx.globalAlpha=.22;speckle(3,173,2800,74);
  });
  layer(4,()=>{
    ctx.fillStyle='#e4e4e4';ctx.fillRect(0,0,CELL,CELL);
    for(let i=0;i<140;i++){
      const x=streetNoise(i+14)*CELL,drift=(streetNoise(i+392)-.5)*8;
      ctx.strokeStyle=grey(189+streetNoise(i+83)*57);
      ctx.lineWidth=.6+streetNoise(i+13)*1.45;
      ctx.beginPath();ctx.moveTo(x,0);ctx.bezierCurveTo(x+drift,68,x-drift,179,x,CELL);ctx.stroke();
    }
    for(let i=0;i<5;i++){ctx.fillStyle='#949494';ctx.fillRect(i*CELL/5,0,1,CELL)}
  });
  layer(5,()=>{
    const step=CELL/8;
    coursedMaterial(ctx,5,8,7,144,224,26,1.8,false);
    for(let i=0;i<8;i++){
      const x=i*step,rib=ctx.createLinearGradient(x,0,x+step,0);
      for(const [at,value] of [[0,'#25252555'],[.20,'#25252509'],[.52,'#ffffff38'],[1,'#15151544']])rib.addColorStop(at,value);
      ctx.fillStyle=rib;ctx.fillRect(x,0,step,CELL);
    }
  });
  layer(6,()=>coursedMaterial(ctx,6,5,7,135,219,41,2.1,true));
  layer(7,()=>coursedMaterial(ctx,7,7,7,168,232,21,2.1,false));
  layer(8,()=>{
    coursedMaterial(ctx,8,4,4,165,235,28,2.3,true);
    ctx.globalAlpha=.17;speckle(8,172,3100,71);
  });
  layer(9,()=>{
    const sky=ctx.createLinearGradient(0,0,0,CELL);
    for(const [at,color] of [[0,'#fff'],[.31,'#d9e6ef'],[.56,'#b0c2cd'],[.60,'#c4c9c1'],[1,'#889197']])sky.addColorStop(at,color);
    ctx.fillStyle=sky;ctx.fillRect(0,0,CELL,CELL);
    ctx.fillStyle='#ffffff61';ctx.beginPath();ctx.moveTo(0,9);ctx.lineTo(71,0);ctx.lineTo(0,128);ctx.fill();
    ctx.fillStyle='#ffffff28';ctx.beginPath();ctx.moveTo(133,0);ctx.lineTo(171,0);ctx.lineTo(24,CELL);ctx.lineTo(0,CELL);ctx.fill();
  });
  const texture=new T.CanvasTexture(canvas);
  texture.anisotropy=mobileRendering?1:4;
  return texture;
}

function buildingFinish(){
  if(architectureFinish)return architectureFinish;
  const atlas=makeArchitectureAtlas();
  architectureFinish=new T.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:.018});
  architectureFinish.userData.surfaceAtlas=true;
  architectureFinish.onBeforeCompile=shader=>{
    shader.uniforms.architectureAtlas={value:atlas};
    shader.vertexShader='attribute vec3 architectureUV; varying vec3 vArchitectureUV;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n vArchitectureUV=architectureUV;');
    const sample=mobileRendering?'vec3 finish=texture2D(architectureAtlas,atlasUv).rgb;':`
      #if __VERSION__ >= 300
        vec3 finish=textureGrad(architectureAtlas,atlasUv,dFdx(artUv)*.246,dFdy(artUv)*.246).rgb;
      #else
        vec3 finish=texture2D(architectureAtlas,atlasUv).rgb;
      #endif`;
    shader.fragmentShader='uniform sampler2D architectureAtlas; varying vec3 vArchitectureUV;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      float slot=floor(vArchitectureUV.z+.5);
      vec2 cell=vec2(mod(slot,4.),3.-floor(slot/4.));
      vec2 artUv=vArchitectureUV.xy;
      vec2 tiled=fract(artUv);
      if(slot>8.5)tiled=clamp(artUv,vec2(.008),vec2(.992));
      vec2 atlasUv=cell*.25+(.008+tiled*.984)*.25;
      ${sample}
      diffuseColor.rgb*=slot<.5?vec3(1.):finish;`);
  };
  return architectureFinish;
}

function bevelPanel(p,x,y,z,w,h,depth,bevel,color){
  const s=new T.Shape();
  s.moveTo(-w/2,-h/2);s.lineTo(w/2,-h/2);
  s.lineTo(w/2,h/2);s.lineTo(-w/2,h/2);s.closePath();
  return mesh(p,new T.ExtrudeGeometry(s,{
    depth:depth-bevel*2,bevelEnabled:true,bevelSegments:1,bevelThickness:bevel,bevelSize:bevel,steps:1
  }),color,x,y,z-depth/2+bevel);
}

function framedDoor(p,x,y,z,w,h,frame,panel){
  dressedBox(p,x,y,z,w,h,.113,0x322c29,'wood');
  for(const side of [-1,1]){
    const half=x+side*w*.225;
    dressedBox(p,half,y,z+.084,w*.407,h*.925,.068,panel,'wood');
    for(const offset of [-.26,.23])bevelPanel(p,half,y+offset*h,z+.13,w*.28,h*.30,.043,.014,panel);
    ring(p,x+side*w*.081,y+.035,z+.151,.048,.011,0xc7984b,12);
  }
  bevelPanel(p,x,y+h*.514,z+.08,w*1.11,.111,.20,.021,frame);
}

function archStones(p,x,y,z,r,thickness,tint){
  for(let k=0;k<9;k++){
    const a=(k+.044)*PI/9,b=(k+.956)*PI/9,R=r+thickness;
    const points=[[r*Math.cos(a),r*Math.sin(a)],[R*Math.cos(a),R*Math.sin(a)],
      [R*Math.cos(b),R*Math.sin(b)],[r*Math.cos(b),r*Math.sin(b)]];
    const stone=prism(p,points,.11,tint[k%tint.length]);stone.position.set(x,y,z);
  }
}
