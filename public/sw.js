const CACHE = 'blackops-v22';
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const response = await fetch('/');
    const html = await response.clone().text();
    await cache.put('/', response);
    const bundled = [...html.matchAll(/(?:src|href)="(\/assets\/[^" ]+)"/g)].map(match => match[1]);
    const local = ['/manifest.webmanifest','/icon-192.png','/icon-512.png','/icon.svg','/images/operation-coast.png',
      ...['tree1.glb','tree2.glb','tree3.glb','q-nature150-bush-1.glb','q-nature150-rock-1.glb','q-nature150-pinetree-1.glb','rifle.glb','pistol.glb','service-pistol.glb','fp-pistol.glb','fp-rifle.glb','afk-commando.glb','afk-animation-source.glb','arms_basecolor.webp','arms_normal.webp','watercraft/container.glb','watercraft/fishing-boat.glb','car/truck.glb','survival/barrel.glb','watercraft/Textures/colormap.png','car/Textures/colormap.png','survival/Textures/colormap.png'].map(f=>'/assets/models/'+f),
      ...['ph_bicolour_gravel/albedo.jpg','ph_bicolour_gravel/normal.jpg','ph_concrete_wall_006/albedo.jpg','ph_concrete_wall_006/normal.jpg','ph_painted_plaster_wall/albedo.jpg','ph_gravel_embedded_concrete/albedo.jpg','ph_gravel_embedded_concrete/normal.jpg'].map(f=>'/assets/textures/'+f),
      ...['tree_small_02.glb','pine_sapling_01.glb','boulder_01.glb','boulder_03.glb','military-crate.glb','radio.glb','sky.hdr','rock-face.glb','barrel.glb','road-barrier.glb'].map(f=>'/assets/real/'+f),
      '/assets/audio/gunshot_cc0.ogg','/assets/audio/impact_wall_cc0.ogg','/assets/audio/afk-music.ogg','/assets/audio/birds.ogg',...['captains_log','safe_space'].map(f=>'/assets/audio/music/'+f+'.ogg'),...['click_0','hover_0','open_0','close_0','tab_0','toggle_0','confirm_0'].map(f=>'/assets/audio/ui/'+f+'.ogg'),...['equip_0','equip_1','jump','land','reload_mag_in','reload_mag_out','reload_bolt','rifle_shot_1','rifle_shot_2','hit_marker','dry_click'].map(f=>'/assets/audio/foley/'+f+'.ogg'),'/assets/audio/amb_wind_loop.ogg','/assets/audio/amb_sea_loop.ogg',...['1','2','3'].map(i=>'/assets/audio/step_concrete_'+i+'.ogg'),...['000','001','002'].map(i=>'/assets/audio/steps/grass_'+i+'.ogg')];
    const audioFallbacks=local.filter(path=>path.startsWith('/assets/audio/')&&path.endsWith('.ogg')).map(path=>path.replace(/\.ogg$/,'.mp3'));
    await cache.addAll([...local, ...audioFallbacks, ...bundled]);
    const css = await Promise.all(bundled.filter(path => path.endsWith('.css')).map(path => cache.match(path).then(response => response.text())));
    const fonts = [...new Set(css.flatMap(text => [...text.matchAll(/url\((\/assets\/[^)]+\.woff2)\)/g)].map(match => match[1])))];
    await cache.addAll(fonts); await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => { event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('blackops-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    const hit=await cache.match(event.request,{ignoreVary:true});if(hit)return hit;
    const response=await fetch(event.request);
    if(response.ok)await cache.put(event.request,response.clone()).catch(error=>console.warn('Mise en cache impossible',error));
    return response;
  }));
});
