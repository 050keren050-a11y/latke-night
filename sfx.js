/* בורסת השמן — עיצוב קול. הכול נוצר בדפדפן (WebAudio), בלי קבצים.
   רק הקשות, רעשים וצלילי אפקט. בלי כלי נגינה ובלי מנגינה. */
(function(){
"use strict";
const AC = window.AudioContext || window.webkitAudioContext;
const KEY = "bursatShemen.show";
const cfg = Object.assign({ sound:true, beat:false, events:true, tv:false }, (()=>{ try{ return JSON.parse(localStorage.getItem(KEY)||"{}"); }catch(e){ return {}; } })());
function saveCfg(){ try{ localStorage.setItem(KEY, JSON.stringify(cfg)); }catch(e){} }

let ctx=null, master=null, sfxBus=null, beatBus=null, noiseBuf=null;
let unlocked=false;
const listeners=[];

function build(c, dest){
  const comp = c.createDynamicsCompressor();
  comp.threshold.value=-14; comp.ratio.value=5; comp.attack.value=.004; comp.release.value=.2;
  const m = c.createGain(); m.gain.value = 0.9;
  m.connect(comp); comp.connect(dest);
  const sb = c.createGain(); sb.gain.value = 1; sb.connect(m);
  const bb = c.createGain(); bb.gain.value = .5; bb.connect(m);
  const nb = c.createBuffer(1, c.sampleRate*2, c.sampleRate);
  const d = nb.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
  return { m, sb, bb, nb };
}
function ensure(){
  if(ctx || !AC) return !!ctx;
  try{
    ctx = new AC();
    const b = build(ctx, ctx.destination);
    master=b.m; sfxBus=b.sb; beatBus=b.bb; noiseBuf=b.nb;
    master.gain.value = cfg.sound ? .9 : 0;
  }catch(e){ ctx=null; }
  return !!ctx;
}

/* ---------- אבני בניין ---------- */
function env(g, t, a, peak, d){ g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(Math.max(peak,.0002), t+a); g.gain.exponentialRampToValueAtTime(0.0001, t+a+d); }
function tone(c, bus, t, f0, f1, dur, vol, type){
  const o=c.createOscillator(), g=c.createGain(); o.type=type||"sine";
  o.frequency.setValueAtTime(f0,t); if(f1!==f0) o.frequency.exponentialRampToValueAtTime(f1, t+dur);
  env(g,t,.004,vol,dur); o.connect(g); g.connect(bus); o.start(t); o.stop(t+dur+.05);
}
function noise(c, bus, nb, t, o){
  const s=c.createBufferSource(); s.buffer=nb; s.loop=true;
  const f=c.createBiquadFilter(); f.type=o.type||"bandpass"; f.frequency.setValueAtTime(o.f||1500,t); f.Q.value=o.q||1;
  if(o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t+(o.dur||.2));
  const g=c.createGain(); env(g,t,o.a||.003,o.vol||.3,o.dur||.2);
  s.connect(f); f.connect(g); g.connect(bus);
  s.start(t, Math.random()*1.5); s.stop(t+(o.dur||.2)+(o.a||.003)+.05);
}

/* ---------- הצלילים ---------- */
function mk(c, bus, nb){
  const P = {};
  P.kick = (t,v=.9)=>{ tone(c,bus,t,150,42,.28,v,"sine"); noise(c,bus,nb,t,{type:"lowpass",f:900,vol:.12*v,dur:.03}); };
  P.tom  = (t,f=130,v=.5)=>{ tone(c,bus,t,f*1.3,f*.62,.22,v,"sine"); noise(c,bus,nb,t,{type:"bandpass",f:900,q:.8,vol:.1*v,dur:.05}); };
  P.snare= (t,v=.5)=>{ noise(c,bus,nb,t,{type:"bandpass",f:2200,q:.7,vol:v,dur:.14}); tone(c,bus,t,210,150,.09,v*.5,"triangle"); };
  P.clap = (t,v=.5)=>{ [0,.011,.023].forEach(d=>noise(c,bus,nb,t+d,{type:"bandpass",f:1500,q:1.2,vol:v*.7,dur:.05})); noise(c,bus,nb,t+.03,{type:"bandpass",f:1300,q:1,vol:v*.6,dur:.16}); };
  P.hat  = (t,v=.18,open)=>noise(c,bus,nb,t,{type:"highpass",f:7000,q:.5,vol:v,dur:open?.16:.04});
  P.wood = (t,f=1250,v=.35)=>{ tone(c,bus,t,f,f*.9,.05,v,"square"); noise(c,bus,nb,t,{type:"bandpass",f:f*1.4,q:4,vol:v*.4,dur:.03}); };
  P.crash= (t,v=.5)=>{ noise(c,bus,nb,t,{type:"highpass",f:4500,q:.4,vol:v,dur:1.3,a:.002}); noise(c,bus,nb,t,{type:"bandpass",f:3000,q:.5,vol:v*.4,dur:.6}); };
  P.tick = (t,v=.45)=>{ noise(c,bus,nb,t,{type:"bandpass",f:3200,q:5,vol:v,dur:.03}); tone(c,bus,t,1500,1100,.03,v*.5,"square"); };
  P.tock = (t,v=.5)=>{ noise(c,bus,nb,t,{type:"bandpass",f:1500,q:5,vol:v,dur:.04}); tone(c,bus,t,820,600,.05,v*.55,"square"); };
  P.whoosh=(t,dur=.7,v=.4)=>{ noise(c,bus,nb,t,{type:"bandpass",f:250,f2:3500,q:.9,vol:v,dur,a:dur*.55}); };
  P.drop = (t,v=.35)=>{ tone(c,bus,t,420,980,.12,v,"sine"); };
  P.bell = (t,v=.5)=>{ const base=540; [[1,1],[2.4,.55],[3.9,.35],[5.6,.22],[7.5,.12]].forEach(([r,a],i)=>tone(c,bus,t,base*r,base*r*.998,1.4/(1+i*.45),v*a,"sine")); noise(c,bus,nb,t,{type:"highpass",f:5000,vol:v*.25,dur:.06}); };
  P.buzzer=(t,v=.5,dur=.7)=>{ [92,97].forEach(f=>{ const o=c.createOscillator(), g=c.createGain(), lp=c.createBiquadFilter(); o.type="sawtooth"; o.frequency.value=f; lp.type="lowpass"; lp.frequency.value=1100; env(g,t,.01,v*.55,dur); const lfo=c.createOscillator(), lg=c.createGain(); lfo.frequency.value=26; lg.gain.value=.25; lfo.connect(lg); lg.connect(g.gain); o.connect(lp); lp.connect(g); g.connect(bus); o.start(t); o.stop(t+dur+.05); lfo.start(t); lfo.stop(t+dur+.05); }); };
  P.thud = (t,v=.8)=>{ tone(c,bus,t,110,32,.5,v,"sine"); noise(c,bus,nb,t,{type:"lowpass",f:500,f2:80,vol:v*.4,dur:.5}); };
  P.cheer= (t,dur=2.2,v0=.5)=>{ const v=v0*2.4;
    /* קהל: רעש מסונן בשני תדרי תהודה (כמו ״אאאה״ בלי מילים) + מחיאות כפיים אקראיות */
    [[650,3],[1150,3.5],[2700,2]].forEach(([f,q],i)=>noise(c,bus,nb,t,{type:"bandpass",f:f,f2:f*(i===2?1:1.18),q:q,vol:v*(i===2?.25:.6),dur:dur,a:dur*.28}));
    for(let i=0;i<Math.floor(dur*22);i++){ const tt=t+.15+Math.random()*dur*.95; noise(c,bus,nb,tt,{type:"bandpass",f:1200+Math.random()*2200,q:1.3,vol:v*(.18+Math.random()*.25),dur:.045}); }
  };
  P.lose = (t,v=.6)=>{ P.thud(t,v); noise(c,bus,nb,t,{type:"bandpass",f:1800,f2:160,q:1.5,vol:v*.5,dur:1.1}); P.buzzer(t+.05,v*.5,.45); };
  P.drumroll=(t,dur=2,v=.55,end=true)=>{
    let tt=t, n=0;
    while(tt<t+dur){ const p=(tt-t)/dur, gap=.13-.095*p, vv=v*(.35+.65*p);
      P.snare(tt,vv*.55); if(n%3===0) P.tom(tt,100+(n%2)*25,vv*.6); tt+=gap; n++; }
    if(end){ P.crash(t+dur,v*.6); P.kick(t+dur,v*.7); }
    return dur;
  };
  P.alert = (t,v=.5)=>{ for(let i=0;i<6;i++){ const tt=t+i*.12; tone(c,bus,tt,i%2?760:980,i%2?760:980,.1,v*.35,"square"); P.snare(tt,v*.4); } P.kick(t+.72,v); P.crash(t+.72,v*.7); };
  P.coinrise=(t,v=.35)=>{ for(let i=0;i<5;i++) P.drop(t+i*.055,v); };
  P.stamp = (t,v=.7)=>{ P.thud(t,v); P.snare(t,v*.6); noise(c,bus,nb,t,{type:"highpass",f:3000,vol:v*.3,dur:.1}); };
  P.gong = (t,v=.5)=>{ [[1,1],[1.51,.7],[2.26,.5],[3.1,.35]].forEach(([r,a])=>tone(c,bus,t,95*r,95*r*.99,2.4,v*a,"sine")); noise(c,bus,nb,t,{type:"bandpass",f:900,q:.6,vol:v*.3,dur:1.2}); };
  return P;
}

let P=null;
function live(){ if(!ensure()) return null; if(!P) P=mk(ctx,sfxBus,noiseBuf); return P; }
function T(){ return ctx.currentTime+.02; }
function play(fn){ if(!cfg.sound || !unlocked) return; const p=live(); if(!p) return; if(ctx.state==="suspended") ctx.resume(); try{ fn(p, T()); }catch(e){} }

const SFX = {
  cfg, saveCfg,
  get unlocked(){ return unlocked && ctx && ctx.state==="running"; },
  onUnlock(fn){ listeners.push(fn); },
  unlock(){
    if(!ensure()) return;
    const go = ()=>{ if(!unlocked){ unlocked=true; listeners.forEach(f=>{ try{f();}catch(e){} }); } };
    if(ctx.state==="suspended") ctx.resume().then(go).catch(go); else go();
    /* שקט קצר כדי ש-iOS יפתח את הקול באמת */
    try{ const s=ctx.createBufferSource(); s.buffer=ctx.createBuffer(1,1,22050); s.connect(ctx.destination); s.start(0); }catch(e){}
  },
  setSound(on){ cfg.sound=!!on; saveCfg(); if(ctx) master.gain.setTargetAtTime(on?.9:0, ctx.currentTime, .03); if(!on) stopBeat(); else if(cfg.beat) startBeat(); },
  /* אפקטים */
  tick(){ play((p,t)=>p.tick(t)); }, tock(){ play((p,t)=>p.tock(t)); },
  tickTock(i){ play((p,t)=> i%2 ? p.tock(t) : p.tick(t)); },
  bell(){ play((p,t)=>p.bell(t)); },
  buzzer(){ play((p,t)=>p.buzzer(t)); },
  cheer(d){ play((p,t)=>p.cheer(t,d||2.2)); },
  lose(){ play((p,t)=>p.lose(t)); },
  whoosh(d){ play((p,t)=>p.whoosh(t,d||.7)); },
  stamp(){ play((p,t)=>p.stamp(t)); },
  gong(){ play((p,t)=>p.gong(t)); },
  clap(){ play((p,t)=>p.clap(t)); },
  alert(){ play((p,t)=>p.alert(t)); },
  coin(){ play((p,t)=>p.coinrise(t)); },
  drop(){ play((p,t)=>p.drop(t)); },
  pop(){ play((p,t)=>{ p.wood(t,900,.3); }); },
  drumroll(d){ play((p,t)=>p.drumroll(t,d||2)); },
  hit(){ play((p,t)=>{ p.kick(t); p.crash(t,.4); }); },
  win(){ play((p,t)=>{ p.drumroll(t,1.4,.5); p.bell(t+1.45,.6); p.cheer(t+1.45,3.2,.6); p.clap(t+1.45); }); },
  roundStart(){ play((p,t)=>{ p.whoosh(t,.9,.45); p.drumroll(t+.1,1.3,.45); p.bell(t+1.45,.55); p.stamp(t+1.45,.6); }); },
  right(){ play((p,t)=>{ p.bell(t,.55); p.cheer(t+.05,1.6,.45); }); },
  wrong(){ play((p,t)=>{ p.lose(t); }); },
  scoreUp(){ play((p,t)=>{ p.coinrise(t); p.clap(t+.05,.3); }); },
  scoreDown(){ play((p,t)=>{ p.thud(t,.55); p.whoosh(t,.35,.3); }); },
  /* בדיקת איכות: מרנדר צליל לשקט־או־לא בלי רמקול */
  async _render(name, secs){
    const OC = window.OfflineAudioContext||window.webkitOfflineAudioContext;
    const oc = new OC(1, 44100*(secs||3), 44100);
    const b = build(oc, oc.destination);
    const pp = mk(oc, b.sb, b.nb);
    const t=.05;
    const run = {
      drumroll:()=>pp.drumroll(t,2), bell:()=>pp.bell(t), buzzer:()=>pp.buzzer(t), cheer:()=>pp.cheer(t,2.2),
      tick:()=>{pp.tick(t); pp.tock(t+.5);}, lose:()=>pp.lose(t), alert:()=>pp.alert(t), stamp:()=>pp.stamp(t), whoosh:()=>pp.whoosh(t)
    }[name];
    run();
    const buf = await oc.startRendering(); const d = buf.getChannelData(0);
    let pk=0, sum=0; for(let i=0;i<d.length;i++){ const a=Math.abs(d[i]); if(a>pk) pk=a; sum+=d[i]*d[i]; }
    return { name, peak:+pk.toFixed(3), rms:+Math.sqrt(sum/d.length).toFixed(4) };
  }
};

/* ---------- ביט רקע: הקשות בלבד ---------- */
let beatTimer=null, beatStep=0, beatNext=0, beatBpm=100, beatIntensity=0, beatOn=false;
function sched(){
  const p=live(); if(!p) return;
  while(beatNext < ctx.currentTime+.18){
    const s=beatStep%32, t=beatNext, hot=beatIntensity>0;
    const bar=Math.floor(beatStep/16)%4;
    if([0,6,10].includes(s%16) || (hot && s%16===14)) p.kick(t,.85);
    if(s%16===4||s%16===12) p.clap(t,.38);
    if(s%2===0) p.hat(t, (s%4===2)?.16:.09, s%8===6);
    if(s%16===3||s%16===11||(hot&&s%16===7)) p.wood(t, 1100+(s%3)*150, .22);
    if(hot && s%4===3) p.tick(t,.2);
    if(s%16===15 && bar===3){ p.tom(t,120,.45); p.tom(t+60/beatBpm/4*.5,95,.45); }
    if(s===0 && bar===0 && beatStep>0) p.crash(t,.18);
    beatNext += 60/beatBpm/4; beatStep++;
  }
}
function startBeat(){ if(!cfg.sound || !unlocked || beatOn) return; if(!live()) return; beatOn=true; beatStep=0; beatNext=ctx.currentTime+.08; beatBus.gain.setTargetAtTime(.5,ctx.currentTime,.05); beatTimer=setInterval(sched,40); }
function stopBeat(){ beatOn=false; clearInterval(beatTimer); beatTimer=null; }
SFX.setBeat=function(on){ cfg.beat=!!on; saveCfg(); if(on) startBeat(); else stopBeat(); };
SFX.beatIntensity=function(n){ beatIntensity=n; beatBpm = n>1 ? 128 : n>0 ? 112 : 100; };
SFX.onUnlock(()=>{ if(cfg.beat) startBeat(); });

/* פתיחת קול בלחיצה הראשונה בכל מקום */
["pointerdown","touchend","keydown","click"].forEach(ev=>window.addEventListener(ev, ()=>SFX.unlock(), {capture:true}));
window.SFX = SFX;
})();
