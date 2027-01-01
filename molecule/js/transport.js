// "Beam me up" transport effect for the molecule's card-open-link button.
//
// Deliberately kept OUT of app.js/bundle.js: that bundle is built with esbuild
// from three.js + 3d-force-graph, and a past attempt to rebuild it (for an
// unrelated change) silently broke 3D rendering in production even though
// every check available in this environment passed. This file is a plain,
// unbundled script with no dependency on three.js at all, loaded after
// bundle.js — so touching it can never risk the graph itself.
//
// The only hook into the bundle is a single line added to app.js/bundle.js's
// openCard(): `window.__ishshActiveNode = node;`. Everything else here reads
// the DOM only.
//
// The color palette below is intentionally duplicated from app.js's COLORS —
// if that palette changes, update it here too so the effect keeps matching
// the clicked node's own color.
(function(){
  const COLORS = {
    sun:              { core: '#ffe2a0', glow: '#ffcf6b' },
    kitatanach:       { core: '#7fe9df', glow: '#38c6b8' },
    tzeida:           { core: '#ffb499', glow: '#ff7a52' },
    recipes:          { core: '#c6ec8a', glow: '#8fc94a' },
    islam:            { core: '#cbb3ff', glow: '#9166ff' },
    genealogy:        { core: '#f0d9a6', glow: '#d2a953' },
    'east-side':      { core: '#ffcf8a', glow: '#e08a2e' },
    'ezra-nashim':    { core: '#e8c9a0', glow: '#b9825a' },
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
  function hexToRgb(hex){
    const h = (hex || '#8899cc').replace('#','');
    const r = parseInt(h.substring(0,2),16) || 0;
    const g = parseInt(h.substring(2,4),16) || 0;
    const b = parseInt(h.substring(4,6),16) || 0;
    return `${r},${g},${b}`;
  }

  const elCardLink = document.getElementById('card-link');
  const elTransport = document.getElementById('transport-canvas');
  if (!elCardLink || !elTransport) return;
  const ctx = elTransport.getContext('2d');

  let animating = false;
  let skip = false;

  function resize(){
    elTransport.width = innerWidth;
    elTransport.height = innerHeight;
  }
  resize();
  addEventListener('resize', resize);

  // an original, procedurally synthesized "materializing" sound — not
  // sampled from anywhere — filtered noise shimmer + a rising sweep + a
  // settling tail
  function playTransportSound(){
    try{
      const Actx = window.AudioContext || window.webkitAudioContext;
      if (!window.__ishshAudioCtx) window.__ishshAudioCtx = new Actx();
      const actx = window.__ishshAudioCtx;
      const now = actx.currentTime;

      const bufferSize = Math.floor(actx.sampleRate * 1.4);
      const buffer = actx.createBuffer(1, bufferSize, actx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i=0;i<bufferSize;i++) data[i] = Math.random()*2-1;
      const noise = actx.createBufferSource();
      noise.buffer = buffer;
      const bandpass = actx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(900, now);
      bandpass.frequency.exponentialRampToValueAtTime(5200, now+0.9);
      bandpass.Q.value = 0.7;
      const noiseGain = actx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.09, now+0.5);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now+1.3);
      noise.connect(bandpass); bandpass.connect(noiseGain); noiseGain.connect(actx.destination);
      noise.start(now); noise.stop(now+1.4);

      const osc = actx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(1100, now+0.9);
      const oscGain = actx.createGain();
      oscGain.gain.setValueAtTime(0.0001, now);
      oscGain.gain.linearRampToValueAtTime(0.045, now+0.15);
      oscGain.gain.linearRampToValueAtTime(0.03, now+0.7);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, now+1.1);
      osc.connect(oscGain); oscGain.connect(actx.destination);
      osc.start(now); osc.stop(now+1.15);

      const osc2 = actx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1500, now+0.9);
      osc2.frequency.exponentialRampToValueAtTime(500, now+1.4);
      const g2 = actx.createGain();
      g2.gain.setValueAtTime(0.0001, now+0.9);
      g2.gain.linearRampToValueAtTime(0.05, now+0.95);
      g2.gain.exponentialRampToValueAtTime(0.0001, now+1.45);
      osc2.connect(g2); g2.connect(actx.destination);
      osc2.start(now+0.9); osc2.stop(now+1.5);
    }catch(e){}
  }

  function runTransport(rgb, onDone){
    const W = elTransport.width, H = elTransport.height;
    const cx = W/2, cy = H/2;
    const BEAM_COUNT = 10;
    const beamAngles = [];
    for (let i=0;i<BEAM_COUNT;i++) beamAngles.push(Math.random()*Math.PI*2);
    const particles = [];
    const N = 520;
    for (let i=0;i<N;i++){
      const angle = Math.random()*Math.PI*2;
      const dist = Math.random()*Math.max(W,H)*0.6;
      const speed = 2 + Math.random()*7;
      particles.push({
        x: cx + Math.cos(angle)*dist*0.15,
        y: cy + Math.sin(angle)*dist*0.15,
        vx: Math.cos(angle)*speed,
        vy: Math.sin(angle)*speed,
        r: 1 + Math.random()*2.8,
        life: 0,
        maxLife: 40 + Math.random()*50
      });
    }
    const DURATION = 1500;
    const t0 = performance.now();
    skip = false;
    animating = true;

    function frame(now){
      if (skip){
        ctx.clearRect(0,0,W,H);
        animating = false;
        onDone();
        return;
      }
      const elapsed = now - t0;
      const prog = Math.min(1, elapsed / DURATION);
      ctx.clearRect(0,0,W,H);

      const flash = Math.max(0, Math.sin(prog*Math.PI));
      ctx.fillStyle = `rgba(4,5,13,${0.55*flash})`;
      ctx.fillRect(0,0,W,H);
      if (prog > 0.35 && prog < 0.75){
        const t = (prog-0.35)/0.4;
        const a = Math.sin(t*Math.PI)*0.6;
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
        ctx.fillRect(0,0,W,H);
      }

      const maxLen = Math.max(W,H)*0.75;
      for (let i=0;i<BEAM_COUNT;i++){
        const ang = beamAngles[i] + prog*2.4;
        const reach = Math.min(1, prog*2.6);
        const len = maxLen * reach * (0.55 + 0.45*Math.sin(i*1.7 + prog*6));
        const bx = cx + Math.cos(ang)*len;
        const by = cy + Math.sin(ang)*len;
        const beamAlpha = (1-prog) * 0.55;
        if (beamAlpha > 0.01){
          const grad = ctx.createLinearGradient(cx,cy,bx,by);
          grad.addColorStop(0, `rgba(${rgb},${Math.min(1,beamAlpha*1.3).toFixed(2)})`);
          grad.addColorStop(1, `rgba(${rgb},0)`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.6;
          ctx.shadowColor = `rgba(${rgb},0.85)`;
          ctx.shadowBlur = 7;
          ctx.beginPath();
          ctx.moveTo(cx,cy);
          ctx.lineTo(bx,by);
          ctx.stroke();
        }
      }
      ctx.shadowBlur = 0;

      for (const p of particles){
        p.x += p.vx; p.y += p.vy;
        p.vx *= 0.985; p.vy *= 0.985;
        p.life++;
        const lifeRatio = p.life / p.maxLife;
        const alpha = Math.max(0, 1 - lifeRatio);
        if (alpha <= 0) continue;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${rgb},${alpha.toFixed(2)})`;
        ctx.shadowColor = `rgba(${rgb},0.9)`;
        ctx.shadowBlur = 9;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      if (prog < 1){
        requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0,0,W,H);
        animating = false;
        onDone();
      }
    }
    requestAnimationFrame(frame);
  }

  // Only intercepts a plain left-click's default action. Ctrl/cmd/middle/
  // right-click keep the native href+target=_blank behavior untouched, so
  // "open in new tab" still works normally for anyone who uses it.
  elCardLink.addEventListener('click', function(e){
    const node = window.__ishshActiveNode;
    if (!node || !node.url || node.url === '#') return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (animating){
      skip = true;
      return;
    }
    const url = node.url;
    const colors = colorFor(node.group);
    const rgb = hexToRgb(colors.glow || colors.core);
    const elCard = document.getElementById('card');
    if (elCard) elCard.classList.remove('open');
    playTransportSound();
    runTransport(rgb, function(){
      window.location.href = url;
    });
  });
})();
