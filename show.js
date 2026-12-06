/* בורסת השמן — שכבת ההצגה: מסך גדול, קול, מבזקים, מצב בלי מנחה */
(function(){
"use strict";
const SFX = window.SFX, cfg = SFX.cfg;
const $ = (s, r=document) => r.querySelector(s);
const el = (tag, cls, html) => { const e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e; };
const rnd = (a,b) => a + Math.random()*(b-a);
const pick = a => a[Math.floor(Math.random()*a.length)];
const esc = s => String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
let G = null;                       // ממשק המשחק (מוגדר ב-app.js)
const SHOW = window.SHOW = {};
const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

const DROP_SVG = '<svg viewBox="0 0 24 32"><path d="M12 1C17 9 21 14 21 20a9 9 0 0 1-18 0c0-6 4-11 9-19Z" fill="currentColor"/></svg>';
const FLAME_SVG = '<svg viewBox="0 0 22 30"><path d="M11 1C15 8 18 11 18 17a7 7 0 0 1-14 0C4 11 7 8 11 1Z" fill="currentColor"/></svg>';

/* ---------- שכבת אפקטים ---------- */
let fx = null;
function fxLayer(){ if(!fx){ fx = el("div"); fx.id="fx"; document.body.append(fx); } return fx; }
function fly(x, y, html, cls, anim, dur){
  const n = el("div","fx-item "+(cls||""), html);
  n.style.left = x+"px"; n.style.top = y+"px";
  fxLayer().append(n);
  if(reduce){ setTimeout(()=>n.remove(), 600); return n; }
  const a = n.animate(anim, {duration:dur, easing:"cubic-bezier(.2,.7,.3,1)", fill:"forwards"});
  a.onfinish = ()=>n.remove();
  return n;
}
function burst(x, y, kind, n, color, power){
  for(let i=0;i<n;i++){
    const ang = (kind==="up" ? -Math.PI/2 + rnd(-.9,.9) : kind==="down" ? Math.PI/2 + rnd(-.7,.7) : rnd(0,Math.PI*2));
    const dist = rnd(80,260)*(power||1);
    const dx = Math.cos(ang)*dist, dy = Math.sin(ang)*dist + (kind==="up"? -40 : kind==="down" ? 200 : 60);
    const s = rnd(.7,1.5), sz = rnd(16,34);
    fly(x,y, Math.random()<.65?DROP_SVG:FLAME_SVG, "fx-p", [
      {transform:"translate(-50%,-50%) scale(.2) rotate(0deg)", opacity:1},
      {transform:`translate(calc(-50% + ${dx*.7}px), calc(-50% + ${dy*.7}px)) scale(${s}) rotate(${rnd(-120,120)}deg)`, opacity:1, offset:.55},
      {transform:`translate(calc(-50% + ${dx}px), calc(-50% + ${dy + (kind==="up"?160:0)}px)) scale(${s*.8}) rotate(${rnd(-240,240)}deg)`, opacity:0}
    ], rnd(900,1500)).style.cssText += `;width:${sz}px;height:${sz*1.3}px;color:${color || pick(["#d67f26","#f4b04a","#2f6f68","#fbf5e8","#b3402e"])}`;
  }
}
function shake(node, amp, ms){
  if(reduce) return;
  node = node || $("#app");
  const a = amp||14, f=[];
  for(let i=0;i<=10;i++){ const k=1-i/10; f.push({transform:`translate(${rnd(-a,a)*k}px,${rnd(-a,a)*k}px) rotate(${rnd(-1.2,1.2)*k}deg)`}); }
  f.push({transform:"none"});
  node.animate(f, {duration:ms||600, easing:"linear"});
}
function flash(color, ms){
  const v = el("div","fx-flash"); v.style.background = color; document.body.append(v);
  v.animate([{opacity:.0},{opacity:.55, offset:.12},{opacity:0}], {duration:ms||700}).onfinish = ()=>v.remove();
}
SHOW.shake = shake; SHOW.flash = flash; SHOW.burst = burst;

function busy(){ return !!document.querySelector(".curtain,.suspense,.modal-veil"); }
SHOW.busy = busy;

/* ---------- פתיחת שלב: ״וילון״ גדול ---------- */
const ACT_TAG = {
  census:"מי יודע מה חושבת המשפחה?",
  bluff:"כותרות אמיתיות. וגם כאלה שהמצאנו בשירותים.",
  auction:"מכריזים. מהמרים. מתחרטים.",
  chaos:"הלביבה על הכף. הכף ביד רועדת.",
  final:"כל השמן על הכף. אין דרך חזרה."
};
function curtain(act, cb){
  const c = el("div","curtain");
  const flames = Array.from({length:9},(_,i)=>`<i style="--i:${i}">${FLAME_SVG}</i>`).join("");
  c.innerHTML = `<div class="cu-flames">${flames}</div>
    <div class="cu-kicker">שלב ${act.num} מתוך ה׳</div>
    <div class="cu-name">${esc(act.name)}</div>
    <div class="cu-tag">${esc(ACT_TAG[act.id]||"")}</div>`;
  document.body.append(c);
  SFX.roundStart();
  setTimeout(()=>{ shake(c.querySelector(".cu-name"), 10, 500); burst(innerWidth/2, innerHeight/2, "out", 26, null, 1.6); }, 1450);
  let done=false;
  const end = ()=>{ if(done) return; done=true; c.classList.add("out"); setTimeout(()=>{ c.remove(); cb&&cb(); }, 380); };
  c.addEventListener("click", end);
  setTimeout(end, 3100);
}

/* ---------- מתח לפני חשיפה ---------- */
SHOW.suspense = function(text, cb){
  if(document.querySelector(".suspense")) return;
  const s = el("div","suspense", `<div class="su-text">${esc(text)}</div><div class="su-dots"><i></i><i></i><i></i></div>`);
  document.body.append(s);
  SFX.drumroll(2.1);
  const hb = setInterval(()=>shake(s.querySelector(".su-text"), 4, 200), 220);
  setTimeout(()=>{ clearInterval(hb); s.remove(); cb(); }, 2200);
};
SHOW.verdict = function(truth){
  const v = $(".bluff-verdict"); if(!v) return;
  const r = v.getBoundingClientRect(), x = r.left+r.width/2, y = r.top+r.height/2;
  v.classList.add("slam");
  if(truth){ SFX.right(); flash("rgba(47,111,104,.6)"); burst(x,y,"out",30,null,1.5); G.confetti(); shake($("#app"),10,500); }
  else { SFX.wrong(); flash("rgba(179,64,46,.7)",900); burst(x,y,"down",22,"#b3402e",1.2); shake($("#app"),26,800); }
};
SHOW.sold = function(){
  const s = $(".stamp-big"); const r = s ? s.getBoundingClientRect() : {left:innerWidth/2,top:innerHeight/2,width:0,height:0};
  SFX.gong(); SFX.stamp(); flash("rgba(214,127,38,.55)"); shake($("#app"),18,600);
  burst(r.left+r.width/2, r.top+r.height/2, "out", 24, null, 1.3);
  if(s) s.classList.add("slam");
};
SHOW.result = function(good){
  if(good){ SFX.right(); flash("rgba(47,111,104,.5)"); shake($("#app"),10,450); }
  else { SFX.wrong(); flash("rgba(179,64,46,.55)"); shake($("#app"),20,650); }
};
SHOW.finale = function(single){
  if(single){
    SFX.win(); setTimeout(()=>{ G.confetti(); flash("rgba(214,127,38,.6)",1200); shake($("#app"),16,900); }, 1450);
    for(let i=0;i<5;i++) setTimeout(()=>burst(rnd(innerWidth*.2,innerWidth*.8), rnd(innerHeight*.25,innerHeight*.6),"out",22,null,1.5), 1500+i*420);
    setTimeout(()=>G.confetti(), 3200);
  } else SFX.gong();
};

/* ---------- ספירה לאחור גדולה ---------- */
SHOW.timer = function(secs, opts){
  opts = opts || {};
  if(document.querySelector(".show-timer")) return;
  const v = el("div","modal-veil show-timer");
  const box = el("div","st-box");
  box.innerHTML = `<div class="st-title">${esc(opts.title||"השעון של הבורסה")}</div>
    <div class="st-num">${fmt(secs)}</div>
    <div class="st-sub"></div>
    <div class="st-bar"><i></i></div>
    <div class="btn-row st-row"></div>`;
  v.append(box); document.body.append(v);
  const num=$(".st-num",box), sub=$(".st-sub",box), bar=$(".st-bar i",box), row=$(".st-row",box);
  const startB=el("button","btn","התחל"), resetB=el("button","btn-ghost","אפס"), closeB=el("button","btn-ghost","סגור");
  row.append(startB, resetB, closeB);
  let left=secs, running=false, iv=null, pre=0, ended=false, n=0;
  const setBar = ()=>{ bar.style.transition="none"; bar.style.width=(left/secs*100)+"%"; };
  setBar();
  function stop(label){ running=false; clearInterval(iv); startB.textContent=label||"המשך"; SFX.beatIntensity(0); }
  function end(){
    ended=true; stop("שוב"); num.textContent="0:00"; num.classList.add("done"); sub.textContent="נגמר הזמן!";
    box.classList.add("over"); SFX.buzzer(); SFX.hit(); flash("rgba(179,64,46,.75)",1000); shake(box,28,900);
    burst(innerWidth/2, innerHeight/2, "out", 18, "#b3402e", 1.4);
    if(opts.onEnd) opts.onEnd();
  }
  function step(){
    left--; n++; num.textContent = fmt(left);
    bar.style.transition="width 1s linear"; bar.style.width=(left/secs*100)+"%";
    num.classList.remove("pulse"); void num.offsetWidth;
    if(left<=0){ end(); return; }
    SFX.tickTock(n);
    if(left<=10){ num.classList.add("hot","pulse"); sub.textContent = left<=3 ? "ממש עכשיו!" : "הלחץ עולה"; SFX.beatIntensity(2); if(left<=5) shake(box,left<=3?9:5,300); }
    if(left===3) SFX.drumroll(3,.6,false);
  }
  function run(){
    if(running||pre) return;
    if(ended||left<=0){ reset(); }
    /* 3-2-1 לפני הזינוק */
    let c=3; pre=1; startB.textContent="עצור"; num.classList.add("pre"); num.textContent=c; sub.textContent="מתכוננים…"; SFX.pop(); SFX.tock();
    const pi = setInterval(()=>{
      c--; if(c>0){ num.textContent=c; num.classList.remove("pulse"); void num.offsetWidth; num.classList.add("pulse"); SFX.tock(); }
      else { clearInterval(pi); pre=0; num.classList.remove("pre"); num.textContent=fmt(left); sub.textContent="יאללה!"; SFX.bell(); burst(innerWidth/2, innerHeight/2,"out",14,null,1.2);
        running=true; iv=setInterval(step,1000); setBar(); void bar.offsetWidth; bar.style.transition="none"; }
    }, 800);
    box._pre = pi;
  }
  function reset(){ clearInterval(box._pre); pre=0; stop("התחל"); left=secs; ended=false; n=0; num.textContent=fmt(left); num.className="st-num"; sub.textContent=""; box.classList.remove("over"); setBar(); }
  function close(){ clearInterval(iv); clearInterval(box._pre); SFX.beatIntensity(0); v.remove(); document.removeEventListener("keydown", onKey); setTimeout(()=>auto_api.replan(),50); }
  const onKey = e=>{ if(e.key==="Escape") close(); };
  document.addEventListener("keydown", onKey);
  startB.onclick = ()=>{ if(running){ stop(); } else if(pre){ clearInterval(box._pre); pre=0; stop("התחל"); num.classList.remove("pre"); num.textContent=fmt(left); } else run(); };
  resetB.onclick = reset; closeB.onclick = close;
  if(opts.auto) setTimeout(run, 400);
  return {close};
};
function fmt(s){ const m=Math.floor(s/60), r=s%60; return m+":"+String(r).padStart(2,"0"); }

/* ---------- ניקוד: מספרים עפים, פכים רועדים ---------- */
const lastDrops = new WeakMap();
SHOW.scoreDiff = function(S, bar){
  let up=false, down=false, big=false;
  S.teams.forEach((t,i)=>{
    const prev = lastDrops.get(t); lastDrops.set(t, t.drops);
    if(prev===undefined || prev===t.drops) return;
    const d = t.drops - prev, card = bar.children[i]; if(!card) return;
    const r = card.getBoundingClientRect(), x = r.left+r.width/2, y = r.top;
    if(d>0){ up=true;
      card.classList.add("win-pop"); setTimeout(()=>card.classList.remove("win-pop"), 900);
      fly(x, y-6, "+"+d, "fx-num up", [{transform:"translate(-50%,0) scale(.4)",opacity:0},{transform:"translate(-50%,-70px) scale(1.5)",opacity:1,offset:.3},{transform:"translate(-50%,-190px) scale(1.1)",opacity:0}], 1700);
      burst(x, y+10, "up", Math.min(26, 6+d*4), null, 1);
    } else { down=true;
      card.classList.add("lose-hit"); setTimeout(()=>card.classList.remove("lose-hit"), 700);
      fly(x, y-6, "−"+(-d), "fx-num down", [{transform:"translate(-50%,-120px) scale(1.7)",opacity:0},{transform:"translate(-50%,-60px) scale(1.4)",opacity:1,offset:.25},{transform:"translate(-50%,40px) scale(.9)",opacity:0}], 1500);
      burst(x, y+20, "down", Math.min(18, 4+(-d)*3), "#d67f26", .9);
    }
    if(Math.abs(d)>=3) big=true;
  });
  if(up) SFX.scoreUp(); if(down) SFX.scoreDown();
  if(down && !up) flash("rgba(179,64,46,.35)",600);
  if(big) shake($("#app"), 12, 500);
};

/* ---------- בורסה חיה: שורת מבזקים שרצה כל הזמן ---------- */
const FEED = [
  ["שמן","up","4.2%"],["סופגנייה בלי מילוי","down","9%"],["לביבה של סבתא","up","מחיר לא ידוע"],
  ["מדד הדוד: מנמנם","down",""],["ביקוש לסביבונים אמיתיים","up","11%"],["הילד שכבר אכל חמש","up","ללא שליטה"],
  ["כפית","up","בעקבות מחסור"],["נייר סופג","up","כצפוי"],["סבתא מכריזה: ״אל תגעו בשמן״","",""],
  ["אמינות המתכון","down","בשני אחוזים"],["סוכר אבקה על הספה","up","שיא כל הזמנים"],["פך השמן הקטן","up","נס מתמשך"],
  ["תחזית: עוד סבב ועוד סבב","",""],["האיש שאמר ״אני רק טועם״","up","עד חצי מגש"],["כוסות חד־פעמיות","down","נעלמו"],
  ["מבזק: מישהו כבר דיבר על דיאטה, והורחק","",""],["מדד הקריאות ״הוא עוד מסתובב!״","up","12%"],["הלביבה האחרונה","up","מחיר מופקע"]
];
const tk = { el:null, track:null, x:0, html:"", w:0, hot:null, raf:0, last:0 };
function feedHtml(S){
  const items = [];
  if(tk.hot) items.push(`<span class="tk-it hot">⚡ ${esc(tk.hot)}</span>`);
  const sh = FEED.slice().sort(()=>Math.random()-.5).slice(0,9);
  const team = S && S.teams.length ? S.teams.slice().sort((a,b)=>b.drops-a.drops) : [];
  sh.forEach((f,i)=>{
    const [n,dir,extra] = f;
    items.push(`<span class="tk-it">${esc(n)} ${dir? `<b class="${dir}">${dir==="up"?"▲":"▼"}</b>`:""} ${extra?`<em>${esc(extra)}</em>`:""}</span>`);
    if(i%3===1 && team.length){ const t=team[(i/3|0)%team.length]; items.push(`<span class="tk-it team"><i style="background:${t.color}"></i>${esc(t.name)} · ${t.drops} טיפות</span>`); }
  });
  return items.join('<span class="tk-sep">✶</span>');
}
function tkBuild(){
  if(!tk.el) return;
  const S = G.S;
  tk.html = feedHtml(S);
  let h = tk.html; tk.track.innerHTML = `<span class="tk-seg">${h}</span>`;
  const vw = tk.el.querySelector(".tk-view").clientWidth;
  const sw = tk.track.firstChild.getBoundingClientRect().width || 1;
  const reps = Math.max(1, Math.ceil(vw/sw)+1);
  tk.track.innerHTML = Array.from({length:reps*2},()=>`<span class="tk-seg">${h}</span>`).join("");
  tk.w = tk.track.getBoundingClientRect().width/2;
  tk.x = tk.x % (tk.w||1);
}
function tkLoop(ts){
  const dt = Math.min(60, ts - (tk.last||ts)); tk.last = ts;
  if(tk.track && tk.el.style.display!=="none"){
    tk.x += dt * 0.085 * (document.body.classList.contains("tv")?1.4:1);
    if(tk.w && tk.x>=tk.w){ tk.x -= tk.w; tkBuild(); }
    tk.track.style.transform = `translateX(${tk.x}px)`;
  }
  tk.raf = requestAnimationFrame(tkLoop);
}
function tkInit(){
  tk.el = el("div","ticker"); tk.el.style.display="none";
  tk.el.innerHTML = `<div class="tk-label"><i></i>בורסה חיה</div><div class="tk-view"><div class="tk-track"></div></div>`;
  tk.track = $(".tk-track", tk.el);
  $("#app").insertBefore(tk.el, $("#autobar"));
  requestAnimationFrame(tkLoop);
}

/* ---------- מבזקי שוק: אירועים שמפריעים באמצע ---------- */
const lead = S => S.teams.reduce((a,b)=>b.drops>a.drops?b:a);
const last = S => S.teams.reduce((a,b)=>b.drops<a.drops?b:a);
const rndT = S => pick(S.teams);
const EVENTS = [
  { title:"מחסור בשמן!", text:"הספק איחר, התור ארוך, והשמן במחיר זהב. כל קבוצה משלמת טיפה.",
    fx:S=>S.teams.map(t=>[t,-1]) },
  { title:"גשם של טיפות", text:"מישהו שכח את הברז פתוח. מי שתפס, תפס. כל קבוצה מקבלת טיפה.",
    fx:S=>S.teams.map(t=>[t,1]) },
  { title:"מס שמן", text:t=>`פקח הגיע לשולחן. ${t.name} מובילה? אז ${t.name} משלמת שתי טיפות לקופה.`, who:S=>lead(S),
    fx:(S,t)=>{ const d=Math.min(2,t.drops); S.pot+=d; return [[t,-d]]; } },
  { title:"הדוד הגיע עם סופגניות", text:t=>`באיחור של שעה, עם קופסה ביד ובלי התנצלות. ${t.name} בתחתית? הדוד מרחם: שלוש טיפות.`, who:S=>last(S),
    fx:(S,t)=>[[t,3]] },
  { title:"דליפה בפך!", text:t=>`נס בכיוון ההפוך. ${t.name} איבדה שתי טיפות על הרצפה.`, who:S=>rndT(S),
    fx:(S,t)=>[[t,-Math.min(2,t.drops)]] },
  { title:"טיפת מזל", text:t=>`ללא סיבה הגיונית ובלי אישור מהרבנות: ${t.name} מקבלת שלוש טיפות.`, who:S=>rndT(S),
    fx:(S,t)=>[[t,3]] },
  { title:"היפוך בבורסה!", text:(t,S)=>`${lead(S).name} ו${last(S).name} מחליפות פכים. תכלס, זה היה חייב לקרות.`, need:S=>S.teams.length>1 && lead(S).drops>last(S).drops,
    fx:S=>{ const a=lead(S), b=last(S), da=a.drops, db=b.drops; return [[a, db-da],[b, da-db]]; } },
  { title:"שוק קורס", text:"כולם בורחים, הדוד צועק ״תמכרו!״. כל קבוצה עם יותר מ־8 טיפות מאבדת שתיים.", need:S=>S.teams.some(t=>t.drops>8),
    fx:S=>S.teams.filter(t=>t.drops>8).map(t=>[t,-2]) },
  { title:"גנב בשוק", text:t=>`${t.name} הרגישה פתאום קלה בכיס, ואחר כך כבדה. היא לוקחת טיפה מכל קבוצה אחרת.`, who:S=>last(S), need:S=>S.teams.length>1,
    fx:(S,t)=>{ const o=[]; let g=0; S.teams.forEach(x=>{ if(x!==t&&x.drops>0){ o.push([x,-1]); g++; } }); o.push([t,g]); return o; } },
  { title:"סבתא בירכה", text:t=>`היא נגעה בכתף של ${t.name} ואמרה משהו בשקט. ארבע טיפות. אל תשאלו.`, who:S=>rndT(S),
    fx:(S,t)=>[[t,4]] },
  { title:"הקופה התפוצצה", text:"הלביבה נשרפה, והקופה עפה על כל השולחן. מה שהיה בה מתחלק שווה בשווה.", need:S=>S.pot>=S.teams.length,
    fx:S=>{ const each=Math.floor(S.pot/S.teams.length); S.pot-=each*S.teams.length; return S.teams.map(t=>[t,each]); } },
  { title:"בועה!", text:t=>`${t.name} התנפחה יותר מדי. שליש מהשמן שלה מתאדה.`, who:S=>lead(S), need:S=>lead(S).drops>=6,
    fx:(S,t)=>[[t,-Math.floor(t.drops/3)]] },
  { title:"תקלה בסביבון", text:"הסביבון נפל מתחת לספה ובחר בעצמו. כל קבוצה מקבלת או מאבדת טיפה, לפי מצב הרוח של הספה.",
    fx:S=>S.teams.map(t=>[t, Math.random()<.5?1:-1]) }
];
let evBusy=false, lastEv=-1;
SHOW.fireEvent = function(force){
  if(evBusy) return;
  const S = G.S; if(!S.teams.length) return;
  const pool = EVENTS.map((e,i)=>i).filter(i=>i!==lastEv && (!EVENTS[i].need || EVENTS[i].need(S)));
  if(!pool.length) return;
  const idx = (typeof force==="number") ? force : pick(pool);
  const ev = EVENTS[idx]; lastEv = idx; evBusy = true;
  const who = ev.who ? ev.who(S) : null;
  const text = typeof ev.text==="function" ? ev.text(who,S) : ev.text;
  tk.hot = ev.title; tkBuild();
  const v = el("div","modal-veil show-event");
  v.innerHTML = `<div class="ev-box"><div class="ev-bars"></div><div class="ev-label"><i></i>מבזק מהבורסה<i></i></div>
    <div class="ev-title">${esc(ev.title)}</div><div class="ev-text">${esc(text)}</div><div class="ev-chips"></div>
    <div class="btn-row ev-row"><button class="btn primary">המשיכו</button></div></div>`;
  document.body.append(v);
  SFX.alert(); flash("rgba(179,64,46,.7)",900); shake(v.querySelector(".ev-box"),22,700);
  setTimeout(()=>shake(v.querySelector(".ev-title"),12,500), 750);
  const list = ev.fx(S, who);
  const chips = $(".ev-chips", v);
  setTimeout(()=>{ list.filter(([t,d])=>d!==0).forEach(([t,d],i)=>{ setTimeout(()=>{
    const c = el("span","ev-chip "+(d>0?"up":"down"), `${esc(t.name)} <b>${d>0?"+":"−"}${Math.abs(d)}</b>`); chips.append(c); SFX.pop(); }, i*260); }); }, 1500);
  let closed=false;
  const close = ()=>{
    if(closed) return; closed=true;
    v.classList.add("out");
    setTimeout(()=>{
      v.remove(); evBusy=false;
      list.forEach(([t,d])=>{ t.drops = Math.max(0, t.drops + d); });
      G.refresh(); auto_api.replan();
    }, 280);
  };
  $(".btn",v).onclick = close;
  setTimeout(close, 15000);
};
let evClock=0, evNext=rnd(50,80);
function evTick(){
  const S = G.S;
  if(!cfg.events || !S.teams.length || busy() || evBusy) return;
  if(!["census","bluff","auction","chaos"].includes(S.screen)) return;
  if(S.screen==="chaos" && document.querySelector(".show-timer")) return;
  evClock++;
  if(evClock >= evNext){ evClock=0; evNext=rnd(55,95); SHOW.fireEvent(); }
}

/* ---------- מצב בלי מנחה ---------- */
const auto = { on:false, paused:false, left:0, total:0, plan:null, iv:null, bar:null };
function autoPlan(){
  const S = G.S, st = S.step, sc = S.screen, stage = $("#stage");
  const prim = $(".btn.primary", stage);
  const click = ()=>{ const p=$(".btn.primary", $("#stage")); if(p) p.click(); };
  if(sc==="winner") return null;
  if(sc==="setup") return { secs:12, label:"פותחים את הבורסה", run:click };
  if(sc==="actIntro") return { secs:12, label:"מתחילים את השלב", run:click };
  if(sc==="chaos"){
    const ch = G.C.chaos.challenges[st.ch||0];
    if(!st._timed) return { secs:9, label:"קראו את האתגר. הטיימר מתחיל", run:()=>{ st._timed=true; SHOW.timer(ch.secs,{auto:true,title:ch.name}); } };
    return { secs:28, label:"מי הגיע ראשון? מסמנים על המסך", run:click };
  }
  if(sc==="auction" && !st.sold) return { secs:32, label:"המכרז פתוח", calls:true, run:()=>{
      const sel = $("#stage select"); if(sel){ sel.value = Math.floor(Math.random()*sel.options.length); sel.dispatchEvent(new Event("change")); }
      click(); } };
  if($(".pick-teams", stage)) return { secs:24, label:"מסמנים מי צדק ולוחצים ממשיכים", run:click };
  if($(".bluff-vote", stage)) return { secs:20, label:"אמת או בלוף? מכריזים בקול", run:()=>{ const b=$(".bluff-vote .btn-teal"); if(b) b.click(); } };
  if(sc==="census" && !prim) return { secs:22, label:"הרימו ידיים. סופרים את הרוב", run:()=>{ st.phase="teams"; G.render(); } };
  if(prim) return { secs:(sc==="final"?34:16), label:(sc==="final"?"מהמרים. כל ההימורים בקופה":"ממשיכים"), run:click };
  return null;
}
function autoPaint(){
  if(!auto.bar) return;
  const p = auto.plan;
  auto.bar.classList.toggle("on", auto.on);
  if(!auto.on) return;
  $(".ab-label", auto.bar).textContent = !p ? "המשחק נגמר. תודה שסחרתם" : auto.paused ? "מושהה" : p.label;
  $(".ab-time", auto.bar).textContent = (p && !auto.paused) ? Math.max(0,Math.ceil(auto.left)) : "";
  $(".ab-fill", auto.bar).style.width = p ? (auto.left/auto.total*100)+"%" : "0%";
}
const auto_api = {
  replan(){
    if(!G) return;
    clearInterval(auto.iv);
    auto.plan = auto.on ? autoPlan() : null;
    if(auto.plan){ auto.total = auto.left = auto.plan.secs; }
    autoPaint();
    if(!auto.on) return;
    auto.iv = setInterval(()=>{
      if(!auto.plan || auto.paused || busy()) return;
      auto.left -= .25;
      const p = auto.plan;
      if(p.calls){ const r=Math.ceil(auto.left);
        if(Math.abs(auto.left-10)<.13){ SFX.hit(); announce("פעם אחת…"); } if(Math.abs(auto.left-5)<.13){ SFX.hit(); announce("פעמיים…"); } if(Math.abs(auto.left-2)<.13){ SFX.drumroll(1.6,.5,false); announce("ונמכר!"); } }
      if(auto.left<=5.01 && Math.abs(auto.left-Math.round(auto.left))<.13 && auto.left>0.1 && !p.calls) SFX.tickTock(Math.round(auto.left));
      autoPaint();
      if(auto.left<=0){ clearInterval(auto.iv); const run=p.run; auto.plan=null; try{ run(); }catch(e){} setTimeout(()=>auto_api.replan(), 120); }
    }, 250);
  }
};
function announce(text){
  const a = el("div","announce", esc(text)); document.body.append(a);
  a.animate([{opacity:0,transform:"translate(-50%,-50%) scale(.5)"},{opacity:1,transform:"translate(-50%,-50%) scale(1.1)",offset:.2},{opacity:1,transform:"translate(-50%,-50%) scale(1)",offset:.75},{opacity:0,transform:"translate(-50%,-50%) scale(1.3)"}],{duration:1500}).onfinish=()=>a.remove();
}
SHOW.setAuto = function(on){
  auto.on = !!on; auto.paused = false;
  if(on){ SFX.unlock(); }
  applyTv(); auto_api.replan(); G.renderTopbar();
};
window.SHOW.auto = auto;
/* כל נגיעה על המסך מאריכה את הזמן, כדי שאף אחד לא ייקטע באמצע */
document.addEventListener("pointerdown", e=>{
  if(auto.on && auto.plan && !e.target.closest("#autobar,.topbar")) auto.left = auto.total;
}, true);

/* ---------- מסך מלא, טלוויזיה, בקרות ---------- */
function applyTv(){
  const fs = !!(document.fullscreenElement || document.webkitFullscreenElement);
  const tv = (fs || auto.on || cfg.tv || innerWidth >= 1500) && innerWidth >= 900;
  document.documentElement.classList.toggle("tv", tv);
  document.body.classList.toggle("tv", tv);
  document.body.classList.toggle("is-fs", fs);
  if(tk.el) setTimeout(tkBuild, 60);
  setTimeout(()=>{ if(typeof fit==="function") fit(); }, 80);
}
let wl=null;
async function keepAwake(on){ try{ if(on && navigator.wakeLock){ wl = await navigator.wakeLock.request("screen"); } else if(wl){ wl.release(); wl=null; } }catch(e){} }
SHOW.toggleFs = function(){
  const d=document, r=d.documentElement;
  if(d.fullscreenElement||d.webkitFullscreenElement){ (d.exitFullscreen||d.webkitExitFullscreen).call(d); }
  else { const f=r.requestFullscreen||r.webkitRequestFullscreen; if(f){ try{ const p=f.call(r); if(p&&p.catch) p.catch(()=>{}); }catch(e){} } }
};
document.addEventListener("fullscreenchange", ()=>{ applyTv(); keepAwake(!!document.fullscreenElement); G&&G.renderTopbar(); });
window.addEventListener("resize", applyTv);
const canFs = !!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen);

const ICON = {
  on:'<svg viewBox="0 0 40 40" fill="none"><path d="M8 16h6l8-7v22l-8-7H8z" fill="#22303a"/><path d="M27 14c3 3 3 9 0 12M31 10c5 5 5 15 0 20" stroke="#22303a" stroke-width="2.4" stroke-linecap="round"/></svg>',
  off:'<svg viewBox="0 0 40 40" fill="none"><path d="M8 16h6l8-7v22l-8-7H8z" fill="#22303a"/><path d="M27 15l9 10M36 15l-9 10" stroke="#b3402e" stroke-width="2.8" stroke-linecap="round"/></svg>',
  fs:'<svg viewBox="0 0 40 40" fill="none" stroke="#22303a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 15V9h6M31 15V9h-6M9 25v6h6M31 25v6h-6"/></svg>',
  fsx:'<svg viewBox="0 0 40 40" fill="none" stroke="#22303a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 9v6H9M25 9v6h6M15 31v-6H9M25 31v-6h6"/></svg>',
  menu:'<svg viewBox="0 0 40 40" fill="none" stroke="#22303a" stroke-width="2.8" stroke-linecap="round"><path d="M10 13h20M10 20h20M10 27h20"/></svg>'
};
SHOW.controls = function(tb){
  const wrap = el("div","show-ctl");
  const snd = el("button","icon-btn snd"+(cfg.sound?"":" off"));
  snd.title = cfg.sound ? "קול דולק (לחיצה = השתקה)" : "קול מושתק"; snd.setAttribute("aria-label", snd.title);
  snd.innerHTML = cfg.sound ? ICON.on : ICON.off;
  snd.onclick = ()=>{ SFX.setSound(!cfg.sound); if(cfg.sound) setTimeout(()=>SFX.bell(),80); G.renderTopbar(); };
  wrap.append(snd);
  if(canFs){
    const f = el("button","icon-btn");
    const isFs = !!document.fullscreenElement;
    f.title = isFs ? "יציאה ממסך מלא (F)" : "מסך מלא (F)"; f.setAttribute("aria-label", f.title);
    f.innerHTML = isFs ? ICON.fsx : ICON.fs; f.onclick = SHOW.toggleFs; wrap.append(f);
  }
  const ab = el("button","auto-btn"+(auto.on?" on":""), auto.on ? "■ עוצרים מצב אוטו" : "▶ מצב בלי מנחה");
  ab.onclick = ()=>SHOW.setAuto(!auto.on);
  wrap.append(ab);
  const m = el("button","icon-btn"); m.title="הגדרות הופעה"; m.setAttribute("aria-label","הגדרות הופעה"); m.innerHTML = ICON.menu;
  m.onclick = openPanel; wrap.append(m);
  tb.append(wrap);
};
function openPanel(){
  const v = el("div","modal-veil");
  const m = el("div","modal show-panel");
  v.append(m); document.body.append(v);
  const close = ()=>{ v.remove(); G.renderTopbar(); };
  v.addEventListener("click", e=>{ if(e.target===v) close(); });
  m.innerHTML = `<h3>הגדרות הופעה</h3>`;
  const sw = (label, sub, get, set)=>{
    const r = el("label","sw-row"); r.innerHTML = `<span class="sw-t"><b>${label}</b><small>${sub}</small></span><input type="checkbox"><i class="sw-i"></i>`;
    const inp = $("input",r); inp.checked = get(); inp.onchange = ()=>set(inp.checked); m.append(r);
  };
  sw("צלילים","תופים, פעמון, זמזם, קהל וטיק־טק. בלי כלי נגינה", ()=>cfg.sound, v=>{ SFX.setSound(v); if(v) SFX.bell(); });
  sw("ביט רקע","הקשות בלבד, בלי מנגינה", ()=>cfg.beat, v=>{ SFX.setBeat(v); });
  sw("מבזקי שוק אוטומטיים","אירועים פתאומיים באמצע המשחק ששוברים את התוצאה", ()=>cfg.events, v=>{ cfg.events=v; SFX.saveCfg(); });
  sw("מצב טלוויזיה","אותיות גדולות ופריסה למסך רחב", ()=>cfg.tv, v=>{ cfg.tv=v; SFX.saveCfg(); applyTv(); });
  const row = el("div","btn-row");
  const now = el("button","btn","⚡ מבזק עכשיו");
  now.onclick = ()=>{ close(); setTimeout(()=>SHOW.fireEvent(), 120); };
  const c = el("button","btn-ghost","סגור"); c.onclick = close;
  row.append(now,c); m.append(row);
  m.append(el("p","host-tip","קיצורים: F מסך מלא · M השתקה · B ביט · E מבזק · A מצב בלי מנחה · T טיימר"));
}

/* ---------- התאמה למסך: בטלוויזיה אין גלילה, אז מקטינים עד שהכול נכנס ---------- */
function fit(){
  const st = $("#stage"); if(!st) return;
  let w = st.querySelector(":scope > .fit");
  if(!document.body.classList.contains("tv")){ if(w){ while(w.firstChild) st.insertBefore(w.firstChild, w); w.remove(); } return; }
  if(!w){ w = el("div","fit"); while(st.firstChild) w.append(st.firstChild); st.append(w); }
  w.style.zoom = 1; w.style.width = "100%";
  const cs = getComputedStyle(st);
  const avail = st.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 24;
  const need = w.scrollHeight;
  const z = need > avail ? Math.max(.35, avail/need) : 1;
  w.style.zoom = z; w.style.width = (100/z)+"%";
}
SHOW.fit = fit;
window.addEventListener("resize", ()=>setTimeout(fit,60));

/* ---------- חיווט ---------- */
let lastKey = null, first = true;
SHOW.onRender = function(S){
  if(!tk.el) return;
  const hasT = S.teams.length>0;
  tk.el.style.display = hasT ? "" : "none";
  if(hasT && !tk.html) tkBuild();
  const key = S.screen + ":" + S.actIdx;
  const prev = lastKey; lastKey = key;
  if(first){ first=false; }
  else if(S.screen==="actIntro" && key!==prev){ curtain(G.C.acts[S.actIdx], ()=>auto_api.replan()); }
  document.body.dataset.screen = S.screen;
  fit(); setTimeout(fit,160); if(document.fonts&&document.fonts.ready) document.fonts.ready.then(fit);
  auto_api.replan();
};
document.addEventListener("click", e=>{
  if(e.target.closest(".opt,.chip,.tc-btn,.stepper button,.bluff-vote .btn")) SFX.pop();
}, true);
document.addEventListener("keydown", e=>{
  if(e.target.matches("input,textarea,select")) return;
  const k = e.key.toLowerCase();
  if(k==="f"||k==="\u05db"){ SHOW.toggleFs(); }
  if(k==="m"||k==="\u05e6"){ SFX.setSound(!cfg.sound); G.renderTopbar(); }
  if(k==="b"||k==="\u05e0"){ SFX.setBeat(!cfg.beat); }
  if(k==="e"||k==="\u05e7"){ if(!busy()) SHOW.fireEvent(); }
  if(k==="a"||k==="\u05e9"){ SHOW.setAuto(!auto.on); }
});

/* רמז לפתיחת קול: הדפדפנים חוסמים קול עד לחיצה ראשונה */
function hint(){
  const h = el("div","snd-hint","🔊 לחיצה אחת בכל מקום במסך, והקול נפתח");
  h.id="snd-hint"; $("#app").insertBefore(h, $("#app").firstChild);
  const upd = ()=>{ h.style.display = (cfg.sound && !SFX.unlocked) ? "" : "none"; };
  upd(); SFX.onUnlock(()=>{ upd(); setTimeout(upd, 300); });
  setInterval(upd, 800);
}

SHOW.init = function(game){
  G = game;
  tkInit(); hint(); applyTv();
  auto.bar = $("#autobar");
  $(".ab-pause", auto.bar).onclick = ()=>{ auto.paused = !auto.paused; $(".ab-pause", auto.bar).textContent = auto.paused ? "המשך" : "השהיה"; autoPaint(); };
  setInterval(evTick, 1000);
  document.addEventListener("visibilitychange", ()=>{ if(document.visibilityState==="visible" && document.fullscreenElement) keepAwake(true); });
};
SHOW.cfg = cfg;
SHOW.events = EVENTS;
})();
