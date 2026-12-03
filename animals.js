const CUSTOMER_NAMES = {
  cat:'小猫', penguin:'企鹅', otter:'海獭', seal:'海豹', raccoon:'浣熊', fox:'狐狸'
};
const ANIMAL_EYE=0x26343d;
const ANIMAL_WHITE=0xffedcf;

function eyes(p,w,y,z,size=.073){
  for(const side of [-1,1]){
    egg(p,side*w,y,z,size*.90,size,.048,ANIMAL_EYE,14).rotation.y=side*.23;
    egg(p,side*w-.021,y+.025,z+.041,.023,.024,.013,0xfff8e5,10);
  }
}

function pointedEars(p,w,y,z,color,inner,height,width=.15){
  for(const side of [-1,1]){
    const ear=group();p.add(ear);
    ear.position.set(side*w,y,z);ear.rotation.z=-side*.22;
    prism(ear,[[-width,0],[-width*.57,height*.65],[0,height],[width*.32,height*.94],[width,height*.10]],.15,color);
    const lining=prism(ear,[[-width*.65,.04],[0,height*.79],[width*.54,.06]],.014,inner);
    lining.position.z=.083;
  }
}
function roundEars(p,w,y,z,color,inner){
  for(const side of [-1,1]){
    egg(p,side*w,y,z,.126,.133,.079,color,18).rotation.z=-side*.25;
    egg(p,side*w,y+.007,z+.063,.080,.090,.027,inner,16).rotation.z=-side*.25;
  }
}
function whiskers(p,x,y,z,span,color){
  for(const side of [-1,1])for(let i=0;i<3;i++){
    rod(p,[side*x,y-i*.052,z],[side*span,y+.056-i*.105,z-.095],.010,color,.005);
  }
}
function toes(p,x,y,z,width,color){
  for(const offset of [-1,0,1])egg(p,x+offset*width,y,z,.034,.036,.056,color,12);
}
function mitt(p,color,tip,wide=.13){
  egg(p,0,-.10,.083,wide,.20,.131,color,18).rotation.x=-.39;
  egg(p,0,-.235,.166,wide*1.04,.089,.138,tip,16);
  toes(p,0,-.243,.263,wide*.52,tip);
}

function sittingCat(body,head,flippers){
  const ginger=0xd38249, gold=0xe0a061, stripe=0xa95739;
  egg(body,0,.44,-.15,.34,.43,.36,ginger,22);
  egg(body,0,.54,.117,.236,.332,.127,ANIMAL_WHITE,20);
  for(const side of [-1,1]){
    egg(body,side*.226,.205,-.075,.206,.207,.312,ginger,20);
    egg(body,side*.233,.087,.193,.156,.094,.172,ANIMAL_WHITE,18);
    toes(body,side*.227,.086,.310,.082,0xffdfbd);
    mitt(flippers[side===1?1:0],ginger,ANIMAL_WHITE,.106);
  }
  const tail=[[.20,.23,-.34],[.42,.16,-.47],[.64,.22,-.45],[.72,.31,-.29],[.70,.50,-.19],[.64,.58,-.16]];
  for(let i=1;i<tail.length;i++){
    rod(body,tail[i-1],tail[i],.073,i%2?ginger:stripe,.068,12);
    egg(body,...tail[i],.07,.069,.07,i%2?ginger:stripe,12);
  }
  egg(head,0,.084,0,.378,.321,.325,gold,24);
  pointedEars(head,.248,.239,-.015,ginger,0xec9d94,.33);
  for(const side of [-1,1]){
    egg(head,side*.091,-.004,.29,.126,.102,.105,ANIMAL_WHITE,19);
    egg(head,side*.282,.037,.13,.081,.043,.137,ginger,14).rotation.z=side*.24;
    egg(head,side*.120,.30,.184,.023,.076,.037,stripe,14).rotation.z=-side*.31;
    egg(head,side*.123,.146,.304,.089,.028,.035,ginger,12).rotation.z=side*.11;
  }
  eyes(head,.14,.102,.312);
  egg(head,0,.040,.391,.069,.040,.043,0xa45950,16);
  whiskers(head,.118,-.013,.380,.401,0x927867);
}

function penguin(body,head,wings){
  const coal=0x243d4d, blue=0x375764, gold=0xffac49;
  egg(body,0,.55,-.052,.405,.55,.345,coal,24);
  egg(body,0,.512,.212,.319,.45,.182,0xffefce,22);
  egg(body,0,.200,-.31,.159,.092,.247,blue,16).rotation.x=.37;
  for(const side of [-1,1]){
    egg(body,side*.161,.071,.17,.165,.080,.225,gold,18);
    toes(body,side*.161,.073,.345,.073,0xe68a42);
    const wing=wings[side===1?1:0];
    egg(wing,side*.075,-.175,.016,.115,.308,.119,blue,20).rotation.z=side*.35;
    egg(wing,side*.101,-.222,.078,.073,.191,.068,0x547b84,16).rotation.z=side*.37;
  }
  egg(head,0,.064,0,.339,.319,.300,coal,24);
  for(const side of [-1,1]){
    egg(head,side*.125,.032,.223,.147,.174,.109,0xffefce,20).rotation.z=side*.10;
  }
  const beak=prism(head,[[-.13,.078],[.112,.078],[.11,.020],[0,-.062],[-.105,.007]],.19,gold);
  beak.position.set(0,-.076,.327);beak.rotation.x=.37;
  egg(head,0,-.113,.347,.099,.026,.101,0xe18443,14);
  eyes(head,.125,.096,.323,.069);
  for(let i=0;i<3;i++)egg(head,(i-1)*.074,.323+i*.017,-.012,.048,.097,.052,blue,14).rotation.x=-.45;
}

function otter(body,head,paws){
  const cocoa=0x936143, tan=0xcb9d6a, cream=0xf4d29c;
  egg(body,0,.429,-.158,.365,.448,.337,cocoa,22);
  egg(body,0,.469,.064,.299,.363,.237,tan,22).rotation.x=.18;
  const tail=egg(body,.291,.159,-.441,.127,.104,.448,cocoa,22);
  tail.rotation.y=-.77;tail.rotation.x=.13;
  for(const side of [-1,1]){
    egg(body,side*.230,.089,.115,.164,.089,.214,0x83563d,18);
    toes(body,side*.219,.086,.278,.079,0x9c6c4d);
    const paw=paws[side===1?1:0];
    egg(paw,side*.006,-.082,.041,.118,.176,.115,cocoa,20).rotation.x=-.35;
    egg(paw,-side*.028,-.171,.189,.104,.073,.163,tan,18).rotation.y=-side*.38;
  }
  egg(head,0,.043,.006,.341,.293,.316,cocoa,24);
  egg(head,0,-.097,.162,.280,.194,.205,tan,22);
  roundEars(head,.285,.196,-.023,0x805438,0xd3a678);
  for(const side of [-1,1]){
    egg(head,side*.14,.050,.249,.102,.114,.081,tan,16);
    egg(head,side*.095,-.079,.30,.145,.108,.121,cream,19);
  }
  eyes(head,.138,.095,.329,.064);
  egg(head,0,-.019,.414,.082,.053,.042,0x543f39,17);
  whiskers(head,.143,-.088,.397,.365,0xd9be8c);
  egg(head,0,-.200,.327,.053,.043,.031,ANIMAL_EYE,12);
}

function seal(body,head,fins){
  const grey=0x769da4, slate=0x5f8d97, light=0xaec7bf;
  egg(body,0,.321,-.199,.427,.330,.580,grey,24).rotation.x=-.12;
  egg(body,0,.289,.098,.337,.258,.36,light,22);
  for(const side of [-1,1]){
    const fin=fins[side===1?1:0];
    egg(fin,side*.119,0,.115,.156,.071,.298,slate,20).rotation.y=side*.61;
    egg(body,side*.125,.096,-.673,.132,.075,.273,slate,19).rotation.y=-side*.52;
    for(let i=0;i<4;i++){
      egg(body,side*(.11+i*.071),.614-i*.033,-.40+(i%2)*.17,.046,.014,.064,slate,12).rotation.z=-side*i*.15;
    }
  }
  egg(head,0,.054,0,.322,.329,.295,grey,24).rotation.x=-.21;
  egg(head,0,-.056,.132,.279,.209,.238,light,22);
  for(const side of [-1,1])egg(head,side*.104,.005,.281,.141,.121,.111,0xdbd6bb,20);
  eyes(head,.132,.136,.278,.076);
  egg(head,0,.065,.384,.083,.054,.042,0x3b515a,18);
  whiskers(head,.103,-.005,.379,.390,0x647576);
}

function raccoon(body,head,paws){
  const grey=0x819391, ink=0x475960, pale=0xded6b9;
  egg(body,0,.451,-.040,.363,.448,.344,grey,22);
  egg(body,0,.484,.173,.242,.339,.155,pale,22);
  for(const side of [-1,1]){
    egg(body,side*.185,.083,.165,.147,.092,.216,ink,20);
    toes(body,side*.187,.084,.338,.074,0x627778);
    mitt(paws[side===1?1:0],grey,ink,.133);
  }
  const bend=[[.23,.204,-.21],[.36,.147,-.43],[.49,.157,-.551],[.61,.199,-.638],[.75,.278,-.695],[.866,.391,-.716]];
  for(let i=1;i<bend.length;i++){
    const color=i%2?ink:grey;
    rod(body,bend[i-1],bend[i],.150-i*.017,color,.135-i*.017,16);
    egg(body,...bend[i],.126-i*.014,.122-i*.014,.126-i*.014,color,16);
  }
  egg(head,0,.073,0,.380,.310,.299,grey,24);
  roundEars(head,.273,.252,-.023,ink,0xc5af9c);
  for(const side of [-1,1]){
    egg(head,side*.182,.073,.199,.214,.165,.145,pale,20).rotation.z=side*.16;
    egg(head,side*.163,.098,.293,.187,.109,.081,ink,20).rotation.z=side*.18;
    egg(head,side*.161,.231,.242,.121,.034,.025,pale,14).rotation.z=-side*.25;
  }
  eyes(head,.147,.119,.366,.065);
  egg(head,0,-.043,.315,.155,.101,.139,pale,20);
  egg(head,0,-.001,.458,.073,.045,.049,0x384b50,17);
}

function fox(body,head,paws){
  const rust=0xcc6c38, orange=0xe48b48, boots=0x6b5042;
  egg(body,0,.456,-.153,.323,.421,.374,rust,22).rotation.x=-.16;
  egg(body,0,.541,.127,.242,.319,.149,ANIMAL_WHITE,20);
  for(const side of [-1,1]){
    egg(body,side*.218,.230,-.163,.170,.217,.212,orange,18);
    egg(body,side*.237,.083,.119,.105,.085,.180,boots,18);
    mitt(paws[side===1?1:0],rust,boots,.095);
  }
  const tail=egg(body,.339,.223,-.498,.203,.178,.463,rust,24);tail.rotation.y=-.83;tail.rotation.x=.18;
  const tip=egg(body,.585,.270,-.701,.172,.145,.238,ANIMAL_WHITE,22);tip.rotation.y=-.86;tip.rotation.x=.22;
  egg(head,0,.067,-.033,.333,.271,.269,orange,24);
  pointedEars(head,.225,.189,-.023,rust,0xf3ba91,.413,.143);
  for(const side of [-1,1]){
    const cheek=egg(head,side*.193,-.035,.174,.193,.108,.158,ANIMAL_WHITE,20);
    cheek.rotation.z=-side*.31;cheek.rotation.y=side*.39;
    egg(head,side*.138,.144,.239,.099,.027,.040,0xa25433,14).rotation.z=side*.21;
  }
  eyes(head,.123,.091,.266,.062);
  egg(head,0,-.041,.251,.173,.100,.231,ANIMAL_WHITE,22).rotation.x=.15;
  egg(head,0,.020,.477,.058,.044,.046,boots,17);
}

const ANIMAL_RIGS={
  cat:{build:sittingCat,scale:1.28,head:[0,.957,.086],shoulder:[.202,.592,.160],reach:1.02,lift:.29,catchHeight:1.57,mouth:[0,-.072,.465]},
  penguin:{build:penguin,scale:1.29,head:[0,1.02,.052],shoulder:[.310,.649,-.014],reach:.55,lift:.32,catchHeight:1.58,mouth:[0,-.132,.408]},
  otter:{build:otter,scale:1.32,head:[0,.885,.105],shoulder:[.229,.532,.160],reach:1.28,lift:.31,catchHeight:1.49,mouth:[0,-.149,.420]},
  seal:{build:seal,scale:1.34,head:[0,.585,.262],shoulder:[.261,.210,.043],reach:.44,lift:.22,catchHeight:1.19,mouth:[0,-.046,.430]},
  raccoon:{build:raccoon,scale:1.29,head:[0,.913,.104],shoulder:[.217,.590,.164],reach:1.09,lift:.28,catchHeight:1.54,mouth:[0,-.086,.456]},
  fox:{build:fox,scale:1.32,head:[0,.916,.106],shoulder:[.191,.590,.152],reach:.80,lift:.35,catchHeight:1.57,mouth:[0,-.051,.516]}
};
const animalModels=new Map();
let heldFishModel;
function customerModel(scene,type,side,distance){
  const rig=ANIMAL_RIGS[type];
  if(!animalModels.has(type)){
    const parts=[group(),group(),group(),group()];
    rig.build(parts[0],parts[1],parts.slice(2));
    const geometries=parts.map(part=>{
      const model=bake(part);
      model.material=riderFinish;
      model.castShadow=true;model.receiveShadow=true;
      return model;
    });
    animalModels.set(type,geometries);
  }
  const root=group();
  const [body,head,left,right]=animalModels.get(type).map(model=>model.clone());
  root.add(body,head,left,right);
  head.position.set(...rig.head);
  left.position.set(-rig.shoulder[0],rig.shoulder[1],rig.shoulder[2]);
  right.position.set(...rig.shoulder);
  root.scale.setScalar(rig.scale);
  root.position.set(side*5.33,.20,-distance);
  root.rotation.y=-side*(PI/2-.33);
  heldFishModel??=fishModel();
  const heldFish=heldFishModel.clone();
  heldFish.position.set(...rig.mouth);heldFish.scale.setScalar(.55);
  heldFish.visible=false;head.add(heldFish);
  scene.add(root);
  const badgeHeight=type==='seal'?2.11:type==='fox'||type==='cat'?2.49:2.38;
  return {root,head,left,right,heldFish,rig,side,type,catchHeight:rig.catchHeight,badgeHeight};
}

function poseCustomer(animal,time,offset,aimed,approach,celebration){
  const {root,head,left,right,heldFish,side,rig,type}=animal;
  const idle=Math.sin(time*2.9+offset);
  const catchPose=celebration>0?Math.min(1,celebration*2.9):0;
  const anticipation=Math.max(aimed?.23:0,Math.sqrt(Math.max(0,approach))*.93);
  const action=Math.max(anticipation,catchPose);
  const hop=celebration>0?rig.lift*Math.sin(PI*Math.pow(celebration,1.55)):0;
  root.position.y=.20+idle*.019+hop;
  root.rotation.z=side*(anticipation*.076+hop*.19);
  head.rotation.x=-.24*action+idle*.035;
  head.rotation.y=side*(.10*action+idle*.026);
  left.rotation.x=-action*rig.reach*(type==='cat'?.51:1);
  right.rotation.x=-action*rig.reach;
  left.rotation.z=action*.36;
  right.rotation.z=-action*.36;
  heldFish.visible=celebration>.23;
}

function badgeMaterial(kind){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d');
  ctx.beginPath();ctx.arc(48,48,39,0,TAU);
  ctx.fillStyle=kind==='fed'?'#396a58':kind==='ready'?'#ffd17b':kind==='supply'?'#207d9c':'#234d4d';ctx.fill();
  ctx.lineWidth=kind==='ready'?7:4;ctx.strokeStyle=kind==='supply'?'#bfefdf':'#fff3bb';ctx.stroke();
  if(kind==='fed'){
    ctx.strokeStyle='#ffefb4';ctx.lineWidth=7;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(32,49);ctx.lineTo(44,61);ctx.lineTo(63,38);ctx.stroke();
  }else{
    ctx.fillStyle=kind==='ready'?'#724f37':'#ffdc91';
    ctx.beginPath();ctx.ellipse(54,48,17,10,0,0,TAU);ctx.fill();
    ctx.beginPath();ctx.moveTo(40,48);ctx.lineTo(25,37);ctx.lineTo(25,59);ctx.closePath();ctx.fill();
    ctx.fillStyle=kind==='ready'?'#ffd17b':'#234d4d';ctx.beginPath();ctx.arc(60,46,2.1,0,TAU);ctx.fill();
  }
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  return new T.SpriteMaterial({map:texture,depthWrite:false,fog:true});
}

function supplyGainMaterial(amount){
  const canvas=document.createElement('canvas');canvas.width=192;canvas.height=104;
  const ctx=canvas.getContext('2d');
  ctx.beginPath();ctx.roundRect(21,10,150,83,37);
  ctx.fillStyle='#216780';ctx.fill();
  ctx.strokeStyle='#ceffda';ctx.lineWidth=7;ctx.stroke();
  ctx.fillStyle='#fff0a9';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 61px system-ui';
  ctx.fillText(`+${amount}`,96,54);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  return new T.SpriteMaterial({map:texture,depthWrite:false,fog:false});
}

let supplyBadge;
function supplyModel(scene,distance){
  const pile=group();scene.add(pile);
  const crate=solid(pile,p=>{
    box(p,0,.13,0,1.42,.25,.96,0x247490);
    box(p,0,.267,0,1.19,.055,.76,0x5bc2bb);
    for(const side of [-1,1]){
      box(p,0,.351,side*.43,1.45,.274,.114,0x329aa9);
      box(p,side*.663,.416,0,.135,.403,.872,0x3ba7ad);
      box(p,0,.493,side*.43,1.46,.067,.131,0x9fe7ca);
      box(p,side*.663,.621,0,.153,.058,.896,0x9fe7ca);
      box(p,0,.321,side*.494,.47,.109,.031,0x146276);
    }
    for(const x of [-.52,.52])for(const z of [-.39,.39]){
      box(p,x,.225,z,.13,.43,.17,0x73c5b9);
    }
    for(let i=0;i<3;i++){
      const fish=(heldFishModel??=fishModel()).clone();
      fish.position.set(-.34+i*.32,.62+(i===1?.16:0),-.024);
      fish.rotation.set(-.20,.82+i*.25,.28+(i===1?.30:0));
      fish.scale.setScalar(i===1?.99:.80);p.add(fish);
    }
  });
  crate.castShadow=true;crate.receiveShadow=true;
  const marker=new T.Sprite(supplyBadge??=badgeMaterial('supply'));
  marker.scale.set(1.12,1.12,1);marker.position.set(0,2.11,0);
  pile.add(marker);pile.userData.marker=marker;
  pile.position.set(0,.027,-distance);
  return pile;
}
