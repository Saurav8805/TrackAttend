// Pro Max script with glow, confetti, and share.
const $ = (q) => document.querySelector(q);

const state = {
  user: localStorage.getItem('u25.user') || '@u25_username',
  settings: JSON.parse(localStorage.getItem('u25.settings') || '{}'),
  subjects: JSON.parse(localStorage.getItem('u25.subjects') || '[]'),
  today: JSON.parse(localStorage.getItem('u25.today') || '{"attended":0,"missed":0}'),
};

if (!state.settings.low) state.settings.low = 65;
if (!state.settings.warn) state.settings.warn = 74;
if (!state.settings.goal) state.settings.goal = 100;
if (!state.settings.fun) state.settings.fun = "Keep it sassy but classy 😎";

if (state.subjects.length === 0){
  state.subjects = [
    { id: crypto.randomUUID(), name:'Data Structures', attended:24, total:30 },
    { id: crypto.randomUUID(), name:'Operating Systems', attended:18, total:25 },
    { id: crypto.randomUUID(), name:'DBMS', attended:20, total:26 },
  ];
}

function save(){
  localStorage.setItem('u25.user', state.user);
  localStorage.setItem('u25.settings', JSON.stringify(state.settings));
  localStorage.setItem('u25.subjects', JSON.stringify(state.subjects));
  localStorage.setItem('u25.today', JSON.stringify(state.today));
}

function calcOverall(){
  const totals = state.subjects.reduce((acc, s)=>({ attended: acc.attended + s.attended, total: acc.total + s.total }), {attended:0,total:0});
  totals.attended += state.today.attended;
  totals.total += state.today.attended + state.today.missed;
  const pct = totals.total === 0 ? 0 : Math.round((totals.attended / totals.total) * 100);
  const needFor75 = Math.max(0, Math.ceil((0.75 * totals.total - totals.attended) / 0.25));
  const canBunk = Math.max(0, Math.floor((totals.attended - 0.75 * totals.total) / 0.75));
  return { pct, totals, needFor75, canBunk };
}

function cheekyFor(pct){
  if (pct < state.settings.low) return `👀 Your prof is hunting you down at ${pct}%`;
  if (pct < state.settings.warn) return `😬 Mat jaa, warna short attendance ka guilt aayega at ${pct}%`;
  if (pct >= state.settings.goal) return `🤖 Full attendance? Who are you?? ${pct}% legend.`;
  return `✨ ${state.settings.fun}`;
}

function ensureGradient(){
  if (!document.getElementById('grad-def')){
    const svg = document.querySelector('svg.ring');
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.id = 'grad-def';
    const lg = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
    lg.id = 'grad';
    lg.setAttribute('x1','0%'); lg.setAttribute('y1','0%');
    lg.setAttribute('x2','100%'); lg.setAttribute('y2','0%');
    const s1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    s1.setAttribute('offset','0%'); s1.setAttribute('stop-color','#8b5cf6');
    const s2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    s2.setAttribute('offset','100%'); s2.setAttribute('stop-color','#22d3ee');
    lg.appendChild(s1); lg.appendChild(s2);
    defs.appendChild(lg);
    svg.prepend(defs);
  }
}

function renderRing(pct){
  ensureGradient();
  const c = 2 * Math.PI * 54;
  const dash = (pct/100) * c;
  const gap = c - dash;
  const ring = document.getElementById('ringFg');
  ring.setAttribute('stroke', 'url(#grad)');
  ring.setAttribute('stroke-width', '12');
  ring.setAttribute('stroke-linecap', 'round');
  ring.setAttribute('stroke-dasharray', `${dash} ${gap}`);
  // subtle pulsing
  document.getElementById('ringWrapper').style.transition = 'transform .4s ease';
  document.getElementById('ringWrapper').style.transform = 'scale(1.02)';
  setTimeout(()=> document.getElementById('ringWrapper').style.transform = 'scale(1)', 200);
}

function renderDashboard(){
  const wrap = document.getElementById('ringWrapper');
  const { pct, needFor75, canBunk } = calcOverall();
  document.getElementById('overallPct').textContent = `${pct}%`;
  document.getElementById('bunkMeta').textContent = pct >= 75 ? `You can bunk ~${canBunk} class(es)` : `Attend ~${needFor75} more to hit 75%`;
  document.getElementById('cheekyText').textContent = cheekyFor(pct);
  renderRing(pct);

  // Danger shake for low percentage
  wrap.classList.remove('danger-shake');
  if (pct < state.settings.low){
    void wrap.offsetWidth; // reflow hack
    wrap.classList.add('danger-shake');
  }

  // Confetti when hitting or crossing goal
  if (pct >= state.settings.goal){
    burstConfetti();
  }
}

function renderSubjects(){
  const ul = document.getElementById('subjectList');
  ul.innerHTML = '';
  state.subjects.forEach(sub=>{
    const pct = sub.total === 0 ? 0 : Math.round((sub.attended/sub.total)*100);
    const li = document.createElement('li');
    li.className = 'subject-item';
    li.innerHTML = `
      <div>
        <div class="subject-title">${sub.name}</div>
        <div class="subject-meta">${sub.attended}/${sub.total} • ${pct}%</div>
        <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
      </div>
      <div class="sub-actions">
        <button class="small secondary" data-a="+A" data-id="${sub.id}">+ Att</button>
        <button class="small secondary" data-a="+T" data-id="${sub.id}">+ Tot</button>
        <button class="small ghost" data-a="edit" data-id="${sub.id}">Edit</button>
        <button class="small ghost" data-a="del" data-id="${sub.id}">Del</button>
      </div>
    `;
    ul.appendChild(li);
  });
}

function attachHandlers(){
  document.getElementById('addAttended').addEventListener('click', ()=>{ state.today.attended++; save(); renderDashboard(); });
  document.getElementById('addMissed').addEventListener('click', ()=>{ state.today.missed++; save(); renderDashboard(); });
  document.getElementById('resetDay').addEventListener('click', ()=>{ state.today = {attended:0, missed:0}; save(); renderDashboard(); });

  document.getElementById('openSettings').addEventListener('click', ()=>{
    document.getElementById('settingsModal').showModal();
    document.getElementById('lowThreshold').value = state.settings.low;
    document.getElementById('warnThreshold').value = state.settings.warn;
    document.getElementById('goalThreshold').value = state.settings.goal;
    document.getElementById('funCopy').value = state.settings.fun;
  });
  document.getElementById('saveSettings').addEventListener('click', ()=>{
    state.settings.low = Number(document.getElementById('lowThreshold').value);
    state.settings.warn = Number(document.getElementById('warnThreshold').value);
    state.settings.goal = Number(document.getElementById('goalThreshold').value);
    state.settings.fun = document.getElementById('funCopy').value;
    save(); renderDashboard();
  });

  document.getElementById('editUserBtn').addEventListener('click', ()=>{
    const u = prompt('Your Under 25 App username:', state.user);
    if (u){ state.user = u.trim(); save(); document.getElementById('userName').textContent = state.user; }
  });

  document.getElementById('addSubjectBtn').addEventListener('click', ()=>{
    document.getElementById('subjectName').value='';
    document.getElementById('subjectAttended').value=0;
    document.getElementById('subjectTotal').value=0;
    document.getElementById('subjectModal').showModal();
    document.getElementById('saveSubject').onclick = ()=>{
      const s = {
        id: crypto.randomUUID(),
        name: document.getElementById('subjectName').value.trim(),
        attended: Number(document.getElementById('subjectAttended').value),
        total: Number(document.getElementById('subjectTotal').value),
      };
      if (!s.name) return;
      state.subjects.push(s); save(); renderSubjects(); renderDashboard();
    };
  });

  document.getElementById('subjectList').addEventListener('click', (e)=>{
    const btn = e.target.closest('button'); if (!btn) return;
    const id = btn.dataset.id;
    const act = btn.dataset.a;
    const sub = state.subjects.find(s=>s.id===id);
    if (!sub) return;
    if (act==="+A"){ sub.attended++; sub.total++; }
    else if (act==="+T"){ sub.total++; }
    else if (act==="del"){ state.subjects = state.subjects.filter(s=>s.id!==id); }
    else if (act==="edit"){
      document.getElementById('subjectName').value=sub.name;
      document.getElementById('subjectAttended').value=sub.attended;
      document.getElementById('subjectTotal').value=sub.total;
      document.getElementById('subjectModal').showModal();
      document.getElementById('saveSubject').onclick = ()=>{
        sub.name=document.getElementById('subjectName').value.trim();
        sub.attended=Number(document.getElementById('subjectAttended').value);
        sub.total=Number(document.getElementById('subjectTotal').value);
        save(); renderSubjects(); renderDashboard();
      };
      return;
    }
    save(); renderSubjects(); renderDashboard();
  });

  // Share button
  document.getElementById('shareBtn').addEventListener('click', async ()=>{
    const { pct } = calcOverall();
    const text = `${state.user} — Attendance: ${pct}% (U25 Attendance Tracker Pro Max)`;
    try{
      if (navigator.share){
        await navigator.share({ title: 'My Attendance', text });
      } else {
        await navigator.clipboard.writeText(text);
        alert('Copied summary to clipboard! Paste it anywhere to share.');
      }
    }catch(e){ console.warn(e); }
  });
}

function init(){
  document.getElementById('userName').textContent = state.user;
  renderSubjects();
  renderDashboard();
  attachHandlers();
  // resize confetti canvas
  const c = document.getElementById('confetti');
  const fit = ()=>{ c.width = innerWidth; c.height = innerHeight; };
  window.addEventListener('resize', fit); fit();
}
document.addEventListener('DOMContentLoaded', init);

/* --- Confetti implementation (tiny, dependency-free) --- */
function burstConfetti(){
  const canvas = document.getElementById('confetti');
  const ctx = canvas.getContext('2d');
  const pieces = Array.from({length: 160}, ()=>({
    x: Math.random()*canvas.width,
    y: -20,
    r: 2 + Math.random()*4,
    c: `hsl(${Math.floor(Math.random()*360)},100%,60%)`,
    vx: -2 + Math.random()*4,
    vy: 2 + Math.random()*3,
    g: 0.05 + Math.random()*0.1,
    life: 80 + Math.random()*60
  }));

  let frame = 0;
  function tick(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    pieces.forEach(p=>{
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.g;
      p.life--;
      ctx.beginPath();
      ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
      ctx.fillStyle = p.c;
      ctx.fill();
    });
    frame++;
    if (frame < 140){
      requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0,0,canvas.width,canvas.height);
    }
  }
  tick();
}
