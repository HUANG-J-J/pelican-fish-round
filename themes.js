const STREET_STYLES=[
  {name:'苏州园林',sky:0x78b5d4,horizon:0xe4e0b4,water:0xb2e0bd,signs:['听雨','清溪','竹影','小园']},
  {name:'北京胡同',sky:0x8fbecb,horizon:0xffd4a2,water:0xd9d8aa,signs:['胡同','茶铺','京味','书局']},
  {name:'日式小町',sky:0xa6c6df,horizon:0xf6d9c7,water:0xcbdde5,signs:['茶屋','花店','本屋','さくら']},
  {name:'中世纪英格兰',sky:0x8fb5bc,horizon:0xd6d6b4,water:0xc6d0ca,signs:['THE OAK','BAKERY','CIDER','THE BELL']},
  {name:'首尔街区',sky:0x7775b1,horizon:0xe0a7ae,water:0xb9bcea,signs:['찻집','책방','분식','꽃집']},
  {name:'纽约街区',sky:0x6ea8d5,horizon:0xf1ceb0,water:0xc8d5ed,signs:['DELI','BOOKS','COFFEE','FLORIST']},
  {name:'苏联风格街区',sky:0x8499b7,horizon:0xd0d4d8,water:0xc3cdd1,signs:['ПОЧТА','КНИГИ','ЧАЙ','ГАЗЕТЫ']}
];
for(const style of STREET_STYLES){
  style.sky=new T.Color(style.sky);
  style.horizon=new T.Color(style.horizon);
  style.water=new T.Color(style.water);
}

function streetRoof(p,w,y,d,h,tint,trim,detail=false){
  const margin=.082,span=w*.5+margin,length=d+margin*2;
  // Extruded shapes start at local z=0. The facade is z=0 and the rear wall is z=-d.
  const roof=skin(prism(p,[[-span,y],[0,y+h],[span,y]],length,tint),'slate');
  roof.position.z=-d-margin;
  box(p,0,y+h+.032,-d*.5,.095,.11,length,trim);
  for(const side of [-1,1]){
    const slope=Math.hypot(span,h),angle=-side*Math.atan2(h,span);
    const pitch=box(p,side*span*.5,y+h*.5+.018,-d*.5,slope,.042,length,trim);
    pitch.rotation.z=angle;skin(pitch,'slate');
    if(detail){
      box(p,side*(span-.032),y-.015,-d*.5,.075,.09,length,trim);
    }
  }
}

function glassBay(p,x,y,w,h,frame=0xe0cbb0,glass=0x57747f){
  box(p,x,y,.044,w+.16,h+.16,.106,0x514b47);
  const pane=box(p,x,y,.111,w-.024,h-.024,.044,glass);
  skin(pane,'glass',true);
  const reveal=.071,casing=.123;
  const detailed=p.userData.fineDetails||p.parent?.userData.fineDetails;
  for(const side of [-1,1]){
    const edgeX=x+side*(w*.5+reveal*.24),edgeY=y+side*(h*.5+reveal*.28);
    if(detailed){
      bevelPanel(p,edgeX,y,.151,reveal,h+.105,casing,.015,frame);
      bevelPanel(p,x,edgeY,.155,w+.055,reveal,casing,.015,frame);
    }else{
      box(p,edgeX,y,.151,reveal,h+.105,casing,frame);
      box(p,x,edgeY,.155,w+.055,reveal,casing,frame);
    }
  }
  box(p,x,y,.158,.035,h,.057,frame);
  box(p,x,y-h*.118,.158,w,.039,.058,frame);
  if(detailed)bevelPanel(p,x,y-h*.5-.111,.154,w+.21,.073,.244,.020,frame);
  else box(p,x,y-h*.5-.111,.154,w+.21,.073,.244,frame);
}

function ventLattice(p,x,y,w,h,color){
  box(p,x,y,.065,w,h,.10,0x344c4d);
  for(let i=-2;i<=2;i++){
    box(p,x+i*w*.18,y,.13,.064,h,.03,color);
    box(p,x,y+i*h*.18,.131,w,.051,.031,color);
  }
}

function moonCourt(p,w,d,detail){
  moonOpening(p,w);
  box(p,0,-.02,-d*.54,w,.055,d,0xb0ac96);
  box(p,0,1.16,-d,w,2.32,.23,0xded7c5);
  box(p,0,2.34,-d,w+.12,.13,.37,0x445556);
  for(const x of [-w*.31,w*.34]){
    gardenRock(p,x,-1.26,x<0?1.07:.82);
    plazaTree(p,x,-d*.68,0,2.65);
  }
  if(detail)for(let i=0;i<7;i++)box(p,0,.044,-.40-i*.43,1.26,.072,.32,0xd1ccba);
}

function gardenHouse(p,w,d,h,k,detail){
  if(h===0){moonCourt(p,w,d,detail);return false}
  if(k===4){
    const posts=0x5e7261;
    box(p,0,.12,-d*.50,w,.24,d,0xd5cbb1);
    box(p,0,1.19,-d+.17,w,2.03,.34,0xf0e9d7);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*w*.28;
      box(p,x,.27,.032,.27,.35,.31,0xaab3a1);
      box(p,x,1.59,-.093,.139,2.77,.15,posts);
    }
    box(p,0,h-.22,-d*.52,w,.32,d,0xc6c5ac);
    curvedTileRoof(p,w,h,d,.86,0x455b60,detail);
    if(detail)for(const x of [-w*.28,w*.28])flowerBox(p,x,.68,-d*.54,k+6);
    return false;
  }
  const wall=0xf1eadb,gray=0x384e57;
  dressedBox(p,0,h*.5,-d*.5,w,h,d,wall,'plaster');
  dressedBox(p,0,.37,-d*.5,w+.10,.74,d+.075,0x8b9b91,'stone');
  curvedTileRoof(p,w,h,d,k%2?1.02:.72,gray,detail);
  box(p,0,h-.12,.075,w+.09,.22,.18,0xc6bfa6);
  if(detail)framedDoor(p,-w*.25,1.19,.083,1.17,2.23,0xa69d81,0x4f665d);
  else box(p,-w*.25,1.19,.075,1.16,2.20,.15,0x465b54);
  ventLattice(p,w*.18,1.83,k%2?1.39:1.78,1.48,0x7a906d);
  if(h>4.10){
    for(const x of k===3?[-w*.24,w*.23]:[0])ventLattice(p,x,h-.87,1.13,.80,0x788b70);
    box(p,0,h-1.39,.055,w*.68,.097,.14,0xa6ad9b);
  }else if(k===2){
    box(p,w*.02,2.81,.095,w*.52,.15,.29,0x5d6b60);
  }
  if(detail){
    for(let i=0;i<13;i++){
      const x=(i-6)*w/13;
      box(p,x,h-.28,.155,.096,.16,.201,0x565953);
    }
    const windowX=w*.18;
    for(const side of [-1,1]){
      bevelPanel(p,windowX+side*(k%2?.76:.94),1.82,.134,.12,1.60,.20,.027,0xb8ab8f);
      const lintel=box(p,windowX+side*.45,2.58,.185,.93,.109,.23,0x798277);
      lintel.rotation.z=-side*.16;
    }
    for(const x of [-w*.41,w*.41]){
      dressedBox(p,x,.50,.044,.23,.82,.134,0xa6a791,'stone');
    }
    flowerBox(p,w*.18,1.21,.20,k+2);
    for(const x of [-w*.43,w*.43]){
      egg(p,x,.25,.44,.35,.30,.34,0xa5a395,12);
      for(let i=0;i<3;i++){
        rod(p,[x,.32,.44],[x+(i-1)*.22,2.50+i*.32,.38],.030,0x779065);
        egg(p,x+(i-1)*.22,2.18+i*.36,.40,.29,.13,.15,0x8aaa62,12);
      }
    }
  }
  return true;
}

function beijingHouse(p,w,d,h,k,detail){
  const brick=k%2?0x8b8583:0x9f9691,stone=0xb9ae9e,red=0x993f2f;
  const opening=w*(k===2?.44:.36),wallHeight=Math.min(2.77,h*.71),entry=(k%3-1)*w*.12;
  const highGate=k===4||k===3;
  const gateY=highGate?3.91:k===5?2.78:3.12;
  const doorHeight=gateY-.36;
  box(p,0,.16,-d*.5,w,.32,d,stone);
  dressedBox(p,0,h*.32,-d*.73,w*.91,h*.64,d*.48,brick,'brick');
  const back=group(p);back.position.z=-d*.49;
  curvedTileRoof(back,w*.93,h*.64,d*.50,.69,0x555657,false);
  for(const side of [-1,1]){
    const edge=side*w/2,inner=entry+side*opening/2;
    const length=Math.abs(edge-inner),center=(edge+inner)*.5;
    dressedBox(p,center,wallHeight*.5,-.18,length,wallHeight,.36,brick,'brick');
    dressedBox(p,center,wallHeight+.06,-.18,length+.12,.17,.55,0x626064,'tile');
    if(detail)for(let j=0;j<Math.floor(length/.20);j++){
      const x=center-length*.5+.106+j*.20;
      cyl(p,x,wallHeight+.12,.065,.068,.068,.15,0x777576,8).rotation.x=PI/2;
    }
    const relief=center+side*length*.10;
    box(p,relief,1.40,.026,Math.min(1.05,length*.74),.88,.063,0x827a76);
    ring(p,relief,1.40,.073,.26,.025,stone,12);

    box(p,entry+side*opening*.49,gateY*.48,-.03,.21,gateY*.96,.29,0x7a4037);
    const drum=ring(p,entry+side*opening*.49,.54,.47,.211,.069,stone,14);drum.rotation.y=side*.28;
    box(p,entry+side*opening*.49,.19,.44,.48,.38,.39,stone);
    redLantern(p,entry+side*opening*.42,gateY-.70,.55);
    if(detail)for(let col=0;col<3;col++)for(let row=0;row<3;row++){
      egg(p,entry+side*(.19+col*opening*.087),1.54+row*.31,.092,.036,.038,.028,0xd6af62,8);
    }
  }
  if(detail)framedDoor(p,entry,doorHeight/2,-.07,opening,doorHeight,0x8e4435,red);
  else box(p,entry,doorHeight/2,-.04,opening,doorHeight,.15,red);
  box(p,entry,doorHeight/2,.053,.055,doorHeight-.07,.038,0x592d2a);
  box(p,entry,.11,.32,opening+.56,.22,.49,stone);
  box(p,entry,gateY-.23,.045,opening+.67,.33,.45,0x437275);
  for(let i=-2;i<=2;i++)box(p,entry+i*opening*.19,gateY-.15,.295,.118,.13,.11,0xd5ad66);
  const gateRoof=group(p);gateRoof.position.set(entry,0,.41);
  curvedTileRoof(gateRoof,opening+.76,gateY,1.51,highGate?1.12:k===5?.54:.69,0x555556,detail);
  return k%3===0;
}

function japanShop(p,w,d,h,k,detail){
  const wood=0x56372d, plaster=k%2?0xb99571:0xe4ccab;
  dressedBox(p,0,h*.5,-d*.5,w,h,d,plaster,'plaster');
  box(p,0,.45,.038,w,.86,.18,wood);
  curvedTileRoof(p,w,h,d,k%2?.78:1.02,0x3f5057,detail);
  const eave=dressedBox(p,0,2.68,.325,w+.16,.125,.96,0x394951,'tile');eave.rotation.x=.29;
  box(p,0,2.55,.765,w+.17,.111,.16,0x5c6b69);
  if(detail)for(let i=0;i<12;i++)box(p,(i-5.5)*w/12,2.71,.32,.058,.07,.91,0x647476).rotation.x=.29;
  for(const x of [-w*.45,-w*.15,w*.16,w*.45])dressedBox(p,x,h*.5,.11,.125,h,.184,wood,'wood');
  for(const y of [2.50,h-.27])box(p,0,y,.14,w,.18,.20,wood);
  if(h>4.00){
    const y=(2.90+h)*.5;
    for(const x of [-w*.26,w*.26]){
      const winH=Math.min(1.62,h-3.17),winW=w*.39;
      box(p,x,y,.086,winW,winH,.08,0x77533f);
      box(p,x,y,.134,winW-.13,winH-.13,.036,0xffdba7);
      for(let i=-2;i<=2;i++)box(p,x+i*winW*.16,y,.160,.036,winH,.044,wood);
      for(let i=-1;i<=1;i++)box(p,x,y+i*winH*.26,.161,winW,.036,.045,wood);
    }
    if(k===3||k===6)box(p,0,y-.83,.18,w*.82,.12,.28,wood);
  }
  dressedBox(p,0,1.45,.16,w*.68,2.28,.18,0xb08260,'wood');
  for(let i=-7;i<=7;i++)box(p,i*w*.044,1.25,.27,.037,1.77,.035,0x4a3a34);
  box(p,0,2.42,.35,w*.74,.16,.65,0x576e68);
  const curtain=[0x425b79,0xb8573c,0xe4c69e,0x718b78][k%4];
  for(let i=0;i<6;i++)box(p,(i-2.5)*w*.112,2.14,.71,w*.106,.60+(i%2)*.038,.035,curtain);
  if(detail){
    // Low timber riser and rows of projecting brackets under the shop roof.
    dressedBox(p,0,.09,.39,w*.77,.18,.56,0x87694e,'wood');
    if(h>4.0){
      const sillY=(2.90+h)*.5-Math.min(1.62,h-3.17)*.5-.13;
      dressedBox(p,0,sillY,.208,w*.87,.10,.38,0x6e4e39,'wood');
      for(let i=0;i<16;i++){
        const x=(i-7.5)*w*.052;
        box(p,x,sillY+.16,.368,.044,.27,.077,i%4===0?0x9b7558:wood);
      }
      box(p,0,sillY+.306,.368,w*.871,.059,.084,wood);
    }
    for(const x of [-w*.41,-w*.20,0,w*.20,w*.41]){
      box(p,x,2.61,.29,.13,.19,.47,wood);
      rod(p,[x,2.47,.12],[x,2.66,.47],.043,wood);
    }
    cyl(p,w*.34,1.98,.53,.157,.19,.46,0xffe4bd,13);
    for(const y of [1.80,2.00,2.18])cyl(p,w*.34,y,.53,.184,.184,.029,0xd6ae79,13);
  }
  return true;
}

function tudorHouse(p,w,d,h,k,detail){
  const beams=0x51443c,fill=k%2?0xf0e0bd:0xded5ba,peak=k%3===0?2.60:1.83+(k%2)*.55;
  const sill=h<4.6?1.35:2.08;
  dressedBox(p,0,sill*.5,-d*.5,w,sill,d,0xb4ab9a,'stone');
  dressedBox(p,0,(h+sill)*.5,-d*.50+.19,w,h-sill,d,fill,'plaster');
  box(p,0,sill+.02,.24,w+.16,.22,.36,beams);
  for(const x of [-w*.44,0,w*.44])rod(p,[x,sill-.37,.023],[x,sill+.03,.38],.083,beams);
  const roof=group(p);roof.position.z=.19;
  streetRoof(roof,w,h,d,peak,0x584f4a,0x6a5d52,detail);
  const front=prism(p,[[-w*.47,h],[0,h+peak-.07],[w*.47,h]],.07,fill);
  front.position.z=.275;
  const edges=[-w*.46,0,w*.46];
  for(const x of edges)dressedBox(p,x,(h+sill)*.5,.304,.155,h-sill,.123,beams,'wood');
  for(const y of [sill,h-.89,h])box(p,0,y,.31,w,.19,.15,beams);
  for(const side of [-1,1]){
    rod(p,[side*w*.46,h,.320],[0,h+peak,.320],.084,beams);
    rod(p,[side*w*.45,sill+.09,.325],[side*w*.11,h-.42,.325],.068,beams);
    rod(p,[side*w*.13,sill+.09,.324],[side*w*.44,h-.42,.324],.061,beams);
    rod(p,[side*w*.39,h+.11,.348],[side*w*.12,h+peak*.73,.348],.060,beams);
    const bay=group(p);bay.position.z=.24;
    glassBay(bay,side*w*.25,(sill+h)*.5,.77,.94,0xcfbda0,0x5a6c70);
  }
  glassBay(p,0,h+.65,.59,.75,0xc9a98a,0x697a77);
  const chimney=k%2?-w*.24:w*.21;
  dressedBox(p,chimney,h+peak*.61,-d*.71,.41,1.32,.42,0xa77760,'brick');
  box(p,chimney,h+peak*.61+.64,-d*.71,.54,.16,.53,0xae7465);
  archedWall(p,-w*.24,0,.13,1.78,2.12,.28,1.91,0xc2ac87);
  dressedBox(p,-w*.24,.90,.045,1.01,1.78,.17,0x6c5446,'wood');
  if(detail)archStones(p,-w*.24,1.376,.278,.534,.14,[0xc0a783,0xd4bd99,0xbca280]);
  glassBay(p,w*.20,1.25,1.43,1.18,0xd2bf9d,0x586965);
  if(detail)for(const side of [-1,1])box(p,side*w*.41,.53,.13,.41,.23,.08,0x8f847a);
  return true;
}

function seoulShop(p,w,d,h,k,detail){
  const frame=[0x775a74,0x67898e,0x85636a,0x9b9995][k%4];
  dressedBox(p,0,h*.5,-d*.5,w,h,d,frame,k%2?'cladding':'brick');
  box(p,0,h+.14,-d*.45,w+.11,.28,d*.93,0xb8bbb0);
  for(let y=3.24;y<h-.66;y+=1.39){
    box(p,0,y-.68,.098,w,.13,.23,0xd3cab7);
    for(const x of [-w*.25,w*.24])glassBay(p,x,y,w*.36,1.03,0xd9c5ad,k%2?0x8a7192:0xd5a982);
  }
  box(p,0,1.15,.084,w-.38,2.08,.15,0x52445a);
  for(const x of [-w*.24,w*.23])skin(box(p,x,1.18,.171,w*.361,1.72,.03,0xd2a56e),'glass',true);
  for(const x of [-w*.41,-w*.12,w*.10,w*.39])box(p,x,1.19,.193,.043,1.77,.043,0x59505b);
  for(let i=-2;i<=2;i++)box(p,i*w*.17,1.15,.178,.054,2.04,.047,0xc1b6a3);
  const accent=[0x5776bb,0xc95451,0x5b6d8f,0xc29147][k%4];
  box(p,0,2.38,.20,w,.36,.37,accent);
  if(h>4.3)box(p,w*.42,3.75,.32,.37,1.63,.49,accent);
  if(k===3||k===6)box(p,-w*.17,h+.49,-d*.69,w*.40,1.11,d*.48,frame);
  if(k%3!==1)roofTank(p,w*.23,h,-d*.62,.38,0xd7aa65);
  for(const x of [-w*.44,w*.44])rod(p,[x,h+.23,-d*.85],[x,h+.23,-.19],.025,0x444d5a);
  rod(p,[-w*.44,h+.23,-.19],[w*.44,h+.23,-.19],.026,0x444d5a);
  if(detail){
    if(h>4.3)for(let i=0;i<3;i++)box(p,w*.42,3.26+i*.45,.58,.18,.25,.031,0xf0d597);
    for(const x of [-w*.39,w*.39]){
      const y=Math.min(5.92,h-.48);
      bevelPanel(p,x,y,.217,.46,.24,.26,.023,0xd2cbc3);
      const fan=ring(p,x-.080,y,.371,.081,.012,0x7a797c,14);
      fan.rotation.z=.18;
      for(let j=-2;j<=2;j++)box(p,x+.072,y+j*.034,.369,.137,.011,.016,0x8b8485);
      rod(p,[x+.16,y-.10,.25],[x+.18,y-.41,.144],.018,0x8a8186);

    }
    awning(p,-w*.22,2.12,w*.49,accent);
    // A recessed entry, kick plate and transom give the shop front real depth.
    const entry=w*.241;
    bevelPanel(p,entry,1.073,.216,w*.28,1.72,.195,.027,0x4e4956);
    skin(box(p,entry,1.08,.328,w*.237,1.38,.037,0xa78578),'glass',true);
    box(p,entry,.35,.352,w*.241,.225,.048,0x735a61);
    box(p,entry,1.08,.357,.033,1.44,.055,0xa28d83);
    rod(p,[entry-.128,.97,.388],[entry-.128,1.17,.388],.022,0xdcc1a0);
    const boxX=-w*.278;
    bevelPanel(p,boxX,.34,.49,w*.24,.35,.30,.037,0x79635d);
    for(let i=0;i<4;i++){
      const bx=boxX+(i-1.5)*w*.047;
      egg(p,bx,.584,.52,.14,.15,.119,i%2?0x788d76:0x8c9c74,9);
    }
  }
  return true;
}

function brownstone(p,w,d,h,k,detail){
  const brick=[0xaa6145,0xb57055,0x955844,0xb06b4b][k%4],stone=0xb89172;
  dressedBox(p,0,h*.5,-d*.5,w,h,d,brick,'brick');
  dressedBox(p,0,.40,.015,w+.12,.80,.17,0x9c7b64,'stone');
  box(p,0,h-.10,-d*.5,w+.19,.31,d+.15,stone);
  box(p,0,h-.37,.13,w+.20,.14,.32,0x744e42);
  if(detail)for(let i=0;i<14;i++)box(p,(i-6.5)*w/14,h-.48,.19,.078,.14,.14,stone);
  for(let y=3.12;y<h-.70;y+=1.42){
    for(let i=-1;i<=1;i++){
      const x=i*w*.269;
      if(i===0&&k%3===2)continue;
      glassBay(p,x,y,.78,1.10,stone,0x58717a);
      box(p,x,y+.64,.166,.99,.12,.16,0xd8b992);
    }
    if(k%3===2){
      bevelPanel(p,0,y,.245,1.45,1.22,.44,.038,brick);
      const bay=group(p);bay.position.z=.460;
      glassBay(bay,0,y,.91,.96,stone,0x63828b);
      for(const side of [-1,1]){
        const wing=group(p);wing.position.set(side*.63,0,.350);wing.rotation.y=side*.58;
        glassBay(wing,0,y,.31,.90,stone,0x536d7a);
      }
      bevelPanel(p,0,y-.62,.247,1.58,.13,.46,.024,stone);
    }
  }
  const door=-w*.22;
  for(let n=0;n<4;n++)box(p,door,.10+n*.114,.70-n*.154,1.19,.25+n*.18,.25+n*.19,stone);
  archedWall(p,door,.37,.095,1.69,2.19,.29,2.02,stone);
  box(p,door,1.43,.063,1.03,2.10,.126,0x4b483e);
  if(detail){
    framedDoor(p,door,1.23,.097,.98,1.62,stone,0x665646);
    archStones(p,door,1.883,.25,.507,.19,[0xc59676,0xb88a70,0xd0a288]);
    for(let i=0;i<4;i++)box(p,door,.236+i*.204,.809-i*.152,1.25,.072,.14,0xbb987e);
  }
  for(const side of [-1,1]){
    const x=door+side*.63;
    box(p,x,.22,.72,.15,.44,.16,stone);
    rod(p,[x,.36,.77],[x,.99,.10],.047,0xa67f62);
  }
  glassBay(p,w*.20,1.31,1.59,1.30,stone,0x667a81);
  if(detail&&k===5)awning(p,w*.20,2.28,w*.44,0xab523a);
  if(k%3!==2){
    if(detail)fireEscape(p,w*.23,h);
    else for(let y=2.66;y<h-.73;y+=1.48)box(p,w*.23,y,.43,1.82,.086,.63,0x303e46);
  }
  if(k!==2&&k!==5)roofTank(p,k%2?w*.22:-w*.23,h,-d*.66,.69,0x85604d);
  if(detail){
    const drain=-w*.449;
    rod(p,[drain,.13,.119],[drain,h-.35,.119],.031,0x6f5747);
    for(let y=.77;y<h-.73;y+=1.38)box(p,drain,y,.112,.091,.026,.103,stone);
  }
  return true;
}

function stoneAvenue(p,w,d,h,k,detail){
  const wall=k%2?0xc7beab:0xb9b29f,trim=0xe5dbc7,base=0xa29383,crown=h-.85;
  box(p,0,.16,-d*.46,w+.12,.32,d*.93,base);
  dressedBox(p,0,(h+2.45)*.5,-d*.5,w,h-2.45,d,wall,'stone');
  dressedBox(p,0,1.22,-d*.59,w,2.44,d*.72,0x9d9385,'stone');
  for(let i=0;i<3;i++){
    const x=(i-1)*w/3;
    archedWall(p,x,0,-.085,w/3,2.54,.43,2.12,wall);
    if(detail)archStones(p,x,2.12-w/10,.157,w/10,.18,[0xc8c0b1,0xd3cbba,0xc3bbac]);
    box(p,x,1.01,-.86,w*.151,2.00,.08,0x535d63);
    for(let y=3.40;y<h-1.34;y+=1.39)glassBay(p,x,y,Math.min(1.03,w*.14),1.05,trim,0x72828b);
    if(k%3===0){
      box(p,x,3.08,.22,w*.224,.13,.47,trim);
      for(let j=-2;j<=2;j++)box(p,x+j*w*.038,3.31,.429,.05,.43,.061,trim);
    }
  }
  for(const x of [-w*.464,-w*.176,w*.176,w*.464]){
    box(p,x,(crown+2.53)*.5,.16,.29,crown-2.53,.31,trim);
    if(detail)for(const offset of [-.076,0,.076]){
      box(p,x+offset,(crown+2.53)*.5,.327,.024,crown-2.72,.026,0xd5c5a9);
    }
    for(const y of [2.64,crown])box(p,x,y,.192,.41,.18,.41,trim);
    if(detail){
      bevelPanel(p,x,2.705,.194,.37,.11,.40,.026,trim);
      bevelPanel(p,x,crown-.13,.192,.39,.12,.37,.026,0xd4c8ad);
    }
  }
  for(const y of [2.48,crown+.26,h-.15]){
    box(p,0,y,-d*.5,w+.27,.22,d+.25,trim);
  }
  box(p,0,h+.21,-d*.56,w*.82,.42,d*.72,wall);
  if(k===3||k===6)box(p,0,h+.59,-d*.58,w*.56,.74,d*.56,wall);
  if(detail)for(let i=0;i<12;i++)box(p,(i-5.5)*w/12,crown+.09,.19,.123,.15,.16,base);
  return false;
}

const HOUSE_STYLES=[gardenHouse,beijingHouse,japanShop,tudorHouse,seoulShop,brownstone,stoneAvenue];
const BUILDING_PROFILES=[
  [[7.6,3.4,0],[5.9,4.0,4.42],[7.35,4.5,3.15],[5.0,3.8,5.54],[8.5,4.65,3.05],[6.2,3.6,0],[6.6,4.8,5.26],[7.45,4.2,3.72]],
  [[7.4,4.4,4.3],[5.65,4.0,3.65],[8.15,5.0,3.17],[6.25,3.8,5.02],[7.9,4.6,4.8],[5.2,3.7,3.7],[5.95,4.8,4.55],[6.9,4.15,3.9]],
  [[6.0,4.0,5.35],[5.25,4.2,4.55],[7.2,4.75,3.10],[5.5,4.6,6.22],[6.8,3.6,3.40],[4.85,3.9,4.76],[6.1,4.3,5.86],[8.15,4.65,3.32]],
  [[5.75,4.45,6.15],[4.85,3.9,4.87],[7.75,4.9,3.82],[6.4,4.45,6.40],[5.35,4.13,4.1],[7.15,5.1,5.25],[4.7,3.8,5.96],[8.0,4.8,4.48]],
  [[5.6,4.5,8.65],[4.6,4.25,5.36],[7.2,4.85,4.1],[6.3,5.28,8.95],[5.85,4.6,6.8],[6.9,5.25,5.50],[5.28,4.85,10.15],[8.7,5.42,3.98]],
  [[5.85,5.0,9.18],[4.55,4.64,7.75],[6.15,5.0,5.78],[7.18,5.37,10.32],[5.23,4.41,8.6],[7.52,5.19,6.28],[4.9,4.8,9.57],[8.24,5.5,10.96]],
  [[8.45,5.29,8.4],[6.19,4.61,7.25],[10.1,5.4,5.5],[8.8,5.7,10.65],[6.7,4.92,8.3],[11.17,5.1,6.65],[8.15,5.8,11.03],[7.9,4.97,9.52]]
];
const BLOCK_RHYTHMS=[
  [0,2,3,-1,4,1,5,6,-2,7],
  [2,0,4,5,-2,1,3,6,-1,7],
  [2,1,6,4,-1,3,0,5,-2,7],
  [2,1,3,-2,6,4,0,-1,5,7],
  [7,1,6,4,-2,5,3,0,-1,2],
  [2,3,4,1,-1,0,6,7,-2,5],
  [5,1,3,-2,2,6,4,-1,0,7]
];
const SETBACKS=[.19,.08,.78,1.47,.28,1.65,.48,.96];

function sideElevation(p,style,w,d,h,variant){
  if(h===0||style===1||(style===0&&variant===4))return;
  const frame=[0xa7a899,0x9c9083,0x795f4d,0x645549,0xc2b5a5,0xb59577,0xd6c6ab][style];
  for(const side of [-1,1]){
    const panel=group(p);
    panel.position.set(side*w*.5,0,-d*.5);
    panel.rotation.y=side*PI/2;
    for(const x of [-d*.43,d*.43])box(panel,x,(h+.13)*.5,.008,.102,h-.27,.069,frame);
    box(panel,0,h-.26,.019,d*.96,.085,.072,frame);
    const rows=style>=4?Math.min(4,Math.floor(h/1.9)):h>4.25?2:1;
    for(let level=0;level<rows;level++){
      const y=style>=4?1.32+level*1.55:(level===0?1.78:h-.94);
      if(y>h-.53)continue;
      const x=level%2===0?-d*.14:d*.17;
      if(style===0||style===2){
        ventLattice(panel,x,y,.62,.76,frame);
      }else{
        glassBay(panel,x,y,.55,style>=4?.81:.67,frame,0x617c7d);
      }
    }
    if(style===2||style===3){
      rod(panel,[-d*.42,.63,.043],[d*.40,Math.min(h-.43,3.47),.043],.035,frame);
      box(panel,0,Math.min(h-.53,3.11),.028,d*.91,.11,.083,frame);
    }else{
      const trimHeight=style>=4?.62:.40;
      for(let row=0;row<3;row++){
        const offset=row%2?.21:0;
        for(let i=0;i<6;i++){
          const x=(i-2.5)*d*.151+offset;
          box(panel,x,trimHeight+row*.126,.016,d*.111,.046,.036,frame);
        }
      }
    }
  }
}

const houseStyles=new Map();

function housePrototypes(style,variant){
  const key=style*8+variant;
  if(!houseStyles.has(key)){
    const [width,depth,height]=BUILDING_PROFILES[style][variant];
    const draw=HOUSE_STYLES[style];
    let plaque=false;
    const shell=solid(null,p=>{
      p.userData.fineDetails=true;
      plaque=draw(p,width,depth,height,variant,true);
      sideElevation(p,style,width,depth,height,variant);
    },buildingFinish());
    const distant=solid(null,p=>draw(p,width,depth,height,variant,false));
    houseStyles.set(key,{width,plaque,shell,distant,open:height===0||(style===0&&variant===4)});
  }
  return houseStyles.get(key);
}

function plazaTree(p,x,z,style,tall){
  const trunk=style===2?0x896b63:0x786854;
  const crowns=[
    [0x71925f,0x95a66a,0x597958],[0x7e9369,0x9ca671,0x68855b],
    [0xc17a8c,0xdf9ca7,0xf1bbb6],[0x738d63,0x99a06b,0x617f5a],
    [0x688c7a,0x83a08b,0x577f72],[0x84a06d,0xa1ae74,0x638662]
  ];
  const crown=crowns[style],span=style<3?1.07:.76;
  rod(p,[x,.11,z],[x-.14,tall*.57,z+.12],.121,trunk,.082,8);
  rod(p,[x-.14,tall*.57,z+.12],[x+.14,tall*.97,z],.088,trunk,.046,8);
  for(const side of [-1,1]){
    const xx=x+side*span*.75,zz=z-side*.32,y=tall*(side<0?.91:.84);
    rod(p,[x-.14,tall*.55,z+.12],[xx,y,zz],.058,trunk,.031,7);
    egg(p,xx,y+.12,zz,span*.78,style===1?.36:.51,.61,crown[0],10);
    egg(p,xx+side*.25,y+.29,zz-.32,span*.57,.36,.49,crown[1],9);
    if(style===0)for(let j=0;j<4;j++){
      const tip=egg(p,xx+(j-1.5)*.26,y-.32-j%2*.18,zz+.18+j*.07,.154,.60+j%2*.12,.154,crown[j%3],8);
      tip.rotation.z=side*.15;
    }
  }
  egg(p,x+.11,tall+.22,z-.03,span*.82,.49,.65,crown[2],10);
}

const pocketStyles=new Map();
function pocketPrototype(style,wide){
  const key=style*2+Number(wide);
  if(!pocketStyles.has(key)){
    const width=FRONTAGE[style].pocket[wide?0:1];
    const model=solid(null,p=>districtPocket(p,style,width,wide),buildingFinish());
    pocketStyles.set(key,model);
  }
  return pocketStyles.get(key);
}

const waterfrontModels=new Map(), districtBackdrops=new Map(), verticalSigns=new Map();
const FRONTAGE=[
  {pocket:[9.4,7.4],setback:1.00,spacing:1.20,backdrop:[132,23],shore:-8.20,paving:0xb2b0a0},
  {pocket:[8.2,6.4],setback:.64,spacing:.62,backdrop:[119,22],shore:-8.70,paving:0xa4a0a0},
  {pocket:[7.2,6.3],setback:.50,spacing:.34,backdrop:[153,22],shore:-9.25,paving:0xa4a3a2},
  {pocket:[9.0,6.6],setback:.94,spacing:.57,backdrop:[126,24],shore:-8.85,paving:0xb3a89b},
  {pocket:[7.6,5.7],setback:.56,spacing:.47,backdrop:[126,27],shore:-8.45,paving:0x9a94a9},
  {pocket:[8.4,6.2],setback:.88,spacing:.44,backdrop:[148,-24],shore:-8.75,paving:0xa39791},
  {pocket:[13.4,8.8],setback:1.62,spacing:1.48,backdrop:[124,26],shore:-8.05,paving:0x939da5}
].map(plan=>({...plan,paving:new T.Color(plan.paving)}));

function verticalSign(label){
  if(!verticalSigns.has(label)){
    const canvas=document.createElement('canvas');canvas.width=96;canvas.height=192;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#f5ca9a';ctx.fillRect(0,0,96,192);
    ctx.strokeStyle='#c4625b';ctx.lineWidth=6;ctx.strokeRect(5,5,86,182);
    ctx.font='bold 43px "Malgun Gothic", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#4d3958';
    const letters=[...label];
    letters.forEach((letter,i)=>ctx.fillText(letter,48,96+(i-(letters.length-1)/2)*44));
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    verticalSigns.set(label,new T.MeshBasicMaterial({map:texture}));
  }
  return verticalSigns.get(label);
}

function buildStyledStreet(scene,index,offset){
  const root=group(scene),tiles=[],facades=[];
  root.position.z=-offset;
  const rhythm=BLOCK_RHYTHMS[index],plan=FRONTAGE[index];
  let distance=4.8;
  for(let n=0;distance<STREET_LENGTH-14;n++){
    const block=Math.floor(n/rhythm.length);
    const phase=block===0?0:Math.floor(streetNoise(block+index*23)*rhythm.length);
    const variant=rhythm[(n+phase)%rhythm.length];
    const width=variant<0?plan.pocket[variant===-2?0:1]:BUILDING_PROFILES[index][variant][0];
    const at=distance+width*.5;
    const setback=variant<0?.94:SETBACKS[variant];
    const front=6.86+plan.setback+setback*(index===2?.51:.82)+streetNoise(n+index*37)*.29;
    distance+=width+plan.spacing*.58+streetNoise(n*2+index*17)*(index===6?.55:.85)+(n%5===3?.42:0);
    if(at+width*.5>STREET_LENGTH-5)break;
    if(variant<0){
      const pocket=pocketPrototype(index,variant===-2).clone();
      pocket.position.set(front+coastCenter(at),.205,-at);
      pocket.rotation.y=-PI/2+coastYaw(at);
      pocket.castShadow=pocket.receiveShadow=true;
      root.add(pocket);tiles.push({model:pocket,at,kind:'pocket'});
      continue;
    }
    const template=housePrototypes(index,variant);
    const house=group(root);
    house.position.set(front+coastCenter(at),.19,-at);
    house.rotation.y=-PI/2+coastYaw(at);
    const shell=template.shell.clone(),distant=template.distant.clone();
    shell.castShadow=shell.receiveShadow=true;
    distant.visible=false;
    house.add(shell,distant);
    let sign;
    if(template.plaque){
      const labels=STREET_STYLES[index].signs;
      const label=labels[(n+variant)%labels.length];
      const y=[2.76,3.21,2.85,2.37,2.52,2.25,2.32][index];
      if(index===4){
        sign=mesh(house,G('Seoul blade sign',()=>new T.PlaneGeometry(.57,1.20)),verticalSign(label),template.width*.42,4.01,.596);
      }else{
        sign=mesh(house,G('themed shop plaque',()=>new T.PlaneGeometry(1.52,.44)),signMaterial(label),0,y,index===2?.716:.34);
      }
    }
    house.userData.facadeDetail={shell,sign,distant};
    tiles.push({model:house,at});
    if(!template.open)facades.push({x:front,at,halfWidth:template.width*.5});
  }
  if(!waterfrontModels.has(index))waterfrontModels.set(index,solid(null,p=>waterfrontAccent(p,index)));
  for(const at of [26,76,144,198]){
    const model=waterfrontModels.get(index).clone();
    model.position.set(coastCenter(at)+plan.shore,index===0?-.79:-.49,-at);
    model.rotation.y=coastYaw(at);
    root.add(model);tiles.push({model,at,kind:'waterfront'});
  }
  if(!districtBackdrops.has(index))districtBackdrops.set(index,solid(null,p=>districtBackdrop(p,index)));
  const [at,x]=plan.backdrop;
  const backdrop=districtBackdrops.get(index).clone();
  backdrop.position.set(coastCenter(at)+x,index===5?-.63:.05,-at);
  backdrop.rotation.y=index===5?-.19:-.55;
  root.add(backdrop);tiles.push({model:backdrop,at,kind:'backdrop'});
  for(let at=24;at<STREET_LENGTH;at+=48){
    const skyline=solid(root,p=>backStreet(p,index,at));
    tiles.push({model:skyline,at,kind:'skyline'});
    const horizon=solid(root,p=>distantDistrict(p,index,at));
    tiles.push({model:horizon,at,kind:'horizon'});
    const lot=solid(root,p=>frontPaving(p,index,at),buildingFinish());
    bendRoadMesh(lot);
    lot.receiveShadow=true;
    tiles.push({model:lot,at,kind:'paving'});
  }
  return {index,offset,root,tiles,facades};
}
