// "Logo badges" for the molecule — each node whose site has a real designed
// logo gets that logo as a round badge on its star, instead of a plain color
// sphere. Lives outside molecule/js/bundle.js on purpose: it's a hand-written,
// unbundled module, so adding or changing a logo never requires touching the
// esbuild pipeline or re-bundling app.js. It only talks to the bundle through
// one tiny hook, window.__ishshAddLogo, called once per node from
// buildNodeObject() in app.js (and the matching surgical patch in bundle.js).
//
// It imports its own copy of three.js (same version/CDN as the bundle) rather
// than reaching into the bundle's internals, which are minified and whose
// internal variable names are not a stable contract to depend on. Modern
// three.js identifies objects by `isSprite`/`isObject3D`-style flags rather
// than `instanceof` against a single shared module instance, so a Sprite built
// from this separate import still renders correctly inside the bundle's scene.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.179.1/+esm';

(function(){
  // duplicated from app.js on purpose (keep in sync) — same reasoning as
  // transport.js's copy of colorFor(): this file must never import from the
  // bundle, so a parent-lookup for moon-groups is kept small and local here.
  const PARENT_OF_MOON_GROUP = {
    'moon-kitatanach': 'kitatanach',
    'moon-tzeida': 'tzeida',
  };

  // Which site groups have a real logo, and where to find it. A group with no
  // entry here (and no moon-parent with an entry) keeps its plain color star,
  // exactly as before.
  const LOGO_URLS = {
    tzeida: './assets/logos/tzeida.svg',
    recipes: './assets/logos/recipes.png',
    // kitatanach: pending the yeshiva's logo file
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
  function roundLogoTexture(url, onReady){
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
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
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
    roundLogoTexture(LOGO_URLS[logoGroup], function(tex){
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
      const sprite = new THREE.Sprite(mat);
      const scale = radius * 1.35;
      sprite.scale.set(scale, scale, 1);
      sprite.renderOrder = 2;
      group.add(sprite);
    });
  };
})();
