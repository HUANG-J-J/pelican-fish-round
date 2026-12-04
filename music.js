'use strict';
// Procedural seaside bossa: electric-piano chords, a soft pad, round bass, brushes and a
// marimba tune that is re-improvised every 8 bars, so a long ride never loops audibly.
// createMusic() exposes the same surface the game used from an <audio> element.
const MUSIC_BPM=88, MUSIC_STEP=60/MUSIC_BPM/4, MUSIC_BAR_STEPS=16, MUSIC_SECTION_BARS=8;
const MUSIC_CHORDS=[ // [bass, voicing] as MIDI notes, one chord per bar
  [41,[57,60,64,67]], // Fmaj9
  [45,[55,60,64,69]], // Am7
  [38,[53,57,60,64]], // Dm9
  [36,[58,62,65,67]], // C9sus4
  [46,[57,62,65,70]], // Bbmaj7
  [45,[55,60,64,67]], // Am7
  [43,[58,62,65,69]], // Gm9
  [36,[58,62,65,67]]  // C9sus4
];
const MUSIC_SCALE=[0,2,4,7,9]; // F major pentatonic: safe over every chord in the loop
const MUSIC_ARRANGEMENT=['groove','tune','tune','break'];
const MUSIC_RHYTHMS=[
  [[0,3],[4,2],[6,4],[12,4]], [[2,2],[4,2],[6,6]], [[0,6],[8,2],[10,2],[12,4]],
  [[0,2],[2,2],[4,4],[10,6]], [[4,4],[8,8]], [[0,4],[6,2],[8,6]]
];

function musicEngine(ctx,destination){
  const hz=midi=>440*Math.pow(2,(midi-69)/12);
  const out=ctx.createGain();out.gain.value=.45;
  const warm=ctx.createBiquadFilter();warm.type='lowpass';warm.frequency.value=7200;
  const glue=ctx.createDynamicsCompressor();
  glue.threshold.value=-20;glue.ratio.value=3;glue.attack.value=.01;glue.release.value=.25;
  out.connect(warm).connect(glue).connect(destination);
  // Dotted-eighth echo, darkened each repeat.
  const send=ctx.createGain();send.gain.value=1;
  const delay=ctx.createDelay(1);delay.delayTime.value=MUSIC_STEP*3;
  const feedback=ctx.createGain();feedback.gain.value=.32;
  const tone=ctx.createBiquadFilter();tone.type='lowpass';tone.frequency.value=2400;
  const wet=ctx.createGain();wet.gain.value=.28;
  send.connect(delay).connect(tone).connect(feedback).connect(delay);tone.connect(wet).connect(out);
  // Gentle tremolo on the electric piano.
  const keys=ctx.createGain();keys.gain.value=1;keys.connect(out);
  const tremolo=ctx.createOscillator(),depth=ctx.createGain();
  tremolo.frequency.value=4.6;depth.gain.value=.12;tremolo.connect(depth).connect(keys.gain);tremolo.start();
  const noise=ctx.createBuffer(1,Math.round(ctx.sampleRate*.5),ctx.sampleRate);
  {const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1}

  function voice(node,t,end){node.start(t);node.stop(end);return node}
  function oscillator(type,frequency){const o=ctx.createOscillator();o.type=type;o.frequency.value=frequency;return o}
  function chain(...nodes){for(let i=1;i<nodes.length;i++)nodes[i-1].connect(nodes[i]);
    nodes[0].onended=()=>nodes.forEach(n=>n.disconnect());return nodes[nodes.length-1]}
  // 声像用几条常驻的共享声道，不给每个音符新建 StereoPanner（手机上节点太多会爆音）
  const buses=new Map();
  function panned(node,pan,destination){
    if(!ctx.createStereoPanner){node.connect(destination);return}
    const key=pan+(destination===keys?'k':'o');
    let bus=buses.get(key);
    if(!bus){bus=ctx.createStereoPanner();bus.pan.value=pan;bus.connect(destination);buses.set(key,bus)}
    node.connect(bus);
  }
  function envelope(t,peak,attack,decay,sustain,release,end){
    const g=ctx.createGain();g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(peak,t+attack);
    g.gain.setTargetAtTime(peak*sustain,t+attack,decay);
    g.gain.setTargetAtTime(0,end,release);
    return g;
  }

  function piano(t,midi,length,velocity,pan){
    const f=hz(midi),end=t+length,stop=end+.9;
    const carrier=oscillator('sine',f),modulator=oscillator('sine',f),index=ctx.createGain();
    index.gain.setValueAtTime(f*1.5*velocity,t);index.gain.exponentialRampToValueAtTime(f*.12,t+.7);
    modulator.connect(index).connect(carrier.frequency);
    const amp=envelope(t,.05*velocity,.006,.45,.35,.22,end);
    panned(chain(carrier,amp),pan,keys);amp.connect(send);
    voice(carrier,t,stop);voice(modulator,t,stop);modulator.onended=()=>{modulator.disconnect();index.disconnect()};
  }
  function pad(t,midi,length){
    const f=hz(midi),end=t+length,stop=end+1.6;
    const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=780;filter.Q.value=.4;
    const amp=envelope(t,.012,.7,1.2,.85,.5,end);filter.connect(amp).connect(out);
    for(const cents of [-7,7]){const o=oscillator('sawtooth',f);o.detune.value=cents;o.connect(filter);
      o.onended=()=>{o.disconnect();if(cents>0){filter.disconnect();amp.disconnect()}};voice(o,t,stop)}
  }
  function bass(t,midi,length,velocity){
    const end=t+length,stop=end+.5,f=hz(midi);
    const body=oscillator('triangle',f),filter=ctx.createBiquadFilter();
    filter.type='lowpass';filter.frequency.setValueAtTime(900,t);filter.frequency.exponentialRampToValueAtTime(260,t+.35);
    chain(body,filter,envelope(t,.16*velocity,.01,.5,.55,.08,end)).connect(out);voice(body,t,stop);
  }
  function marimba(t,midi,length,velocity,pan){
    const f=hz(midi),stop=t+Math.min(1.4,length+.9);
    const tone=oscillator('sine',f),bar=oscillator('sine',f*3.93),barLevel=ctx.createGain();
    barLevel.gain.setValueAtTime(.35,t);barLevel.gain.exponentialRampToValueAtTime(.001,t+.12);
    const amp=ctx.createGain();amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(.065*velocity,t+.004);
    amp.gain.setTargetAtTime(0,t+.004,Math.min(.42,.16+length*.12));
    bar.connect(barLevel).connect(amp);bar.onended=()=>{bar.disconnect();barLevel.disconnect()};
    panned(chain(tone,amp),pan,out);amp.connect(send);voice(tone,t,stop);voice(bar,t,stop);
  }
  function kick(t,velocity){
    const body=oscillator('sine',120);body.frequency.setValueAtTime(120,t);body.frequency.exponentialRampToValueAtTime(46,t+.14);
    const amp=ctx.createGain();amp.gain.setValueAtTime(.2*velocity,t);amp.gain.exponentialRampToValueAtTime(.001,t+.32);
    chain(body,amp).connect(out);voice(body,t,t+.34);
  }
  function brush(t,velocity,length=.05,frequency=6800){
    const src=ctx.createBufferSource();src.buffer=noise;src.playbackRate.value=.9+Math.random()*.2;
    const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.9;
    const amp=ctx.createGain();amp.gain.setValueAtTime(.028*velocity,t);amp.gain.exponentialRampToValueAtTime(.001,t+length);
    panned(chain(src,filter,amp),.25,out);src.start(t,Math.random()*.3);src.stop(t+length+.02);
  }
  function rim(t,velocity){
    const click=oscillator('triangle',1650),amp=ctx.createGain();
    amp.gain.setValueAtTime(.022*velocity,t);amp.gain.exponentialRampToValueAtTime(.001,t+.045);
    panned(chain(click,amp),-.3,out);voice(click,t,t+.06);
  }

  // One improvised tune per section, seeded by its index so it is stable within the section.
  const tunes=new Map();
  function random(seed){return()=>{seed|=0;seed=seed+0x6d2b79f5|0;let x=Math.imul(seed^seed>>>15,1|seed);
    x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296}}
  function tune(section){
    if(tunes.has(section))return tunes.get(section);
    const rnd=random(section*7919+17),pick=list=>list[Math.floor(rnd()*list.length)];
    const scale=[];for(let m=62;m<=84;m++)if(MUSIC_SCALE.includes((m-65+120)%12))scale.push(m);
    const motifs=[pick(MUSIC_RHYTHMS),pick(MUSIC_RHYTHMS),pick(MUSIC_RHYTHMS)];
    const plan=[0,1,0,2,0,1,2,-1];
    let note=pick([69,72,74,77]);const bars=[],first=[];
    plan.forEach((motif,bar)=>{
      const tones=MUSIC_CHORDS[bar][1].map(n=>n+12),notes=[];
      const rhythm=motif<0?[[0,12]]:motifs[motif];
      rhythm.forEach(([step,length],i)=>{
        if(motif===0&&bar>0&&first[i]!=null){notes.push([step,length,first[i]]);return}
        const strong=step%4===0||motif<0;
        const pool=(strong?tones:scale).filter(n=>n>=65&&n<=81);
        const near=pool.filter(n=>Math.abs(n-note)<=(rnd()<.18?7:4)&&n!==note);
        note=pick(near.length?near:pool);
        notes.push([step,length,note]);
      });
      if(bar===0)notes.forEach(([,,n],i)=>first[i]=n);
      bars.push(notes);
    });
    tunes.set(section,bars);if(tunes.size>6)tunes.delete(tunes.keys().next().value);
    return bars;
  }

  // Schedule one sixteenth-note step of the arrangement at audio time t.
  function schedule(step,t){
    const s=MUSIC_STEP,inBar=step%MUSIC_BAR_STEPS,barIndex=Math.floor(step/MUSIC_BAR_STEPS);
    const bar=barIndex%MUSIC_SECTION_BARS,section=Math.floor(barIndex/MUSIC_SECTION_BARS);
    const part=MUSIC_ARRANGEMENT[section%MUSIC_ARRANGEMENT.length];
    const [root,voicing]=MUSIC_CHORDS[bar];
    const swing=inBar%2?s*.12:0,at=t+swing;
    if(inBar===0)voicing.forEach(n=>pad(t,n-12,s*15));
    // Bossa comping: long chord on 1, pushes on the "and" of 2 and 3.
    const comp={0:[6,1],6:[3,.75],10:[4,.85]}[inBar];
    if(comp)voicing.forEach((n,i)=>piano(at+i*.012,n,s*comp[0],comp[1]*(part==='break'?.8:1),(i-1.5)*.25));
    const fifth=root+7;
    const line=part==='break'?{0:[root,7,.8]}:{0:[root,6,1],6:[fifth,2,.75],8:[fifth,6,.9],14:[root,2,.7]};
    if(line[inBar])bass(at,line[inBar][0],s*line[inBar][1],line[inBar][2]);
    if(part!=='break'&&(inBar===0||inBar===10))kick(t,inBar?.7:1);
    if(inBar%2===0)brush(at,part==='break'?.5:inBar%4?1:.6);
    if(part!=='break'&&((bar%2===0&&[0,6,12].includes(inBar))||(bar%2===1&&[4,10].includes(inBar))))rim(at,.8);
    if(part!=='groove'||bar>=4){
      const notes=tune(section)[bar];
      for(const [start,length,midi] of notes)if(start===inBar)
        marimba(at,midi,s*length,part==='break'?.75:1,midi>74?.2:-.1);
    }
  }
  return {schedule,output:out};
}

function createMusic(getContext){
  const LOOKAHEAD=.25;
  let engine=null,level=null,timer=0,step=0,nextTime=0,paused=true;
  function ensure(){
    const ctx=getContext();
    if(!ctx)return null;
    if(!engine){level=ctx.createGain();level.gain.value=0;level.connect(ctx.destination);engine=musicEngine(ctx,level)}
    return ctx;
  }
  function pump(){
    const ctx=getContext();
    if(!ctx||paused)return;
    if(nextTime<ctx.currentTime)nextTime=ctx.currentTime+.05;
    while(nextTime<ctx.currentTime+LOOKAHEAD){engine.schedule(step,nextTime);step++;nextTime+=MUSIC_STEP}
  }
  return {
    loop:true,
    get paused(){return paused},
    get currentTime(){return step*MUSIC_STEP},
    set currentTime(value){step=Math.max(0,Math.round(value/MUSIC_STEP))},
    play(){
      const ctx=ensure();
      if(!ctx)return Promise.reject(new Error('Web Audio unavailable'));
      if(paused){
        paused=false;nextTime=ctx.currentTime+.06;
        level.gain.cancelScheduledValues(ctx.currentTime);
        level.gain.setTargetAtTime(1,ctx.currentTime,.25);
        pump();clearInterval(timer);timer=setInterval(pump,40);
      }
      return ctx.state==='suspended'?ctx.resume():Promise.resolve();
    },
    pause(){
      if(paused)return;
      paused=true;clearInterval(timer);
      const ctx=getContext();
      if(ctx&&level){level.gain.cancelScheduledValues(ctx.currentTime);level.gain.setTargetAtTime(0,ctx.currentTime,.08)}
    }
  };
}
