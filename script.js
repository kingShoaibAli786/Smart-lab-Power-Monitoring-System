/* ============ JavaScript ============ */
(function(){
  const N = 24, HISTORY = 60;
  const $ = id => document.getElementById(id);
  const rnd = (a,b) => a + Math.random()*(b-a);
  let paused = false, minute = 0, filter = 'all';
  let totalKwh = 0, savedKwh = 0, overLimit = false;
  const history = [];
  const pcs = Array.from({length:N}, (_,i) => ({
    id:i+1, name:'PC-' + String(i+1).padStart(2,'0'),
    state: i < 16 ? 'active' : (i < 20 ? 'idle' : 'off'),
    base: rnd(95,170), idleMin: 0, watts: 0
  }));

  const cfg = () => ({
    limit: parseFloat($('inLimit').value) || 2.6,
    rate: parseFloat($('inRate').value) || 45,
    idleAfter: parseInt($('inIdle').value) || 10,
    auto: $('chkAuto').checked
  });

  function clock(){
    const m = minute % 1440 + 8*60; // lab opens at 08:00
    const h = Math.floor(m/60)%24, mm = m%60;
    return String(h).padStart(2,'0') + ':' + String(mm).padStart(2,'0');
  }
  function log(msg, cls){
    const li = document.createElement('li');
    li.innerHTML = '<span class="t">' + clock() + '</span><span class="' + (cls||'') + '"></span>';
    li.lastChild.textContent = msg;
    const ul = $('log'); ul.prepend(li);
    while(ul.children.length > 40) ul.lastChild.remove();
  }
  function wattsFor(p){
    if(p.state === 'off') return 2;               // standby draw
    if(p.state === 'idle') return rnd(38,52);
    return p.base + rnd(-12,25);
  }

  function tick(){
    const c = cfg();
    minute++;
    pcs.forEach(p => {
      // random behaviour of students
      if(p.state === 'active' && Math.random() < 0.04){ p.state = 'idle'; p.idleMin = 0; }
      else if(p.state === 'idle' && Math.random() < 0.05){ p.state = 'active'; p.idleMin = 0; }
      else if(p.state === 'off' && Math.random() < 0.015){ p.state = 'active'; }
      if(p.state === 'idle'){
        p.idleMin++;
        if(c.auto && p.idleMin >= c.idleAfter){
          p.state = 'off'; p.idleMin = 0;
          log(p.name + ' shut down after ' + c.idleAfter + ' idle minutes', 'i');
        }
      }
      p.watts = wattsFor(p);
      const kwhMin = p.watts / 1000 / 60;
      totalKwh += kwhMin;
      if(p.state === 'off' && p.watts > 0) savedKwh += (45 - 2) / 1000 / 60; // vs idle draw
    });
    const kw = pcs.reduce((s,p) => s + p.watts, 0) / 1000;
    history.push(kw); if(history.length > HISTORY) history.shift();

    const nowOver = kw > c.limit;
    if(nowOver && !overLimit) log('Load ' + kw.toFixed(2) + ' kW passed the ' + c.limit + ' kW limit', 'w');
    if(!nowOver && overLimit) log('Load is back under the limit', '');
    overLimit = nowOver;
    render(kw, c);
  }

  function render(kw, c){
    const on = pcs.filter(p => p.state !== 'off').length;
    const idle = pcs.filter(p => p.state === 'idle').length;
    $('sLoad').innerHTML = '<b>' + kw.toFixed(2) + ' kW</b><span>Current load (limit ' + c.limit + ' kW)</span>';
    $('sLoad').classList.toggle('over', overLimit);
    $('sRun').textContent = on + ' / ' + N;
    $('sIdle').textContent = idle;
    $('sKwh').textContent = totalKwh.toFixed(2);
    $('sCost').textContent = (totalKwh * c.rate).toFixed(2);
    $('sSaved').textContent = savedKwh.toFixed(2);
    $('banner').classList.toggle('show', overLimit);
    renderLab(); drawChart(c.limit);
  }

  function renderLab(){
    const lab = $('lab'); lab.innerHTML = '';
    pcs.filter(p => filter === 'all' || p.state === filter).forEach(p => {
      const b = document.createElement('button');
      b.className = 'pc ' + p.state; b.type = 'button';
      b.setAttribute('aria-label', p.name + ', ' + p.state + ', ' + Math.round(p.watts) + ' watts. Select to toggle power.');
      const label = {active:'Active', idle:'Idle ' + p.idleMin + ' min', off:'Off'}[p.state];
      b.innerHTML = '<strong>' + p.name + '</strong><span class="w">' + Math.round(p.watts) + ' W</span><small>' + label +
        '</small><div class="bar"><i style="width:' + Math.min(100, p.watts/2) + '%"></i></div>';
      b.onclick = () => {
        if(p.state === 'off'){ p.state = 'active'; log(p.name + ' switched on'); }
        else { p.state = 'off'; log(p.name + ' switched off manually'); }
        p.idleMin = 0; p.watts = wattsFor(p); tick1();
      };
      lab.appendChild(b);
    });
    if(!lab.children.length){ lab.textContent = 'No workstations match this filter.'; }
  }
  function tick1(){ // refresh display without advancing time
    const kw = pcs.reduce((s,p) => s + p.watts, 0) / 1000;
    render(kw, cfg());
  }

  function drawChart(limit){
    const cv = $('chart'), dpr = window.devicePixelRatio || 1;
    const w = cv.clientWidth, h = cv.clientHeight;
    cv.width = w*dpr; cv.height = h*dpr;
    const g = cv.getContext('2d'); g.scale(dpr,dpr);
    const css = getComputedStyle(document.documentElement);
    const col = n => css.getPropertyValue(n).trim();
    const maxY = Math.max(4, limit + 0.5), pad = {l:36,r:8,t:8,b:20};
    const X = i => pad.l + i * (w-pad.l-pad.r) / (HISTORY-1);
    const Y = v => h - pad.b - v / maxY * (h-pad.t-pad.b);
    g.font = '11px Archivo, sans-serif'; g.fillStyle = col('--mute'); g.strokeStyle = col('--line'); g.lineWidth = 1;
    for(let v=0; v<=maxY; v++){
      g.beginPath(); g.moveTo(pad.l,Y(v)); g.lineTo(w-pad.r,Y(v)); g.stroke();
      g.fillText(v + ' kW', 2, Y(v)+4);
    }
    g.setLineDash([5,4]); g.strokeStyle = col('--bad'); g.beginPath();
    g.moveTo(pad.l,Y(limit)); g.lineTo(w-pad.r,Y(limit)); g.stroke(); g.setLineDash([]);
    const off = HISTORY - history.length;
    g.strokeStyle = col('--active'); g.lineWidth = 2.5; g.beginPath();
    history.forEach((v,i) => i ? g.lineTo(X(i+off),Y(v)) : g.moveTo(X(i+off),Y(v)));
    g.stroke();
    g.fillStyle = col('--mute'); g.fillText('60 min ago', pad.l, h-4); g.fillText('now', w-pad.r-22, h-4);
  }

  /* controls */
  $('btnPause').onclick = e => { paused = !paused; e.target.textContent = paused ? 'Resume' : 'Pause'; };
  $('btnIdle').onclick = () => {
    const list = pcs.filter(p => p.state === 'idle');
    list.forEach(p => { p.state = 'off'; p.idleMin = 0; p.watts = 2; });
    log(list.length ? 'Shut down ' + list.length + ' idle PCs' : 'No idle PCs to shut down', 'i'); tick1();
  };
  $('btnAllOn').onclick = () => { pcs.forEach(p => { p.state = 'active'; p.watts = wattsFor(p); }); log('All PCs powered on'); tick1(); };
  $('btnAllOff').onclick = () => { pcs.forEach(p => { p.state = 'off'; p.watts = 2; }); log('All PCs powered off'); tick1(); };
  $('filters').onclick = e => {
    const b = e.target.closest('button'); if(!b) return;
    filter = b.dataset.f;
    document.querySelectorAll('#filters button').forEach(x => x.setAttribute('aria-pressed', x === b));
    renderLab();
  };
  ['inLimit','inRate','inIdle','chkAuto'].forEach(id => $(id).addEventListener('change', () => { save(); tick1(); }));
  $('chkDark').addEventListener('change', e => {
    document.documentElement.dataset.theme = e.target.checked ? 'dark' : 'light'; save(); tick1();
  });
  window.addEventListener('resize', () => drawChart(cfg().limit));

  /* storage (settings only) */
  function save(){
    try{
      localStorage.setItem('labPower', JSON.stringify({
        limit:$('inLimit').value, rate:$('inRate').value, idle:$('inIdle').value,
        auto:$('chkAuto').checked, dark:$('chkDark').checked }));
    }catch(e){}
  }
  function load(){
    try{
      const s = JSON.parse(localStorage.getItem('labPower') || 'null'); if(!s) return;
      $('inLimit').value = s.limit; $('inRate').value = s.rate; $('inIdle').value = s.idle;
      $('chkAuto').checked = s.auto;
      if(s.dark){ $('chkDark').checked = true; document.documentElement.dataset.theme = 'dark'; }
    }catch(e){}
  }

  load();
  for(let i=0;i<20;i++) tick();   // warm up the chart
  minute = 0; totalKwh = 0; savedKwh = 0;
  log('Monitoring started. 24 workstations online.');
  setInterval(() => { if(!paused) tick(); }, 1000);
})();
