/* בורסת השמן — מנוע המשחק */
(function(){
"use strict";
const C = CONTENT;
const $ = (s, r=document) => r.querySelector(s);
const el = (tag, cls, html) => { const e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e; };
const esc = s => String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

const TEAM_COLORS = ["#2f6f68","#d67f26","#b3402e","#40525e","#8a6d3b","#6b4f2a"];
const SAVE_KEY = "bursatShemen.v1";
const SHOW = window.SHOW, SFX = window.SFX;

/* ---------- מצב ---------- */
let S = null;
function freshState(){
  return {
    screen:"setup", actIdx:-1,
    teams:[], pot:0,
    step:{},           // מצב פנים־שלבי
    count:4
  };
}
function save(){ try{ localStorage.setItem(SAVE_KEY, JSON.stringify(S)); }catch(e){} }
function load(){ try{ const s=localStorage.getItem(SAVE_KEY); if(s){ const p=JSON.parse(s); if(p && p.teams) return p; } }catch(e){} return null; }

function newTeam(name, i){
  return { name, drops:8, color:TEAM_COLORS[i%TEAM_COLORS.length],
           miracleUsed:false, miracleArmed:false, doubleNext:false, immunity:false };
}

/* הוספת/הורדת טיפות עם מכפילי נס */
function applyDelta(t, delta, opts={}){
  let d = delta;
  if(t.miracleArmed){
    d = d>0 ? d*8 : d*2;
    t.miracleArmed=false; t.miracleUsed=true;
  }
  if(d>0 && t.doubleNext){ d*=2; t.doubleNext=false; }
  t.drops = Math.max(0, t.drops + d);
  return d;
}
function leaderTeam(exclude){
  let best=null;
  for(const t of S.teams){ if(t===exclude) continue; if(!best || t.drops>best.drops) best=t; }
  return best;
}

/* ---------- מבנה כללי ---------- */
function render(){
  renderTopbar();
  renderScorebar();
  const st = $("#stage"); st.innerHTML="";
  SCREENS[S.screen](st);
  save();
  SHOW.onRender(S);
  window.scrollTo({top:0});
}

function renderTopbar(){
  const tb = $("#topbar"); tb.innerHTML="";
  const brand = el("div","brand");
  brand.append(el("span","stamp-mini","ערב לביבות"));
  brand.append(el("span","brand-name", C.site.title));
  tb.append(brand);
  if(S.teams.length){
    const stamps = el("div","act-stamps");
    C.acts.forEach((a,i)=>{
      const s = el("span","act-stamp"+(i<S.actIdx?" done":i===S.actIdx?" now":""), a.num);
      s.title = a.name;
      stamps.append(s);
    });
    tb.append(stamps);
  }
  tb.append(el("div","top-spacer"));
  if(S.teams.length){
    const pot = el("div","pot-chip");
    pot.append(el("span","", C.pot.name));
    pot.append(el("b","", String(S.pot)));
    tb.append(pot);
  }
  const dBtn = el("button","icon-btn");
  dBtn.title = C.dreidel.title;
  dBtn.innerHTML = `<svg viewBox="0 0 40 40" fill="none"><path d="M20 6 L32 12 L32 26 L20 34 L8 26 L8 12 Z" stroke="#22303a" stroke-width="2.2" fill="#fbf5e8"/><path d="M20 2 v4 M20 34 v4" stroke="#22303a" stroke-width="2.4" stroke-linecap="round"/><text x="20" y="25" text-anchor="middle" font-family="Suez One" font-size="15" fill="#22303a">נ</text></svg>`;
  dBtn.onclick = () => openDreidel();
  tb.append(dBtn);
  const tBtn = el("button","icon-btn");
  tBtn.title = "טיימר (T)";
  tBtn.innerHTML = `<svg viewBox="0 0 40 40" fill="none"><circle cx="20" cy="22" r="12" stroke="#22303a" stroke-width="2.2" fill="#fbf5e8"/><path d="M20 15 v7 l5 3" stroke="#d67f26" stroke-width="2.6" stroke-linecap="round"/><path d="M16 6 h8 M20 6 v4" stroke="#22303a" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  tBtn.onclick = () => openTimer(60);
  tb.append(tBtn);
  SHOW.controls(tb);
}

function jugSVG(t){
  const max = Math.max(8, ...S.teams.map(x=>x.drops));
  const lvl = Math.min(1, t.drops/max);
  const fillH = Math.round(34*lvl);
  const y = 44 - fillH;
  return `<svg class="jug-svg" viewBox="0 0 40 52">
    <defs><clipPath id="jc${S.teams.indexOf(t)}"><path d="M14 6 h12 v6 c6 3 9 8 9 15 c0 12 -7 21 -15 21 c-8 0 -15 -9 -15 -21 c0 -7 3 -12 9 -15 Z"/></clipPath></defs>
    <path d="M14 6 h12 v6 c6 3 9 8 9 15 c0 12 -7 21 -15 21 c-8 0 -15 -9 -15 -21 c0 -7 3 -12 9 -15 Z"
      fill="rgba(251,245,232,.08)" stroke="rgba(251,245,232,.7)" stroke-width="1.6"/>
    <rect x="4" y="${y}" width="32" height="${fillH}" fill="${t.color}" clip-path="url(#jc${S.teams.indexOf(t)})"/>
    <rect x="16" y="1" width="8" height="6" rx="2" fill="rgba(251,245,232,.7)"/>
  </svg>`;
}

function renderScorebar(){
  const bar = $("#scorebar"); bar.innerHTML="";
  if(!S.teams.length){ bar.style.display="none"; return; }
  bar.style.display="flex";
  for(const t of S.teams){
    const card = el("div","jug-card"+(t.miracleArmed?" miracle-armed":""));
    card.style.setProperty("--chip", t.color);
    card.append(el("div","jname", esc(t.name)));
    const jw = el("div"); jw.innerHTML = jugSVG(t); card.append(jw);
    card.append(el("div","jug-drops", String(t.drops)));
    if(t.miracleArmed) card.append(el("span","miracle-flag","נס"));
    if(t.immunity) card.append(el("span","badge-flag","חסינות"));
    if(t.doubleNext) card.append(el("span","badge-flag","×2"));
    let pressTimer=null, longPressed=false;
    card.addEventListener("pointerdown", ()=>{ longPressed=false; pressTimer=setTimeout(()=>{ longPressed=true; openHostPanel(t); }, 550); });
    ["pointerup","pointerleave","pointercancel"].forEach(ev=>card.addEventListener(ev, ()=>clearTimeout(pressTimer)));
    card.addEventListener("click", ()=>{
      if(longPressed) return;
      applyDelta(t, 1);
      card.classList.add("bump"); setTimeout(()=>card.classList.remove("bump"), 420);
      save(); renderScorebar();
    });
    bar.append(card);
  }
  SHOW.scoreDiff(S, bar);
}

/* ---------- מסכים ---------- */
const SCREENS = {};

/* --- פתיחה --- */
SCREENS.setup = st => {
  const hero = el("div","hero");
  const flames = el("div","flame-row");
  for(let i=0;i<8;i++) flames.innerHTML += `<svg viewBox="0 0 22 30"><path d="M11 1 C15 8 18 11 18 17 a7 7 0 0 1 -14 0 C4 11 7 8 11 1 Z" fill="${i%2? '#d67f26':'#2f6f68'}" opacity="${0.45+ i*0.06}"/></svg>`;
  hero.append(flames);
  hero.append(el("div","kicker", C.site.kicker));
  hero.append(el("h1","h-title", C.site.title));
  hero.append(el("div","tagline", C.site.tagline));
  hero.append(el("div","fineprint", C.site.fineprint));
  hero.append(el("div","hero-rule", C.site.startRule));
  st.append(hero);

  const setup = el("div","setup");
  setup.append(el("h3","", C.site.teamsLabel));
  const tc = el("div","teamcount");
  for(let n=2;n<=6;n++){
    const b = el("button","tc-btn"+(S.count===n?" on":""), String(n));
    b.onclick = ()=>{ S.count=n; render(); };
    tc.append(b);
  }
  setup.append(tc);
  const inputs = el("div","team-inputs");
  for(let i=0;i<S.count;i++){
    const inp = document.createElement("input");
    inp.value = C.site.teamNames[i] || ("קבוצה "+(i+1));
    inp.maxLength = 18;
    inp.dataset.idx = i;
    inputs.append(inp);
  }
  setup.append(inputs);
  const props = el("div","props");
  props.append(el("h4","", C.site.propsTitle));
  props.append(el("ul","", C.site.props.map(p=>`<li>${esc(p)}</li>`).join("")));
  setup.append(props);
  st.append(setup);

  const row = el("div","btn-row");
  const go = el("button","btn primary", C.site.startButton);
  go.onclick = ()=>{
    S.teams = [...inputs.children].map((inp,i)=> newTeam(inp.value.trim() || ("קבוצה "+(i+1)), i));
    S.actIdx = 0; S.screen = "actIntro";
    render();
  };
  row.append(go);
  st.append(row);
};

/* --- פתיח שלב --- */
SCREENS.actIntro = st => {
  const act = C.acts[S.actIdx];
  const body = C[act.id];
  st.append(el("div","kicker", "שלב " + act.num + " מתוך ה׳"));
  st.append(el("h2","h-title", act.name));
  st.append(el("p","lead", body.intro));
  if(body.hostTip) st.append(el("div","host-tip", body.hostTip));
  const row = el("div","btn-row");
  const go = el("button","btn primary", "מתחילים את שלב " + act.num);
  go.onclick = ()=>{ S.screen = act.id; S.step = {}; render(); };
  row.append(go);
  const skip = el("button","btn-ghost", C.ui.skipAct);
  skip.onclick = ()=> nextAct();
  row.append(skip);
  st.append(row);
};

function nextAct(){
  S.actIdx++;
  if(S.actIdx >= C.acts.length){ S.screen="winner"; }
  else { S.screen="actIntro"; }
  S.step = {};
  render();
}

/* --- אקט א׳: מפקד --- */
SCREENS.census = st => {
  const data = C.census;
  const i = S.step.q ?? 0;
  if(i >= data.questions.length){ nextAct(); return; }
  const q = data.questions[i];
  const phase = S.step.phase || "ask"; // ask -> majority -> teams
  st.append(el("div","kicker", C.acts[0].name + " · שאלה " + (i+1) + " מתוך " + data.questions.length));
  const card = el("div","q-card");
  card.append(el("div","q-text", esc(q.q)));

  if(!q.options){
    card.append(el("p","lead", q.openLabel));
    if(phase!=="teams"){
      const row = el("div","btn-row");
      const b = el("button","btn primary", "הרוב הוכרז — מסמנים קבוצות");
      b.onclick = ()=>{ S.step.phase="teams"; render(); };
      row.append(b); card.append(row);
    }
  } else if(phase==="ask"){
    const opts = el("div","q-options");
    q.options.forEach((o,oi)=>{
      const b = el("button","opt");
      b.append(el("span","letter", ["א","ב","ג","ד"][oi]));
      b.append(el("span","", esc(o)));
      b.onclick = ()=>{ S.step.majority=oi; S.step.phase="teams"; render(); };
      opts.append(b);
    });
    card.append(el("div","host-tip", C.ui.majorityQ + " — המנחה סופר ידיים ולוחץ על התשובה שזכתה"));
    card.append(opts);
  }

  if(q.options && phase==="teams" || (!q.options && phase==="teams")){
    if(q.options){
      const opts = el("div","q-options");
      q.options.forEach((o,oi)=>{
        const b = el("button","opt"+(oi===S.step.majority?" majority":""));
        b.append(el("span","letter", ["א","ב","ג","ד"][oi]));
        b.append(el("span","", esc(o)));
        opts.append(b);
      });
      card.append(opts);
    }
    card.append(teamPicker(C.ui.correctQ + " (+" + data.reward + " " + C.ui.drops + ")", teams=>{
      teams.forEach(t=> applyDelta(t, data.reward));
      S.step = { q: i+1 }; render();
    }));
  }
  st.append(card);
};

/* --- אקט ב׳: שמן או בלוף --- */
SCREENS.bluff = st => {
  const data = C.bluff;
  const i = S.step.c ?? 0;
  if(i >= data.cards.length){ nextAct(); return; }
  const card = data.cards[i];
  const revealed = !!S.step.revealed;
  st.append(el("div","kicker", C.acts[1].name + " · כרטיס " + (i+1) + " מתוך " + data.cards.length));
  const wrap = el("div","bluff-card");
  wrap.append(el("div","bluff-stake", C.ui.wager + ": " + card.stake + " " + (card.stake===1?C.ui.drop:C.ui.drops)));
  wrap.append(el("div","bluff-headline", "״" + esc(card.headline) + "״"));

  if(!revealed){
    const vote = el("div","bluff-vote");
    const t = el("button","btn btn-teal", C.ui.truth);
    const b = el("button","btn", C.ui.bluff);
    const doReveal = ()=> SHOW.suspense("ובתשובה הנכונה…", ()=>{ S.step.revealed = true; render(); SHOW.verdict(card.truth); });
    t.onclick = doReveal; b.onclick = doReveal;
    vote.append(t,b);
    wrap.append(vote);
    wrap.append(el("div","host-tip", C.bluff.hostTip));
  } else {
    const rev = el("div","bluff-reveal");
    rev.append(el("div","bluff-verdict "+(card.truth?"truth":"lie"), card.truth ? "אמת" : "בלוף"));
    rev.append(el("p","bluff-explain", esc(card.reveal)));
    if(card.source) rev.append(el("div","bluff-src", "מקור: " + esc(card.source)));
    wrap.append(rev);
    wrap.append(teamPicker("מי צדק? (+" + card.stake + ") — מי שטעה משלם " + card.stake, rightTeams=>{
      S.teams.forEach(t=>{
        applyDelta(t, rightTeams.includes(t) ? card.stake : -card.stake);
      });
      S.step = { c: i+1 }; render();
    }));
  }
  st.append(wrap);
};

/* --- אקט ג׳: מכירה פומבית --- */
SCREENS.auction = st => {
  const data = C.auction;
  const i = S.step.l ?? 0;
  if(i >= data.lots.length){ nextAct(); return; }
  const lot = data.lots[i];
  st.append(el("div","kicker", C.acts[2].name + " · " + lot.title + " מתוך 5"));
  const wrap = el("div","lot-card");

  if(!S.step.sold){
    wrap.append(el("h2","h-title", lot.title));
    const sealed = el("div","lot-sealed");
    sealed.append(el("div","lot-num","?"));
    sealed.append(el("div","lot-q","אטום וחתום"));
    wrap.append(sealed);
    wrap.append(el("p","lead","מה בתוך? אף אחד לא יודע. המכרז פתוח."));
    wrap.append(el("div","host-tip", C.auction.hostTip));
    // בחירת זוכה ומחיר
    const wrow = el("div","wager-row");
    wrow.append(el("span","pick-label", C.ui.toWhom));
    const sel = document.createElement("select");
    sel.style.cssText = "font-size:1.15rem;padding:10px 14px;border-radius:10px;border:1.5px solid var(--line);background:var(--paper);font-family:inherit";
    S.teams.forEach((t,ti)=>{ const o=document.createElement("option"); o.value=ti; o.textContent=t.name + " (" + t.drops + ")"; sel.append(o); });
    wrow.append(sel);
    wrow.append(el("span","pick-label", C.ui.atWhatPrice));
    const step = stepper(1, 0, 99);
    wrow.append(step.wrap);
    wrap.append(wrow);
    const row = el("div","btn-row");
    const sell = el("button","btn primary", C.ui.sold);
    sell.onclick = ()=>{
      const t = S.teams[+sel.value];
      const price = Math.min(step.get(), t.drops);
      t.drops -= price; S.pot += 0; // התשלום נשרף — יצא מהמחזור
      S.step.sold = { team: +sel.value, price };
      // אפקט
      if(lot.effect==="immunity") t.immunity = true;
      if(lot.effect==="double") t.doubleNext = true;
      if(lot.effect==="pot"){ applyDelta(t, S.pot); S.pot = 0; }
      render(); SHOW.sold();
    };
    row.append(sell); wrap.append(row);
  } else {
    const s = S.step.sold;
    wrap.append(el("div","stamp-big", C.ui.sold + " — " + esc(S.teams[s.team].name) + " · " + s.price + " " + C.ui.drops));
    const open = el("div","lot-sealed lot-open");
    open.style.borderStyle = "solid"; open.style.borderColor = "var(--teal)";
    open.append(el("div","lot-num", "☰"));
    wrap.append(open);
    wrap.append(el("h2","h-title", lot.revealTitle));
    wrap.append(el("p","lead", lot.reveal));
    const row = el("div","btn-row");
    const b = el("button","btn primary", C.ui.next);
    b.onclick = ()=>{ S.step = { l: i+1 }; render(); };
    row.append(b); wrap.append(row);
  }
  st.append(wrap);
};

/* --- אקט ד׳: כאוס --- */
SCREENS.chaos = st => {
  const data = C.chaos;
  const i = S.step.ch ?? 0;
  if(i >= data.challenges.length){ nextAct(); return; }
  const ch = data.challenges[i];
  st.append(el("div","kicker", C.acts[3].name + " · אתגר " + (i+1) + " מתוך " + data.challenges.length));
  const wrap = el("div","chaos-brief");
  wrap.append(el("div","stamp-big stamp-teal","אתגר " + (i+1)));
  wrap.append(el("h2","chaos-name display", ch.name));
  wrap.append(el("p","chaos-text", ch.brief));
  const tBtn = el("button","btn btn-teal", C.ui.timerStart + " · " + ch.secs + " שניות");
  tBtn.onclick = ()=> SHOW.timer(ch.secs,{title:ch.name});
  wrap.append(tBtn);

  // מקומות
  const pick = el("div","place-pick");
  const chosen = S.step.places || {};
  data.places.forEach(pl=>{
    const rowp = el("div","place-row");
    rowp.append(el("span","plabel", C.ui["place"+pl.p] + " · +" + pl.drops));
    const chips = el("div","team-chips");
    S.teams.forEach(t=>{
      const taken = Object.values(chosen).includes(t) && chosen[pl.p]!==t;
      const c = el("button","chip place"+(chosen[pl.p]===t?(" on p"+pl.p):""));
      if(taken) c.style.opacity=.35;
      c.append(el("span","dot"));
      c.append(el("span","",esc(t.name)));
      c.onclick = ()=>{
        if(chosen[pl.p]===t) delete chosen[pl.p];
        else { for(const k of Object.keys(chosen)) if(chosen[k]===t) delete chosen[k]; chosen[pl.p]=t; }
        S.step.places = chosen; render();
      };
      chips.append(c);
      if(t.immunity){
        const im = el("button","chip");
        im.append(el("span","", "🛡 " + esc(t.name) + " מנצל חסינות (+3)"));
        im.onclick = ()=>{ t.immunity=false; applyDelta(t,3); render(); };
        chips.append(im);
      }
    });
    rowp.append(chips);
    pick.append(rowp);
  });
  wrap.append(pick);
  const row = el("div","btn-row");
  const done = el("button","btn primary", "סיימנו אתגר — לסכם");
  done.onclick = ()=>{
    data.places.forEach(pl=>{ const t=chosen[pl.p]; if(t) applyDelta(t, pl.drops); });
    S.step = { ch: i+1 }; render();
  };
  row.append(done); wrap.append(row);
  st.append(wrap);
};

/* --- אקט ה׳: גמר --- */
SCREENS.final = st => {
  const data = C.final;
  const phase = S.step.phase || "wager";
  st.append(el("div","kicker", C.acts[4].name));
  st.append(el("h2","final-q", data.question));

  if(phase==="wager"){
    const list = el("div","wager-list");
    const steppers = [];
    S.teams.forEach(t=>{
      const item = el("div","wager-item");
      item.append(el("span","wname", esc(t.name) + " · יש " + t.drops));
      const stp = stepper(Math.min(1,t.drops), 0, t.drops);
      steppers.push({t, stp});
      item.append(stp.wrap);
      list.append(item);
    });
    st.append(list);
    st.append(el("div","host-tip","כל ההימורים נכנסים לקופה אחת. מי שהכי קרוב לתשובה — לוקח הכול."));
    const row = el("div","btn-row");
    const b = el("button","btn primary", "ההימורים בפנים — לחשוף תשובות");
    b.onclick = ()=>{
      let pot = 0;
      steppers.forEach(({t,stp})=>{ const w = Math.min(stp.get(), t.drops); t.drops -= w; pot += w; });
      S.pot += pot;
      S.step.phase = "answer"; render();
    };
    row.append(b); st.append(row);
  } else if(phase==="answer"){
    st.append(el("div","stamp-big stamp-teal","התשובה: " + data.answer));
    st.append(el("p","lead", data.explain));
    st.append(el("p","lead","הקופה עומדת על " + S.pot + " " + C.ui.drops + ". מי הכי קרוב?"));
    st.append(teamPicker("מסמנים את הכי קרובים (אפשר גם שתיים — הן חולקות)", winners=>{
      if(winners.length){
        const share = Math.floor(S.pot / winners.length);
        winners.forEach(t=> applyDelta(t, share));
        S.pot = 0;
      }
      S.screen = "winner"; render();
    }));
  }
};

/* --- מנצח --- */
SCREENS.winner = st => {
  const sorted = [...S.teams].sort((a,b)=>b.drops-a.drops);
  const top = sorted[0], tie = sorted.filter(t=>t.drops===top.drops);
  const wrap = el("div","winner-wrap");
  wrap.append(el("div","winner-stamp", C.winner.stamp));
  wrap.append(el("div","lead", C.winner.line));
  wrap.append(el("div","winner-name display", tie.length>1 ? "שוויון!" : esc(top.name)));
  if(tie.length===1) wrap.append(el("div","lead", C.winner.subline));
  const st_ = el("div","standings");
  sorted.forEach((t,i)=>{
    const r = el("div","standing-row"+(i===0&&tie.length===1?" first":""));
    r.append(el("span","rank", String(i+1)));
    r.append(el("span","sname", esc(t.name)));
    r.append(el("span","sdrops", t.drops + " " + C.ui.drops));
    st_.append(r);
  });
  wrap.append(st_);
  const row = el("div","btn-row");
  if(tie.length>1){
    const tb = el("button","btn primary", C.winner.tiebreak);
    tb.onclick = ()=> openDreidel(tie);
    row.append(tb);
  }
  const again = el("button","btn-ghost","משחק חדש");
  again.onclick = ()=>{ if(confirm("מתחילים מהתחלה? הניקוד הנוכחי נמחק.")){ S=freshState(); render(); } };
  row.append(again);
  wrap.append(row);
  st.append(wrap);
  SHOW.finale(tie.length===1);
};

/* ---------- רכיבים משותפים ---------- */
function teamPicker(label, onDone){
  const wrap = el("div","pick-teams");
  wrap.append(el("div","pick-label", label));
  const chips = el("div","team-chips");
  const picked = new Set();
  S.teams.forEach(t=>{
    const c = el("button","chip");
    c.append(el("span","dot"));
    c.append(el("span","",esc(t.name)));
    c.onclick = ()=>{ if(picked.has(t)){picked.delete(t); c.classList.remove("on");} else {picked.add(t); c.classList.add("on");} };
    chips.append(c);
  });
  wrap.append(chips);
  const row = el("div","btn-row");
  const b = el("button","btn primary", C.ui.next);
  b.onclick = ()=> onDone([...picked]);
  row.append(b);
  wrap.append(row);
  return wrap;
}

function stepper(initial, min, max){
  let v = initial;
  const wrap = el("div","stepper");
  const minus = el("button","","−");
  const val = el("span","val", String(v));
  const plus = el("button","","+");
  minus.onclick = ()=>{ v=Math.max(min,v-1); val.textContent=v; };
  plus.onclick = ()=>{ v=Math.min(max,v+1); val.textContent=v; };
  wrap.append(minus,val,plus);
  return { wrap, get:()=>v };
}

/* ---------- מודאל גנרי ---------- */
function openModal(build){
  const veil = el("div","modal-veil");
  const m = el("div","modal");
  veil.append(m);
  veil.addEventListener("click", e=>{ if(e.target===veil) veil.remove(); });
  document.body.append(veil);
  build(m, ()=>veil.remove());
  return veil;
}

/* ---------- פאנל מנחה ---------- */
function openHostPanel(t){
  openModal((m, close)=>{
    m.append(el("h3","", C.ui.hostPanel + " · " + esc(t.name)));
    const f = el("div","field");
    f.append(el("label","", C.ui.rename));
    const inp = document.createElement("input"); inp.type="text"; inp.value=t.name; inp.maxLength=18;
    inp.oninput = ()=>{ t.name = inp.value; save(); renderScorebar(); };
    f.append(inp); m.append(f);

    const row = el("div","btn-row");
    const minus = el("button","btn-ghost","−1 " + C.ui.drop);
    minus.onclick = ()=>{ applyDelta(t,-1); close(); render(); };
    const plus = el("button","btn-ghost","+1 " + C.ui.drop);
    plus.onclick = ()=>{ applyDelta(t,1); close(); render(); };
    row.append(minus, plus);
    m.append(row);

    const mrow = el("div","btn-row");
    if(!t.miracleUsed && !t.miracleArmed){
      const mb = el("button","btn", C.ui.miracleBtn + " ×8");
      mb.onclick = ()=>{ t.miracleArmed=true; save(); close(); render(); };
      mrow.append(mb);
      m.append(el("p","host-tip", C.miracle.hint));
    } else {
      m.append(el("p","host-tip", t.miracleArmed ? C.miracle.armed : C.miracle.used));
    }
    m.append(mrow);

    const row2 = el("div","btn-row");
    const cl = el("button","btn-ghost", C.ui.close);
    cl.onclick = close;
    const nw = el("button","btn-ghost","משחק חדש");
    nw.onclick = ()=>{ if(confirm("מתחילים מהתחלה? הניקוד נמחק.")){ S=freshState(); close(); render(); } };
    row2.append(cl, nw);
    m.append(row2);
  });
}

/* ---------- סביבון הבורסה ---------- */
function openDreidel(onlyTeams){
  const pool = onlyTeams || S.teams;
  openModal((m, close)=>{
    m.append(el("h3","", C.dreidel.title));
    const wrap = el("div","dreidel-spin");
    if(!S.step._dTeam){
      wrap.append(el("div","pick-label", C.dreidel.pick));
      const chips = el("div","team-chips");
      pool.forEach(t=>{
        const c = el("button","chip");
        c.append(el("span","dot"));
        c.append(el("span","", esc(t.name) + " (" + t.drops + ")"));
        c.onclick = ()=>{
          S.step._dTeam = t.name;
          close(); spinDreidel(t, pool, onlyTeams);
        };
        chips.append(c);
      });
      wrap.append(chips);
      m.append(wrap);
    }
  });
}

function spinDreidel(t, pool, onlyTeams){
  const keys = ["nun","gimmel","hey","pey"];
  openModal((m, close)=>{
    m.append(el("h3","", esc(t.name) + " מסובבת…"));
    const face = el("div","dreidel-face spinning","?"); 
    m.append(face);
    const letters = ["נ","ג","ה","פ"];
    let i=0;
    SFX.whoosh(1.3);
    const iv = setInterval(()=>{ face.textContent = letters[i++%4]; SFX.tick(); }, 110);
    setTimeout(()=>{
      clearInterval(iv);
      face.classList.remove("spinning");
      const key = keys[Math.floor(Math.random()*4)];
      const r = C.dreidel.results[key];
      face.textContent = r.letter;
      SHOW.result(key==="nun"||key==="gimmel");
      // אפקט
      if(key==="nun"){ S.teams.forEach(x=> applyDelta(x,1)); }
      if(key==="gimmel"){
        const lead = leaderTeam(t) || t;
        const take = Math.min(2, lead.drops);
        lead.drops -= take; applyDelta(t, take);
      }
      if(key==="hey"){ const half = Math.floor(t.drops/2); t.drops -= half; S.pot += half; }
      if(key==="pey"){ S.teams.forEach(x=>{ if(x.drops>0){ x.drops--; S.pot++; } }); }
      const res = el("div","d-result");
      res.append(el("div","d-head", r.headline));
      res.append(el("div","d-text", r.text));
      m.append(res);
      const row = el("div","btn-row");
      const b = el("button","btn primary", C.ui.close);
      b.onclick = ()=>{ S.step._dTeam=null; close(); render(); };
      row.append(b); m.append(row);
      save(); renderScorebar(); renderTopbar();
    }, 1400);
  });
}

/* ---------- טיימר ---------- */
function openTimer(secs){ SHOW.timer(secs); }
function fmt(s){ const m=Math.floor(s/60), r=s%60; return m+":"+String(r).padStart(2,"0"); }
function beep(){
  try{
    const ctx = new (window.AudioContext||window.webkitAudioContext)();
    [0, .25, .5].forEach((d,i)=>{
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      o.frequency.value = 520 + i*160;
      g.gain.setValueAtTime(.18, ctx.currentTime+d);
      g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime+d+.22);
      o.start(ctx.currentTime+d); o.stop(ctx.currentTime+d+.24);
    });
  }catch(e){}
}

/* ---------- קונפטי ---------- */
function fireConfetti(){
  const cv = $("#confetti");
  const ctx = cv.getContext("2d");
  cv.width = innerWidth; cv.height = innerHeight;
  const colors = ["#d67f26","#2f6f68","#f2e7d0","#b3402e","#b4631a"];
  const parts = [];
  for(let i=0;i<260;i++){
    parts.push({ x:Math.random()*cv.width, y:-20-Math.random()*cv.height*.5,
      w:6+Math.random()*8, h:8+Math.random()*10, c:colors[i%colors.length],
      vy:2+Math.random()*3.2, vx:-1.5+Math.random()*3, rot:Math.random()*6.28, vr:-.1+Math.random()*.2 });
  }
  let frames = 0;
  (function anim(){
    ctx.clearRect(0,0,cv.width,cv.height);
    parts.forEach(p=>{
      p.y+=p.vy; p.x+=p.vx+Math.sin(p.y/40); p.rot+=p.vr;
      ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.rot);
      ctx.fillStyle=p.c; ctx.fillRect(-p.w/2,-p.h/2,p.w,p.h);
      ctx.restore();
    });
    if(++frames < 420) requestAnimationFrame(anim);
    else ctx.clearRect(0,0,cv.width,cv.height);
  })();
}

/* ---------- מקלדת ---------- */
document.addEventListener("keydown", e=>{
  if(e.key==="t" || e.key==="T" || e.key==="\u05d0"){ // א באות מקש
    if(!document.querySelector(".modal-veil")) openTimer(60);
  }
  if(e.key==="Enter" || e.key===" "){
    if(document.querySelector(".modal-veil")) return;
    const p = document.querySelector("#stage .btn.primary");
    if(p){ e.preventDefault(); p.click(); }
  }
});

/* ---------- אתחול ---------- */
window.GAME = {
  get S(){ return S; }, C, render, refresh(){ renderTopbar(); renderScorebar(); save(); },
  renderTopbar, renderScorebar, confetti: fireConfetti
};
S = load() || freshState();
SHOW.init(window.GAME);
render();

if("serviceWorker" in navigator){
  navigator.serviceWorker.register("sw.js").catch(()=>{});
}
})();
