function archedWall(p,x,y,z,width,height,depth,rise,color){
  // A real opening cut from the bottom edge. The spring line leaves straight jambs.
  const r=width*.30, spring=rise-r;
  const rim=[[-width/2,0],[-r,0],[-r,spring]];
  for(let i=1;i<=14;i++){
    const angle=PI*(1-i/14);
    rim.push([Math.cos(angle)*r,spring+Math.sin(angle)*r]);
  }
  rim.push([r,0],[width/2,0],[width/2,height],[-width/2,height]);
  const wall=prism(p,rim,depth,color);wall.position.set(x,y,z-depth/2);
  return wall;
}

function curvedTileRoof(p,w,y,d,rise,tint,detail){
  const roof=group(p);
  roof.position.z=-d/2;
  const span=w/2+.19,depth=d/2+.16;
  const height=(x,v)=>y+rise*(1-v)**1.65+.42*(Math.abs(x)/span)**5*v**3;
  const points=[],indices=[],columns=detail?8:4,rows=columns;
  for(let j=0;j<=rows;j++){
    const z=(j*2/rows-1)*depth;
    for(let i=0;i<=columns;i++){
      const x=(i*2/columns-1)*span;
      points.push(x,height(x,Math.abs(z)/depth),z);
      if(i<columns&&j<rows){
        const a=j*(columns+1)+i,b=a+columns+1;
        indices.push(a,b,a+1,a+1,b,b+1);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  skin(mesh(roof,geometry,tint),'tile');
  // Close the curved shell with a soffit and fascia.
  const underside=new T.BufferGeometry();
  const below=points.map((v,i)=>i%3===1?v-.105:v),soffit=[];
  for(let i=0;i<indices.length;i+=3)soffit.push(indices[i],indices[i+2],indices[i+1]);
  const perimeter=[],stride=columns+1;
  for(let i=0;i<rows;i++)perimeter.push(i*stride);
  for(let i=0;i<columns;i++)perimeter.push(rows*stride+i);
  for(let i=rows;i>0;i--)perimeter.push(i*stride+columns);
  for(let i=columns;i>0;i--)perimeter.push(i);
  for(let i=0;i<perimeter.length;i++){
    const a=perimeter[i]*3,b=perimeter[(i+1)%perimeter.length]*3,k=below.length/3;
    for(const j of [a,b])below.push(points[j],points[j+1],points[j+2],points[j],points[j+1]-.105,points[j+2]);
    soffit.push(k,k+1,k+2,k+2,k+1,k+3);
  }
  underside.setAttribute('position',new T.Float32BufferAttribute(below,3));
  underside.setIndex(soffit);
  underside.computeVertexNormals();
  mesh(roof,underside,0x495353);
  rod(roof,[-span,y+rise,0],[span,y+rise,0],.087,0x415052,.087,8);
  const edgeCount=detail?12:6;
  for(const side of [-1,1]){
    for(let i=0;i<edgeCount;i++){
      const a=(i*2/edgeCount-1)*span,b=a+2*span/edgeCount;
      rod(roof,[a,height(a,1)-.045,side*depth],[b,height(b,1)-.045,side*depth],.080,0x39474a);
    }
    for(const x of [-span,span]){
      rod(roof,[x,y+.35,side*(depth-.24)],[x+.20*Math.sign(x),y+.54,side*(depth+.05)],.071,0x364348,.026);
    }
    if(detail)for(let i=0;i<12;i++){
      const x=(i-5.5)*span/6;
      const tileRib=[];
      for(let j=0;j<=4;j++){
        const v=j/4,z=side*depth*v,h=height(x,v);
        tileRib.push(x-.038,h+.017,z,x,h+.056,z,x+.038,h+.017,z);
      }
      const ribGeometry=new T.BufferGeometry(),t=[];
      for(let j=0;j<4;j++)for(let k=0;k<2;k++){
        const a=j*3+k,b=a+3;
        t.push(...(side>0?[a,b,a+1,a+1,b,b+1]:[a,a+1,b,a+1,b+1,b]));
      }
      ribGeometry.setAttribute('position',new T.Float32BufferAttribute(tileRib,3));
      ribGeometry.setIndex(t);ribGeometry.computeVertexNormals();
      mesh(roof,ribGeometry,0x617175);
    }
  }
}

function moonOpening(p,w){
  const r=1.36,y=1.53,z=-.22,d=.44;
  const shape=new T.Shape();
  shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(w/2,1.98);
  shape.quadraticCurveTo(w*.27,1.98,1.35,2.66);
  shape.quadraticCurveTo(0,3.47,-1.35,2.66);
  shape.quadraticCurveTo(-w*.27,1.98,-w/2,1.98);shape.closePath();
  const aperture=new T.Path();
  aperture.absarc(0,y,r,0,TAU,true);
  shape.holes.push(aperture);
  const stone=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:12});
  skin(mesh(p,stone,0xf2ede0,0,0,z-d/2),'plaster');
  ring(p,0,y,.016,r+.018,.085,0xa79f8d,34);
  archStones(p,0,y,.074,r+.071,.125,[0xb8b09d,0xc1b8a6,0xaba18e]);
  const curve=x=>Math.abs(x)>1.63?1.98:3.12-.41*x*x;
  for(let i=0;i<16;i++){
    const a=w*(i/16-.5),b=w*((i+1)/16-.5);
    rod(p,[a,Math.max(1.98,curve(a)),.045],[b,Math.max(1.98,curve(b)),.045],.095,0x445556);
  }
  box(p,0,.080,-.21,w,.16,.56,0xb8ad97);
}

function gardenRock(p,x,z,scale){
  const rock=group(p);rock.position.set(x,0,z);rock.scale.setScalar(scale);
  for(const [xx,y,zz,w,h,d] of [[0,.36,0,.68,.40,.48],[.28,.71,.08,.26,.52,.32],[-.26,.78,-.09,.25,.57,.24],[.06,1.25,-.06,.39,.23,.29]]){
    const lobe=egg(rock,xx,y,zz,w,h,d,0xbcb9a4,9);lobe.rotation.z=xx*.83;
  }
}

function redLantern(p,x,y,z){
  rod(p,[x,y+.25,z],[x,y+.5,z],.018,0x795636);
  egg(p,x,y,z,.213,.245,.206,0xdc4634,12);
  for(const dy of [-.195,.196])cyl(p,x,y+dy,z,.106,.106,.050,0xe7ad62,9);
  box(p,x,y-.32,z,.043,.20,.041,0xd69743);
}

function fireEscape(p,x,h){
  const iron=0x303e46,front=.77;
  let previous=2.66;
  for(let y=2.66;y<h-.73;y+=1.48){
    box(p,x,y,.44,1.82,.084,.68,iron);
    for(let n=0;n<2;n++){
      const z=front-n*.53;
      rod(p,[x-.88,y+.39,z],[x+.88,y+.39,z],.020,iron);
      for(let i=-3;i<=3;i++)rod(p,[x+i*.26,y,z],[x+i*.26,y+.39,z],.014,iron,.014,5);
      if(y>2.7){
        rod(p,[x-.77,previous+.30,z],[x+.77,y+.37,z],.025,iron);
        rod(p,[x-.77,previous-.06,z],[x+.77,y-.06,z],.028,iron);
        rod(p,[x-.05,(previous+y)*.5,z],[x-.05,(previous+y)*.5+.34,z],.015,iron);
      }
    }
    if(y>2.7)for(let i=1;i<7;i++)box(p,x-.77+i*.22,previous+i*(y-previous)/7,.505,.22,.044,.56,iron);
    for(const side of [-1,1])rod(p,[x+side*.78,y-.42,.16],[x+side*.78,y,.65],.028,iron);
    previous=y;
  }
  for(const dx of [-.14,.14])rod(p,[x-.69+dx,1.3,front],[x-.69+dx,2.65,front],.025,iron);
  for(let j=0;j<5;j++)box(p,x-.69,1.48+j*.23,front,.29,.025,.046,iron);
}

function latticeTorii(p,w){
  const red=0xb74634,dark=0x3c4e4b;
  for(const x of [-w*.32,w*.32]){
    cyl(p,x,1.54,-.47,.117,.151,3.02,red,12);
    cyl(p,x,.207,-.47,.162,.183,.42,dark,12);
  }
  box(p,0,2.48,-.47,w*.83,.16,.24,red);
  box(p,0,2.96,-.47,w*.99,.23,.32,red);
  box(p,0,3.105,-.47,w*1.04,.105,.39,dark);
  for(const side of [-1,1])box(p,side*w*.48,3.15,-.47,w*.14,.10,.39,dark).rotation.z=side*.13;
  box(p,0,2.72,-.273,.37,.49,.05,dark);
  box(p,0,2.72,-.237,.26,.33,.035,0xe8bf83);
}

function pointedSpruce(p,x,z,h){
  cyl(p,x,.41,z,.085,.11,.82,0x7e6959,8);
  for(let i=0;i<4;i++){
    const width=h*(.24-i*.048);
    cyl(p,x,h*(.32+i*.165),z,.054,width,h*.40,[0x315e61,0x426e69,0x507e72,0x608b7e][i],10);
  }
}

function stoneTower(p,w,h){
  const stone=0xa89b84, trim=0xc7b79a,d=w*.81,z=-d/2;
  dressedBox(p,0,h/2,z,w,h,d,stone,'stone');
  for(const y of [.19,h*.38,h*.73,h-.18]){
    box(p,0,y,z,w+.29,.22,d+.22,trim);
  }
  box(p,0,h,z,w+.40,.35,d+.39,trim);
  for(const side of [-1,1]){
    const x=side*w*.44;
    for(let y=.35,i=0;y<h-.25;y+=.44,i++){
      const width=i%2?.31:.23;
      box(p,x,y,.025,width,.401,.135,i%2?0xafa18b:0xbcab91);
    }
    for(const y of [.59,h*.33,h*.58]){
      bevelPanel(p,x,y,.108,.31,.16,.26,.032,trim);
    }
    for(const y of [h*.33,h*.62]){
      const sx=side*w*.19;
      box(p,sx,y,.023,.162,.68,.053,0x535750);
      archStones(p,sx,y+.314,.088,.083,.069,[0xbdb094,0xc6ba9f]);
      box(p,sx,y-.36,.105,.285,.085,.20,trim);
    }
  }
  for(let i=-2;i<=2;i++)for(const side of [-1,1]){
    box(p,i*w*.19,h+.36,z+side*d*.51,w*.107,.65,.31,trim);
    if(i>-2&&i<2)box(p,side*w*.51,h+.36,z+i*d*.25,.31,.65,d*.14,trim);
  }
  for(const x of [-w*.21,w*.21]){
    box(p,x,h*.69,.014,.25,h*.19,.062,0x5c6054);
    box(p,x,h*.69-h*.11,.068,.44,.13,.15,trim);
  }
  archedWall(p,0,0,.17,w*.53,2.25,.29,1.95,trim);
  archStones(p,0,1.95-w*.159,.390,w*.159,.154,[0xd0c1a5,0xbbac93,0xc6b79a]);
  box(p,0,1.08,-.03,w*.27,2.17,.087,0x524c45);
}

function roofTank(p,x,y,z,r,color){
  for(const sx of [-1,1])for(const sz of [-1,1]){
    rod(p,[x+sx*r*.66,y,z+sz*r*.66],[x+sx*r*.66,y+r*.74,z+sz*r*.66],.038,0x5e625a);
  }
  cyl(p,x,y+r*1.42,z,r,r,1.34*r,color,12);
  for(const dy of [.85,1.34,1.92])cyl(p,x,y+dy*r,z,r+.028,r+.028,.056,0x625f52,12);
  cyl(p,x,y+r*2.20,z,r*.25,r*1.05,r*.25,0x545c5a,12);
}

function pavilion(p,w,d,y,posts,roofColor){
  for(const x of [-w*.41,w*.41])for(const z of [-d*.88,-d*.12]){
    box(p,x,.31,z,.34,.30,.34,0xb8a88c);
    box(p,x,(y+.52)*.5,z,.15,y-.37,.15,posts);
  }
  box(p,0,.20,-d/2,w,.30,d,0xc6b99a);
  box(p,0,y-.19,-d/2,w,.24,d*.97,posts);
  curvedTileRoof(p,w,y,d,.91,roofColor,false);
}

function districtPocket(p,index,w,wide){
  const depth=wide?7.8:5.4;
  const trees=(x,z)=>plazaTree(p,x,z,index,index===2?3.25:2.85);
  dressedBox(p,0,-.029,-depth/2,w,.053,depth,[0xbab7a2,0xa6a19a,0xbbab91,0xa49374,0x94919b,0x96897c,0xa1a4a1][index],'paving');
  switch(index){
    case 0:
      moonOpening(p,w);
      trees(w*.36,-3.4);
      gardenRock(p,-w*.26,-2.1,1.4);
      if(wide){
        const court=group(p);court.position.z=-3.7;
        pavilion(court,w*.66,3.4,3.1,0x785842,0x425452);
      }else trees(-w*.33,-4.5);
      break;
    case 1:
      for(const side of [-1,1]){
        box(p,side*w*.43,1.19,-depth/2,.39,2.38,depth,0x8e8580);
        box(p,side*w*.43,2.41,-depth/2,.57,.18,depth,0x555957);
        redLantern(p,side*w*.39,1.91,-depth*.34);
      }
      trees(-w*.22,-depth*.72);
      box(p,0,1.34,-depth,w,2.68,.31,0x9d9389);
      box(p,0,1.12,-depth+.21,1.48,2.23,.14,0xae4b38);
      break;
    case 2:
      latticeTorii(p,w*.75);
      for(const side of [-1,1]){
        box(p,side*w*.39,.20,-2.2,w*.17,.40,3.61,0xa49781);
        trees(side*w*.33,-2.37);
      }
      for(let i=0;i<7;i++)box(p,0,.11+i*.095,-.91-i*.46,w*.47,.22+i*.19,.54,0xb0a291);
      break;
    case 3:
      if(wide)stoneTower(p,w*.64,8.5);
      else{
        for(const x of [-w*.31,w*.31]){
          const stall=group(p);stall.position.x=x;
          for(const post of [-.78,.78])box(stall,post,1.09,-.73,.10,2.18,.105,0x6f5240);
          box(stall,0,.76,-.69,1.71,.13,1.09,0x90684c);
          awning(stall,0,2.31,1.89,x<0?0x9b5b4b:0x71846a);
          for(let k=-1;k<=1;k++)egg(stall,k*.39,.94,-.51,.13,.13,.15,0xd49b54,9);
        }
      }
      break;
    case 4:
      for(let i=0;i<12;i++)box(p,0,.09+i*.119,-.40-i*.41,w*.53,.18+i*.238,.45,0xaea1a9);
      for(const x of [-w*.33,w*.33]){
        box(p,x,1.14,-depth*.50,w*.19,2.26,depth*.93,0x676375);
        rod(p,[x,.67,-.39],[x,2.26,-5.11],.046,0xd0b9ae);
        box(p,x,1.12,.026,.28,.72,.11,0xd99d7b);
        box(p,x,1.12,.09,.16,.56,.027,0xffcf91);
      }
      break;
    case 5:
      for(const side of [-1,1]){
        const x=side*w*.36;
        box(p,x,.39,-depth/2,w*.21,.78,depth,0x9d6c57);
        for(let i=0;i<6;i++)box(p,x,.95,-i*.80-.34,.068,.45,.068,0x455052);
        rod(p,[x,1.20,-.19],[x,1.20,-depth+.09],.042,0x465355);
        trees(x,-depth*.70);
      }
      box(p,0,1.12,-depth+.42,w,2.24,.39,0xa0715b);
      box(p,0,1.03,-depth+.66,w*.32,1.98,.16,0x506162);
      break;
    case 6:
      for(const side of [-1,1]){
        const x=side*w*.36;
        box(p,x,.20,-depth*.52,w*.22,.40,depth*.78,0xa59d91);
        pointedSpruce(p,x,-depth*.37,3.7);
        pointedSpruce(p,x,-depth*.73,3.11);
      }
      if(wide){
        cyl(p,0,.27,-depth*.61,1.66,1.92,.54,0xbdb7ac,16);
        cyl(p,0,.564,-depth*.61,1.51,1.51,.035,0x72acb1,16);
        cyl(p,0,.92,-depth*.61,.17,.32,.69,0xc7d6cc,12);
        for(const x of [-.60,.60])egg(p,x,.87,-depth*.61,.061,.35,.062,0xcbe0db,9);
      }
      break;
  }
}

function waterfrontAccent(p,index){
  switch(index){
    case 0:
      for(let i=0;i<12;i++){
        const x=streetNoise(i+20)*2.4,z=-3.9+i*.68,angle=i*2.399;
        const leaf=egg(p,x,.48,z,.29,.026,.24,0x699654,9);
        leaf.rotation.y=angle;
        if(i%3===0)for(let j=0;j<5;j++){
          const a=j*TAU/5+angle;
          const petal=egg(p,x+Math.cos(a)*.075,.59,z+Math.sin(a)*.075,.105,.048,.072,0xe5a6ba,8);
          petal.rotation.y=-a;
        }
      }
      break;
    case 1:
      box(p,0,.45,0,1.90,.82,4.35,0x9b9b8a);
      for(const z of [-1.62,1.62]){
        box(p,0,.98,z,1.76,.17,.19,0xd5cbbb);
        for(const x of [-.67,.67])box(p,x,.83,z,.19,.39,.24,0xc1b9ae);
      }
      plazaTree(p,-.21,0,1,3.91);
      break;
    case 2:
      pavilion(p,3.65,3.74,3.04,0x795548,0x535b64);
      break;
    case 3:
      box(p,0,.34,-1.30,2.20,.13,5.20,0xa18368);
      for(const x of [-.87,.87])for(const z of [-3.45,.75]){
        cyl(p,x,.22,z,.149,.17,1.14,0x6c5543,9);
        cyl(p,x,.60,z,.168,.168,.102,0xbda07b,9);
      }
      cyl(p,0,.73,-2.97,.28,.32,.64,0x8d644b,12);
      break;
    case 4:
      box(p,0,.36,-1.2,2.63,.15,5.10,0x6e7487);
      for(const z of [-3.4,.7]){
        for(const x of [-1.07,1.07])box(p,x,.92,z,.09,1.13,.09,0x4c5468);
        box(p,0,1.40,z,2.25,.068,.08,0xd7a581);
      }
      break;
    case 5:
      for(const x of [-.98,.98])for(const z of [-2.7,1.7])cyl(p,x,.18,z,.155,.166,1.25,0x8e735b,9);
      box(p,0,.55,-.56,2.31,.12,5.25,0x9a8672);
      for(const x of [-1.04,1.04]){
        rod(p,[x,1.19,-2.94],[x,1.19,1.82],.040,0x454f56);
        for(const z of [-2.78,-1.27,.28,1.69])box(p,x,.89,z,.061,.64,.061,0x495561);
      }
      break;
    case 6:
      box(p,0,.37,0,2.79,.74,3.91,0xa7a49b);
      box(p,0,.69,0,2.22,.13,3.42,0x788873);
      pointedSpruce(p,0,.24,3.84);
      break;
  }
}

function districtBackdrop(p,index){
  if(index===0||index===1||index===2){
    const tower=group(p),base=index===1?3.24:1.55;
    const wall=index===1?0x9c8c82:0x9b7862,roof=index===1?0x4d6862:0x49606a;
    if(index===1)archedWall(tower,0,0,0,8.6,base,4.3,2.12,0x89877f);
    else box(tower,0,base*.50,-1.17,4.95,base,3.86,0x9c9a84);
    const tiers=index===1?2:index===0?4:3;
    for(let i=0;i<tiers;i++){
      const w=(index===1?7.1:5.55)-i*.84,y=base+i*1.58;
      box(tower,0,y+.63,-w*.48,w*.77,1.38,w*.69,wall);
      for(const x of [-w*.29,0,w*.29])box(tower,x,y+.73,-w*.132,.28,.69,.08,0x5c5d58);
      curvedTileRoof(tower,w,y+1.26,w*.88,.85,roof,false);
    }
  }else if(index===3){
    for(const x of [-4.48,4.48]){
      const tower=group(p);tower.position.x=x;
      stoneTower(tower,3.52,x<0?8.6:10.1);
    }
    box(p,0,2.09,-1.69,8.32,4.18,2.45,0xb3a18a);
    for(let i=-4;i<=4;i++)box(p,i*.85,4.32,-.83,.42,.53,.39,0xc1b18f);
  }else if(index===4){
    for(let i=0;i<10;i++){
      const h=4+streetNoise(i+5)*6,x=(i-4.5)*2.1;
      box(p,x,h/2,-streetNoise(i+8)*5,1.90,h,2.75,0x8c85a1);
      for(let y=1.7;y<h-.45;y+=1.36)box(p,x,y,1.39-streetNoise(i+8)*5,1.25,.30,.08,0xb8a9b2);
    }
    cyl(p,1.2,8.5,-1.6,.42,.76,13,0x8c819c,10);
    cyl(p,1.2,14.25,-1.6,1.02,.87,1.36,0xc9aaa8,12);
    cyl(p,1.2,15.77,-1.6,.073,.092,2.76,0xa2768e,8);
  }else if(index===5){
    const steel=0x657d91;
    box(p,0,3.1,0,29.0,.49,1.3,steel);
    for(const x of [-9,9]){
      for(const side of [-1,1])box(p,x+side*.68,4.14,0,.36,8.29,.49,steel);
      for(const y of [3.59,5.86,8.16])box(p,x,y,0,1.92,.23,.62,steel);
    }
    const y=x=>4.37+3.79*(Math.abs(x)/9)**2;
    for(let j=0;j<18;j++){
      const a=j-9,b=a+1;
      rod(p,[a,y(a),0],[b,y(b),0],.048,0x536d84);
      rod(p,[a,y(a),0],[a,3.24,0],.030,steel);
    }
  }else{
    const stone=0xc8c3b6,shadow=0xaaa89e;
    for(const [w,y,h,d] of [[16,0,4.5,4.3],[11,4.5,3.5,3.5],[7.2,8,3.2,3],[3.75,11.2,3.57,2.5]]){
      box(p,0,y+h/2,-d/2,w,h,d,stone);
      box(p,0,y+h,-d/2,w+.28,.25,d+.24,0xdfd5c1);
      for(let i=-2;i<=2;i++)box(p,i*w*.175,y+h*.51,.018,w*.051,h*.71,.12,shadow);
    }
    cyl(p,0,15.63,-1.42,.18,.59,1.81,stone,10);
    cyl(p,0,17.42,-1.42,.024,.11,2.70,0x9e9d8c,8);
  }
}

function backStreet(p,style,center){
  const stone=style===6?0xa7a598:style===5?0x9f8c80:0xb4ab91;
  for(let n=0;n<8;n++){
    const at=center-21+n*6,k=at+style*51;
    const block=group(p);
    block.position.set(coastCenter(at)+16.8+streetNoise(k)*4.5,.14,-at);
    block.rotation.y=-PI/2+coastYaw(at);
    box(block,0,.016,-2.9,5.7,.031,6.6,stone);
    if(n%3===0)for(const x of [-2.4,2.4])box(block,x,.18,-.63,.43,.31,.96,0x9f9478);
    if(style===0||style===2){
      if(n%2===0){
        plazaTree(block,-1.3,-.4,style,3.8+streetNoise(k+2)*2.8);
        plazaTree(block,1.9,-1.4,style,3.4+streetNoise(k+9)*2.3);
        const wall=style===0?0xd3ceae:0xaf9272;
        box(block,0,.97,-3.05,5.55,1.93,.25,wall);
        box(block,0,1.97,-3.05,5.65,.15,.38,0x5a6258);
      }else{
        const h=3.5+streetNoise(k+12)*2.2;
        box(block,0,h/2,-1.55,4.81,h,3.1,style===0?0xd0cdbc:0x997c61);
        curvedTileRoof(block,4.92,h,3.11,.81,style===0?0x576565:0x505e62,false);
        for(const x of [-1.24,1.24])box(block,x,h*.65,.038,.76,.74,.076,0x6b6d60);
      }
    }else if(style===1){
      if(n%3===1)plazaTree(block,0,0,1,4.30+streetNoise(k+7)*1.65);
      else{
        const h=2.87+streetNoise(k+2)*1.22;
        box(block,0,h/2,-1.52,5.94,h,3.04,0xa3958c);
        streetRoof(block,5.90,h,3.04,.61,0x686166,0x64616b);
        box(block,0,1.0,.038,1.28,1.97,.125,0x885945);
      }
    }else if(style===3){
      if(n%3===0)plazaTree(block,0,0,3,4.13);
      else{
        const h=3.42+streetNoise(k+8)*2.72;
        box(block,0,h/2,-1.56,4.93,h,3.12,0xc2ad8c);
        streetRoof(block,4.91,h,3.14,1.71,0x6a594d,0x746358);
        box(block,0,h*.6,.028,4.98,.12,.086,0x746052);
        box(block,1.31,h+.34,-2.05,.38,1.38,.35,0x9a795e);
      }
    }else if(style===6&&n%3===0){
      pointedSpruce(block,-1.45,-1.1,5.3);
      pointedSpruce(block,1.57,-.18,4.7);
    }else{
      const h=6.2+streetNoise(k+8)*6.1,w=5.1+streetNoise(k+1)*.92;
      const palette=style===4?[0x8f7993,0x9a8491,0x778c98]:
        style===5?[0x9e786a,0xa57b6b,0x946857]:[0xbcb8ae,0xb0b0aa,0xc4bbac];
      box(block,0,h/2,-1.81,w,h,3.62,palette[n%3]);
      box(block,0,h-.17,-1.81,w+.17,.23,3.76,palette[(n+1)%3]);
      const trim=style===4?0xb7a899:style===5?0xbda88c:0xc9c1ab;
      box(block,0,2.45,.053,w,.14,.17,trim);
      for(let y=3.6;y<h-.65;y+=1.47){
        for(const x of [-w*.28,0,w*.28]){
          box(block,x,y,.025,.67,.76,.055,style===4?0xc5b29f:0x706f6b);
          box(block,x,y-.419,.076,.77,.085,.17,trim);
        }
      }
      if(style===5&&n%2===1)roofTank(block,0,h,-2.10,.54,0x8f7061);
      if(style===6)for(const x of [-w*.41,w*.41])box(block,x,(h+2.46)*.5,.055,.18,h-2.46,.18,trim);
    }
  }
}

function distantDistrict(p,style,center){
  for(let n=0;n<6;n++){
    const at=center-20+n*8,seed=at+style*39;
    const block=group(p),depth=29+streetNoise(seed)*12;
    block.position.set(coastCenter(at)+depth,depth<36?.13:-.59,-at);
    block.rotation.y=-PI/2+coastYaw(at)*.62;
    if(style<4){
      const w=5.1+streetNoise(seed+5)*2.7,h=4.2+streetNoise(seed+9)*3.5;
      const walls=[0xcecdb0,0xa6968b,0xc0a68a,0xbfae8d];
      const roofs=[0x53696a,0x656064,0x59675f,0x786459];
      if(n%3===1){
        egg(block,0,.10,-2.2,4.9,2.00,5.7,0x8d9b76,10);
        plazaTree(block,-1.6,-1.2,style,5.0);
        plazaTree(block,1.9,-3.72,style,5.5);
        continue;
      }
      box(block,0,h/2,-2.2,w,h,4.4,walls[style]);
      if(style===0||style===2)curvedTileRoof(block,w,h,4.4,.79,roofs[style],false);
      else streetRoof(block,w,h,4.4,style===3?1.90:.75,roofs[style],roofs[style]);
      if(style===1)box(block,0,.97,.015,w*.36,1.94,.068,0x8f5947);
      if(style===3){
        box(block,w*.31,h+.60,-2.97,.49,1.63,.44,0x987568);
        for(const x of [-w*.38,w*.38])box(block,x,(h+1.4)*.5,.061,.13,h-1.4,.12,0x756254);
      }
      for(const x of [-w*.29,0,w*.29])box(block,x,h*.69,.027,.61,.75,.072,0x73847a);
      continue;
    }
    const w=(style===6?7.1:5.7)+streetNoise(seed+1)*2.2;
    const h=[0,0,0,0,11.4,15.9,9.8][style]+streetNoise(seed+17)*(style===5?13:9);
    const facade=[
      [0x9a8fa2,0xb29da7,0x818d9c],[0xa38177,0x9a7e79,0xb39587],[0xbcb6a6,0xc7bbab,0xa9acaa]
    ][style-4][n%3];
    const trim=style===6?0xcfc5b0:style===5?0x9c8579:0x6e7c90;
    box(block,0,h*.48,-2.6,w,h*.96,5.2,facade);
    box(block,0,h*.96,-2.6,w+.21,.31,5.38,trim);
    const step=n%3===1?2.8:1.27;
    box(block,0,h*.96+step*.49,-2.63,w*.62,step,3.12,facade);
    for(let level=3.45;level<h*.96-.4;level+=2.16){
      for(const x of [-w*.34,-w*.11,w*.11,w*.34]){
        box(block,x,level,.035,.62,.83,.081,style===4||level>h*.76?0xc7aea1:0x776f70);
      }
      if(style===6)box(block,0,level-.58,.052,w,.072,.13,trim);
    }
    if(style===5&&n%3!==1)roofTank(block,w*.217,h*.96,-3.08,.60,0x7a685f);
    if(style===4&&n%2===0){
      rod(block,[w*.216,h*.99,-1.23],[w*.216,h+2.3,-1.23],.055,trim);
      box(block,w*.216,h+1.52,-1.23,1.27,.055,.071,trim);
    }
    if(style===6)for(const x of [-w*.44,w*.44]){
      box(block,x,h*.465,.085,.26,h*.92,.21,trim);
    }
  }
}

function frontPaving(p,style,center){
  const width=[2.3,2.95,3.55,3.1,4.8,5.3,6.60][style];
  const pavement=[0xc0b598,0xb7aca1,0xcbb599,0xb0a18a,0xbba7a4,0xc0aa96,0xb7b8b3][style];
  for(let offset=-21;offset<24;offset+=6){
    const z=-center-offset;
    dressedBox(p,7.24+width/2,.152,z,width,.037,6,pavement,'paving');
    if(style>=4)dressedBox(p,7.50,.177,z,.17,.015,5.975,style===6?0x838a87:0xa48969,'stone');
  }
}
