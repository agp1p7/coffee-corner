/* ==========================================================================
   一隅・咖啡角 — On-Demand Module Lazy Loader (coffee-lazy-loader.js)
   Zero-dependency script loader for heavy secondary modal modules while
   keeping every asset precached in sw.js for 100% offline availability.
   ========================================================================== */
(function (root) {
  'use strict';

  const MANIFEST = {
    wrapped: {
      src: './coffee-wrapped.js?v=2',
      globalKey: 'CoffeeWrapped'
    },
    passport: {
      src: './coffee-passport.js?v=2',
      globalKey: 'CoffeePassport'
    },
    shareCard: {
      src: './coffee-share-card-renderer.js?v=layout-c-12theme-3',
      globalKey: 'CoffeeCardB'
    },
    qr: {
      src: './coffee-qr.js?v=1',
      globalKey: 'CoffeeQR'
    },
    bleScale: {
      src: './coffee-ble-scale.js?v=1',
      globalKey: 'CoffeeBleScale'
    },
    experiments: {
      src: './coffee-experiments.js?v=1',
      globalKey: 'CoffeeExperiments'
    }
  };

  const inflight = new Map();

  function isLoaded(key) {
    const entry = MANIFEST[key];
    if (!entry) return false;
    return !!(root && root[entry.globalKey]);
  }

  function load(key) {
    const entry = MANIFEST[key];
    if (!entry) return Promise.reject(new Error(`Unknown lazy module: ${key}`));
    if (isLoaded(key)) return Promise.resolve(root[entry.globalKey]);
    if (typeof document === 'undefined') {
      return Promise.reject(new Error('Document unavailable for lazy script load'));
    }
    if (inflight.has(key)) return inflight.get(key);

    const p = new Promise((resolve, reject) => {
      const basePath = entry.src.split('?')[0].replace(/^\.\//, '');
      const existing = Array.from(document.querySelectorAll('script[src]')).find(
        (s) => (s.getAttribute('src') || '').includes(basePath)
      );
      if (existing && isLoaded(key)) {
        resolve(root[entry.globalKey]);
        return;
      }

      const script = document.createElement('script');
      script.src = entry.src;
      script.async = true;
      script.onload = () => {
        inflight.delete(key);
        if (isLoaded(key)) {
          resolve(root[entry.globalKey]);
        } else {
          reject(new Error(`Lazy module ${key} loaded without exporting ${entry.globalKey}`));
        }
      };
      script.onerror = () => {
        inflight.delete(key);
        script.remove();
        reject(new Error(`Failed to load lazy module: ${entry.src}`));
      };
      document.head.appendChild(script);
    });

    inflight.set(key, p);
    return p;
  }

  function ensure(keys) {
    const list = Array.isArray(keys) ? keys : [keys];
    return Promise.all(list.map((k) => load(k)));
  }

  const api = {
    MANIFEST,
    isLoaded,
    load,
    ensure
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === 'object') {
    root.CoffeeLazy = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
