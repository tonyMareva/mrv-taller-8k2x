// Service worker Mareva — cachea la app para funcionar 100% sin conexión
// IMPORTANTE: cada vez que subas una versión nueva de index.html, sube TAMBIÉN
// este archivo cambiando el número de CACHE (v2, v3, v4...).
// Desde v29: la página (index.html) se pide SIEMPRE primero a internet, así el
// móvil coge la versión nueva en cuanto hay conexión. Sin conexión usa la copia
// guardada. Al instalar se descarga saltándose la caché del navegador
// (cache:'reload') para no guardar por error la versión vieja.
var CACHE='mareva-v29';
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return c.addAll([new Request('./',{cache:'reload'}),new Request('./index.html',{cache:'reload'})])
      .catch(function(){return c.add(new Request('./',{cache:'reload'}));});
  }).then(function(){return self.skipWaiting();}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});
function esPagina(req){
  return req.mode==='navigate'||/\/(index\.html)?(\?.*)?$/.test(new URL(req.url).pathname);
}
self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET')return;
  if(esPagina(req)){
    // Internet primero; si no hay conexión, la copia guardada
    e.respondWith(
      fetch(req,{cache:'no-store'}).then(function(resp){
        if(resp&&resp.ok){var cl=resp.clone();caches.open(CACHE).then(function(c){c.put('./',cl);});}
        return resp;
      }).catch(function(){
        return caches.match(req,{ignoreSearch:true}).then(function(r){return r||caches.match('./');});
      })
    );
    return;
  }
  e.respondWith(
    caches.match(req,{ignoreSearch:true}).then(function(r){
      if(r)return r;
      return fetch(req).then(function(resp){
        var cl=resp.clone();
        caches.open(CACHE).then(function(c){c.put(req,cl);});
        return resp;
      }).catch(function(){return caches.match('./');});
    })
  );
});
