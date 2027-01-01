import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.179.1/+esm';
import ForceGraph3D from 'https://cdn.jsdelivr.net/npm/3d-force-graph@1.81.9/+esm';

// ---------- palette ----------
const COLORS = {
  sun:              { core: '#ffe2a0', glow: '#ffcf6b', ring: '#ffb74d' },
  kitatanach:       { core: '#7fe9df', glow: '#38c6b8' },
  tzeida:           { core: '#ffb499', glow: '#ff7a52' },
  recipes:          { core: '#c6ec8a', glow: '#8fc94a' },
  islam:            { core: '#cbb3ff', glow: '#9166ff' },
  genealogy:        { core: '#f0d9a6', glow: '#d2a953' },
  'east-side':      { core: '#ffcf8a', glow: '#e08a2e' },
  'ezra-nashim':    { core: '#e8c9a0', glow: '#b9825a' },
  drawing:          { core: '#e0a85c', glow: '#c9862e' },
  quantum:          { core: '#7cc4e8', glow: '#3f7fb3' },
  religions:        { core: '#bcd9ef', glow: '#5a8fb8' },
  christianity:     { core: '#f0cf96', glow: '#dfaa5b' },
  alberuni:         { core: '#f2a65a', glow: '#c9484a' },
};
const PARENT_OF_MOON_GROUP = {
  'moon-kitatanach': 'kitatanach',
  'moon-tzeida': 'tzeida',
};
function colorFor(group){
  if (group === 'sun') return COLORS.sun;
  if (COLORS[group]) return COLORS[group];
  const parent = PARENT_OF_MOON_GROUP[group];
  return COLORS[parent] || { core:'#ffffff', glow:'#8899cc' };
}

// ---------- starfield background (plain 2D canvas, cheap) ----------
(function stars(){
  const c = document.getElementById('stars');
  const ctx = c.getContext('2d');
  let stars = [];
  function resize(){
    c.width = innerWidth; c.height = innerHeight;
    const n = Math.floor((innerWidth*innerHeight)/5500);
    stars = Array.from({length:n}, () => ({
      x: Math.random()*c.width, y: Math.random()*c.height,
      r: Math.random()*1.3+0.2, a: Math.random()*0.6+0.25,
      tw: Math.random()*0.02+0.004
    }));
  }
  function draw(){
    ctx.clearRect(0,0,c.width,c.height);
    for (const s of stars){
      s.a += s.tw;
      const alpha = 0.35 + Math.abs(Math.sin(s.a))*0.65;
      ctx.beginPath();
      ctx.fillStyle = `rgba(230,235,255,${alpha})`;
      ctx.arc(s.x, s.y, s.r, 0, Math.PI*2);
      ctx.fill();
    }
    requestAnimationFrame(draw);
  }
  addEventListener('resize', resize);
  resize(); draw();
})();

// ---------- canvas-texture helpers ----------
function glowTexture(hex){
  const size = 128;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(size/2,size/2,0, size/2,size/2,size/2);
  g.addColorStop(0, hex + 'ff');
  g.addColorStop(0.35, hex + 'aa');
  g.addColorStop(1, hex + '00');
  ctx.fillStyle = g;
  ctx.fillRect(0,0,size,size);
  const tex = new THREE.CanvasTexture(cv);
  return tex;
}

function labelSprite(text, color){
  const pad = 14, fontSize = 34;
  const cv = document.createElement('canvas');
  const ctx = cv.getContext('2d');
  ctx.font = `600 ${fontSize}px Rubik, Arial, sans-serif`;
  const w = Math.ceil(ctx.measureText(text).width) + pad*2;
  const h = fontSize + pad*1.6;
  cv.width = w*2; cv.height = h*2; // supersample for crispness
  ctx.scale(2,2);
  ctx.font = `600 ${fontSize}px Rubik, Arial, sans-serif`;
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // soft shadow for legibility over any background
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = color;
  ctx.fillText(text, w/2, h/2);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent:true, depthWrite:false, depthTest:false });
  const sprite = new THREE.Sprite(mat);
  sprite.renderOrder = 999;
  const scale = 0.22;
  sprite.scale.set(w*scale, h*scale, 1);
  return sprite;
}

// ---------- build one node's 3D representation ----------
function buildNodeObject(node){
  const { core, glow } = colorFor(node.group);
  const group = new THREE.Group();

  const radius = node.group === 'sun' ? 13 : (node.group.startsWith('moon') ? 5 : 8);

  // glow sprite (billboard, additive)
  const glowMat = new THREE.SpriteMaterial({
    map: glowTexture(glow), color: 0xffffff, transparent:true,
    blending: THREE.AdditiveBlending, depthWrite:false
  });
  const glowSprite = new THREE.Sprite(glowMat);
  glowSprite.scale.set(radius*5.2, radius*5.2, 1);
  group.add(glowSprite);

  // solid core
  const geo = new THREE.IcosahedronGeometry(radius, node.group === 'sun' ? 3 : 2);
  const mat = new THREE.MeshStandardMaterial({
    color: core, emissive: core, emissiveIntensity: node.group === 'sun' ? 1.1 : 0.55,
    roughness: 0.4, metalness: 0.15
  });
  const mesh = new THREE.Mesh(geo, mat);
  group.add(mesh);

  // label, floating clear above the glow (and any logo badge) — always drawn
  // on top so it never disappears behind them, but far enough up that it
  // never overlaps the star or its logo even at long camera distances
  const label = labelSprite(node.title, node.group === 'sun' ? '#ffe9bf' : '#eef1ff');
  label.position.set(0, radius * 3.4 + 10, 0);
  group.add(label);

  // exposed for molecule/js/logos.js (per-site logo badges), which lives outside
  // this bundle on purpose — see its header comment
  if (window.__ishshAddLogo) window.__ishshAddLogo(group, node, radius);

  return group;
}

// ---------- link color / width by kind ----------
function linkColor(link){
  return link.kind === 'topic' ? 'rgba(255,196,110,0.85)' : 'rgba(120,150,255,0.35)';
}

// ---------- main ----------
const elGraph = document.getElementById('graph');
const elCard = document.getElementById('card');
const elCardTag = document.getElementById('card-tag');
const elCardTitle = document.getElementById('card-title');
const elCardDesc = document.getElementById('card-desc');
const elCardLink = document.getElementById('card-link');
const elCardClose = document.getElementById('card-close');
const elHint = document.getElementById('hint');

const MOON_PARENT_LABEL = { 'moon-kitatanach': 'כיתתנך', 'moon-tzeida': 'צידה לדרך' };

function tagFor(node){
  if (node.kind === 'portal') return 'פורטל';
  if (MOON_PARENT_LABEL[node.group]) return MOON_PARENT_LABEL[node.group];
  return 'אתר';
}

const KIND_ICON = { portal: '✺', site: '🌐', page: '📄' };
function iconFor(node){ return KIND_ICON[node.kind] || '📄'; }

function openCard(node){
  // exposed for molecule/js/transport.js (the "beam me up" effect), which
  // lives outside this bundle on purpose — see its header comment
  window.__ishshActiveNode = node;
  elCardTag.textContent = `${iconFor(node)} ${tagFor(node)}`;
  elCardTitle.textContent = node.title;
  elCardDesc.textContent = node.desc || '';
  elCardLink.href = node.url && node.url !== '#' ? node.url : '#';
  elCardLink.style.opacity = (node.url && node.url !== '#') ? '1' : '0.5';
  elCard.classList.add('open');
  elCard.setAttribute('aria-hidden','false');
}
function closeCard(){
  elCard.classList.remove('open');
  elCard.setAttribute('aria-hidden','true');
}
elCardClose.addEventListener('click', closeCard);

// ---------- A-Z index view ----------
const elListBody = document.getElementById('list-body');
const elListFilter = document.getElementById('list-filter');

function esc(s){
  return String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function renderList(nodes, filterText){
  const q = (filterText || '').trim();
  const items = nodes
    .filter(n => n.group !== 'sun')
    .filter(n => !q || n.title.includes(q) || (n.desc || '').includes(q))
    .sort((a,b) => a.title.localeCompare(b.title, 'he'));

  if (!items.length){
    elListBody.innerHTML = '<div class="list-empty">לא נמצאו נושאים מתאימים.</div>';
    return;
  }

  let html = '';
  let lastLetter = null;
  for (const n of items){
    const letter = n.title.charAt(0);
    if (letter !== lastLetter){
      html += `<div class="letter-head">${letter}</div>`;
      lastLetter = letter;
    }
    const hasUrl = n.url && n.url !== '#';
    const kindClass = `kind-${n.kind || 'page'}`;
    html += `
      <div class="entry-row ${kindClass}">
        <div class="entry-icon" title="${esc(tagFor(n))}">${iconFor(n)}</div>
        <div class="entry-main">
          <p class="entry-title">${esc(n.title)}</p>
          <span class="entry-tag ${kindClass}">${esc(tagFor(n))}</span>
          ${n.desc ? `<p class="entry-desc">${esc(n.desc)}</p>` : ''}
        </div>
        <div class="entry-links">
          <a class="entry-btn${hasUrl ? '' : ' disabled'}" href="${hasUrl ? esc(n.url) : '#'}" target="_blank" rel="noopener">פתח ↗</a>
        </div>
      </div>`;
  }
  elListBody.innerHTML = html;
}

// ---------- view switching ----------
const elViewMolecule = document.getElementById('view-molecule');
const elViewList = document.getElementById('view-list');
const btnMolecule = document.getElementById('btn-molecule');
const btnList = document.getElementById('btn-list');
let GraphRef = null;

function showView(view){
  const toMolecule = view === 'molecule';
  elViewMolecule.classList.toggle('active', toMolecule);
  elViewList.classList.toggle('active', !toMolecule);
  btnMolecule.classList.toggle('active', toMolecule);
  btnList.classList.toggle('active', !toMolecule);
  btnMolecule.setAttribute('aria-selected', String(toMolecule));
  btnList.setAttribute('aria-selected', String(!toMolecule));
  if (GraphRef){
    if (toMolecule) GraphRef.resumeAnimation(); else GraphRef.pauseAnimation();
  }
  if (!toMolecule) closeCard();
}
btnMolecule.addEventListener('click', () => showView('molecule'));
btnList.addEventListener('click', () => showView('list'));
elListFilter.addEventListener('input', () => renderList(window.__nodes || [], elListFilter.value));

fetch('./data/graph-data.json', { cache: 'no-cache' }) // always revalidate: data changes often and a stale cached copy has bitten us before
  .then(r => r.json())
  .then(data => {
    window.__nodes = data.nodes;
    renderList(data.nodes, '');

    const Graph = ForceGraph3D()(elGraph)
      .graphData(data)
      .backgroundColor('rgba(0,0,0,0)')
      .showNavInfo(false)
      .nodeLabel(null)
      .nodeThreeObject(buildNodeObject)
      .nodeThreeObjectExtend(false)
      .linkColor(linkColor)
      .linkWidth(l => l.kind === 'topic' ? 1.6 : 0.6)
      .linkOpacity(1)
      .linkCurvature(l => l.kind === 'topic' ? 0.25 : 0.08)
      .linkDirectionalParticles(l => l.kind === 'topic' ? 3 : 1)
      .linkDirectionalParticleWidth(l => l.kind === 'topic' ? 2.6 : 1.2)
      .linkDirectionalParticleSpeed(0.004)
      .linkDirectionalParticleColor(linkColor)
      .onNodeClick(node => {
        openCard(node);
        elHint.classList.add('fade');
        const dist = 90;
        const ratio = 1 + dist / Math.hypot(node.x||1e-6, node.y||1e-6, node.z||1e-6);
        Graph.cameraPosition(
          { x: node.x*ratio, y: node.y*ratio, z: node.z*ratio },
          node,
          900
        );
      })
      .onBackgroundClick(closeCard);

    // gentle ambient rotation, pauses on interaction
    const controls = Graph.controls();
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.35;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    let idleTimer = null;
    function userInteracted(){
      controls.autoRotate = false;
      elHint.classList.add('fade');
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => { controls.autoRotate = true; }, 6000);
    }
    elGraph.addEventListener('pointerdown', userInteracted);
    elGraph.addEventListener('wheel', userInteracted, { passive:true });

    // soft ambient + point light so materials aren't flat
    Graph.scene().add(new THREE.AmbientLight(0xffffff, 0.55));
    const pl = new THREE.PointLight(0xfff2cf, 1.4, 0, 0.6);
    pl.position.set(0,0,0);
    Graph.scene().add(pl);

    // sizing
    Graph.width(innerWidth).height(innerHeight);
    addEventListener('resize', () => Graph.width(innerWidth).height(innerHeight));

    // settle the physics then stop jitter — spread the molecule out generously
    Graph.d3Force('charge').strength(-420).distanceMax(600);
    Graph.d3Force('link')
      .distance(l => {
        const srcGroup = (l.source && l.source.group) || '';
        if (srcGroup === 'sun') return 230;
        return l.kind === 'topic' ? 160 : 100;
      })
      .strength(0.6);
    Graph.cooldownTicks(500);

    // frame the whole molecule nicely once the layout settles
    let framed = false;
    Graph.onEngineStop(() => {
      if (framed) return;
      framed = true;
      Graph.zoomToFit(700, 70);
    });

    GraphRef = Graph;
  })
  .catch(() => {
    elGraph.innerHTML = '<div style="position:absolute;inset:0;display:flex;align-items:center;' +
      'justify-content:center;text-align:center;padding:30px;color:#cdd3f5;font-size:15px;">' +
      'לא הצלחתי לטעון את נתוני המפה. פתחו את הדף דרך שרת (GitHub Pages וכדומה) ולא כקובץ מקומי בכפול-קליק.</div>';
  });
