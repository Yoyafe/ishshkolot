// "Logo badges" for the molecule — each node whose site has a real designed
// logo gets that logo as a round badge on its star, instead of a plain color
// sphere. Lives outside molecule/js/bundle.js on purpose: it's a hand-written,
// unbundled module, so adding or changing a logo never requires touching the
// esbuild pipeline or re-bundling app.js. It only talks to the bundle through
// one tiny hook, window.__ishshAddLogo, called once per node from
// buildNodeObject() in app.js (and the matching surgical patch in bundle.js).
//
// IMPORTANT: this file does NOT import three.js itself. An earlier version
// did (`import * as THREE from '.../+esm'`), which is wrong: a dynamic ESM
// import is asynchronous, and buildNodeObject() runs synchronously as soon as
// the graph data arrives — on a real page load this hook often isn't defined
// yet by the time the first nodes are built, so logos silently never appear
// (observed directly: window.__ishshAddLogo was still "undefined" ~1.5s after
// navigation on a fresh load). Instead, every node group bundle.js builds
// already contains a Sprite (the glow) and another Sprite with a CanvasTexture
// (the label) — this file borrows those exact constructors and the label's
// already-correct colorSpace value from the node's own group, at the moment
// the hook fires. That makes this file plain, synchronous, dependency-free
// JS: no network fetch, no race, nothing to await.
(function(){
  // duplicated from app.js on purpose (keep in sync) — same reasoning as
  // transport.js's copy of colorFor(): this file must never import from the
  // bundle, so a parent-lookup for moon-groups is kept small and local here.
  const PARENT_OF_MOON_GROUP = {
    'moon-kitatanach': 'kitatanach',
    'moon-tzeida': 'tzeida',
    // east-side grew its own sub-site (the Lower East Side hub, with its own
    // fedora logo) on 2026-12-27, so its moon-pages now point at that logo
    // instead of the sun's — see 'east-side' in LOGO_URLS below.
    'moon-east-side': 'east-side',
    // these two aren't moon-pages of a separately-hosted site — they're
    // folders living inside the ishshkolot repo itself, so they count as
    // "ishshkolot" (the sun) rather than having a designed logo of their own
    'ezra-nashim': 'sun',
  };

  // Which site groups have a real logo, and where to find it. A group with no
  // entry here (and no moon-parent with an entry) keeps its plain color star,
  // exactly as before.
  const LOGO_URLS = {
    sun: './assets/logos/ishshkolot.png',
    tzeida: './assets/logos/tzeida.svg',
    recipes: './assets/logos/recipes.png',
    'yafe-library': './assets/logos/yafe-library.png',
    'east-side': './assets/logos/east-side.png',
    kitatanach: './assets/logos/kitatanach.png',
    drawing: './assets/logos/drawing.svg',
    quantum: './assets/logos/quantum.svg',
    religions: './assets/logos/religions.svg',
    islam: './assets/logos/islam.svg',
    christianity: './assets/logos/christianity.svg',
    alberuni: './assets/logos/alberuni.svg',
    economics: './assets/logos/economics.svg',
  };

  function logoGroupFor(group){
    if (LOGO_URLS[group]) return group;
    const parent = PARENT_OF_MOON_GROUP[group];
    return (parent && LOGO_URLS[parent]) ? parent : null;
  }

  // One round-masked texture per logo URL, built once and reused for every
  // node (a parent site star and all of its moon children share one texture).
  const textureCache = {};
  const pending = {};
  function roundLogoTexture(url, TextureCtor, colorSpace, onReady){
    if (textureCache[url]) { onReady(textureCache[url]); return; }
    if (pending[url]) { pending[url].push(onReady); return; }
    pending[url] = [onReady];
    const img = new Image();
    img.onload = function(){
      const size = 256;
      const cv = document.createElement('canvas');
      cv.width = cv.height = size;
      const ctx = cv.getContext('2d');
      ctx.save();
      ctx.beginPath();
      ctx.arc(size/2, size/2, size/2 - 2, 0, Math.PI*2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(img, 0, 0, size, size);
      ctx.restore();
      const tex = new TextureCtor(cv);
      tex.needsUpdate = true;
      if (colorSpace) tex.colorSpace = colorSpace;
      textureCache[url] = tex;
      const waiters = pending[url] || [];
      delete pending[url];
      waiters.forEach(fn => fn(tex));
    };
    img.onerror = function(){
      // a missing/broken logo file should never break the molecule — the
      // node just keeps its plain color star, silently
      delete pending[url];
    };
    img.src = url;
  }

  window.__ishshAddLogo = function(group, node, radius){
    const logoGroup = logoGroupFor(node.group);
    if (!logoGroup) return;
    // children at this point, built just above in buildNodeObject: [0] glow
    // sprite, [1] core mesh, [2] label sprite (with CanvasTexture + colorSpace
    // already set) — borrow their constructors instead of importing our own
    const label = group.children[2];
    if (!label || !label.isSprite || !label.material || !label.material.map) return;
    const SpriteCtor = label.constructor;
    const SpriteMaterialCtor = label.material.constructor;
    const TextureCtor = label.material.map.constructor;
    const colorSpace = label.material.map.colorSpace;
    roundLogoTexture(LOGO_URLS[logoGroup], TextureCtor, colorSpace, function(tex){
      // depthTest:false matches the label sprite just above: both sit at the
      // group's own center, i.e. "inside" the opaque core mesh from the
      // camera's point of view, so without this they're hidden behind it
      const mat = new SpriteMaterialCtor({ map: tex, transparent: true, depthWrite: false, depthTest: false });
      const sprite = new SpriteCtor(mat);
      const scale = radius * 1.35;
      sprite.scale.set(scale, scale, 1);
      sprite.renderOrder = 1; // above the glow (0), below the label (999)
      group.add(sprite);
    });
  };

  // Same LOGO_URLS/logoGroupFor lookup, exposed for the plain-HTML A-Z index
  // list (bundle.js's FB() calls this instead of its default kind-emoji when
  // it's defined) — no textures or three.js involved here, just a URL string
  // for an <img src>, so it's trivial compared to __ishshAddLogo above.
  window.__ishshListIconUrl = function(node){
    const logoGroup = logoGroupFor(node.group);
    return logoGroup ? LOGO_URLS[logoGroup] : null;
  };
})();
