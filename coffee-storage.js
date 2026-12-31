// coffee-storage.js
// IndexedDB 漸進儲存層（突破 localStorage 5MB 限制、附自動遷移與回滾備份、設定頁容量監測）
(function () {
  'use strict';

  const DB_NAME = 'yiyu-coffee-db';
  const DB_VERSION = 1;
  const STORE_NAME = 'kv';
  const MAIN_KEY = 'yiyu-coffee-v2';
  const BACKUP_KEY = 'yiyu-coffee-v2-pre-idb-backup';
  const PRIMARY_FLAG_KEY = 'yiyu-coffee-idb-primary';
  const META_KEY = 'yiyu-coffee-meta';
  const LS_UPDATED_AT_KEY = 'yiyu-coffee-ls-updated-at';

  let idbPromise = null;
  let idbPrimaryActive = false;

  function openIDB() {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    if (idbPromise) return idbPromise;
    idbPromise = new Promise(resolve => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const d = req.result;
          if (!d.objectStoreNames.contains(STORE_NAME)) {
            d.createObjectStore(STORE_NAME, { keyPath: 'key' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
    return idbPromise;
  }

  async function idbGet(key) {
    const d = await openIDB();
    if (!d) return null;
    return new Promise(resolve => {
      try {
        const tx = d.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
  }

  async function idbPut(key, value, updatedAt) {
    const d = await openIDB();
    if (!d) return false;
    const ts = Number.isFinite(Number(updatedAt)) ? Number(updatedAt) : Date.now();
    return new Promise(resolve => {
      try {
        const tx = d.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put({ key, value, updatedAt: ts });
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) {
        resolve(false);
      }
    });
  }

  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n >= 1048576) return (n / 1048576).toFixed(2) + ' MB';
    if (n >= 1024) return (n / 1024).toFixed(1) + ' KB';
    return n + ' B';
  }

  async function getStorageStats() {
    let lsBytes = 0;
    try {
      const raw = localStorage.getItem(MAIN_KEY) || (typeof db !== 'undefined' && db ? JSON.stringify(db) : '');
      lsBytes = raw.length * 2;
    } catch (e) {}
    let usage = null, quota = null, pct = null;
    if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.estimate === 'function') {
      try {
        const est = await navigator.storage.estimate();
        if (Number.isFinite(est.usage)) usage = est.usage;
        if (Number.isFinite(est.quota) && est.quota > 0) quota = est.quota;
        if (usage !== null && quota !== null) pct = Math.min(100, Math.round((usage / quota) * 1000) / 10);
      } catch (e) {}
    }
    const idbSupported = typeof indexedDB !== 'undefined';
    let idbPrimary = idbPrimaryActive;
    if (!idbPrimary) {
      try { idbPrimary = localStorage.getItem(PRIMARY_FLAG_KEY) === '1'; } catch (e) {}
    }
    if (!idbPrimary && idbSupported) {
      try {
        const metaRec = await idbGet(META_KEY);
        if (metaRec && metaRec.value && metaRec.value.idbPrimary === true) idbPrimary = true;
      } catch (e) {}
    }
    return { lsBytes, usage, quota, pct, idbSupported, idbPrimary };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { DB_NAME, STORE_NAME, MAIN_KEY, BACKUP_KEY, META_KEY, LS_UPDATED_AT_KEY, formatBytes, getStorageStats };
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.CoffeeStorage) return;

  const isEn = () => document.documentElement.lang === 'en';
  const L = (zh, en) => (isEn() ? en : zh);

  function mirrorSnapshot(json, updatedAt, markIdbPrimary = false) {
    if (!json) return Promise.resolve(false);
    const ts = Number.isFinite(Number(updatedAt)) ? Number(updatedAt) : Date.now();
    if (markIdbPrimary) {
      idbPrimaryActive = true;
      try { localStorage.setItem(PRIMARY_FLAG_KEY, '1'); } catch (e) {}
    } else {
      try { localStorage.setItem(LS_UPDATED_AT_KEY, String(ts)); } catch (e) {}
      if (idbPrimaryActive) {
        idbPrimaryActive = false;
        try { localStorage.removeItem(PRIMARY_FLAG_KEY); } catch (e) {}
      }
    }
    const pMain = idbPut(MAIN_KEY, json, ts);
    const pMeta = idbPut(META_KEY, { idbPrimary: !!markIdbPrimary, updatedAt: ts }, ts);
    return Promise.all([pMain, pMeta]).then(([wroteMain]) => wroteMain).catch(() => false);
  }

  // Wrap global save() to mirror into IndexedDB and survive localStorage QuotaExceededError
  function wrapGlobalSave() {
    if (typeof window.save !== 'function' || window.save._idbWrapped) return;
    const origSave = window.save;
    const wrapped = function () {
      let json = '';
      try {
        if (typeof db !== 'undefined' && db) json = JSON.stringify(db);
      } catch (e) {}

      const canPersist = (typeof store === 'undefined' || store || idbPrimaryActive);
      if (!canPersist) {
        return origSave.apply(this, arguments);
      }

      const savedAt = Date.now();
      let ok = false;
      if (json) {
        try {
          localStorage.setItem(MAIN_KEY, json);
          ok = true;
          try { localStorage.setItem(LS_UPDATED_AT_KEY, String(savedAt)); } catch (e) {}
          if (typeof store !== 'undefined') store = true;
          if (idbPrimaryActive) {
            idbPrimaryActive = false;
            try { localStorage.removeItem(PRIMARY_FLAG_KEY); } catch (e) {}
            idbPut(META_KEY, { idbPrimary: false, updatedAt: savedAt }, savedAt).catch(() => {});
          }
        } catch (e) {
          ok = false;
        }
      } else {
        try {
          ok = origSave.apply(this, arguments);
        } catch (e) {
          ok = false;
        }
      }

      if (json) {
        if (ok) {
          idbPut(MAIN_KEY, json, savedAt).catch(() => {});
          setTimeout(renderStorageMeter, 80);
          return true;
        } else if (typeof indexedDB !== 'undefined') {
          // Fallback: localStorage full -> persist cleanly to IndexedDB instead of failing
          idbPrimaryActive = true;
          if (typeof store !== 'undefined') store = true;
          try { localStorage.setItem(PRIMARY_FLAG_KEY, '1'); } catch (e) {}
          mirrorSnapshot(json, savedAt, true).then(wrote => {
            const st = document.getElementById('storageStatus');
            if (wrote) {
              if (typeof store !== 'undefined') store = true;
              if (st) st.textContent = L('IndexedDB 擴充儲存模式 · 建議定期備份', 'IndexedDB extended storage · back up periodically');
              renderStorageMeter();
            } else {
              idbPrimaryActive = false;
              if (typeof store !== 'undefined') store = false;
              if (st) st.textContent = L('儲存失敗，請備份。', 'Local save failed. Export a backup.');
              if (typeof msg === 'function') msg(L('儲存失敗，請備份', 'Save failed; export a backup'));
            }
          }).catch(() => {});
          return true;
        } else {
          return origSave.apply(this, arguments);
        }
      }
      return ok;
    };
    wrapped._idbWrapped = true;
    window.save = wrapped;
  }

  // Initial migration & hydration
  async function initMigrationAndHydration() {
    if (typeof indexedDB === 'undefined') return;
    try {
      const existingBackup = await idbGet(BACKUP_KEY);
      let lsRaw = null;
      let lsUpdatedAt = 0;
      let lsPrimaryFlag = false;
      try {
        lsRaw = localStorage.getItem(MAIN_KEY);
        lsUpdatedAt = Number(localStorage.getItem(LS_UPDATED_AT_KEY)) || 0;
        lsPrimaryFlag = localStorage.getItem(PRIMARY_FLAG_KEY) === '1';
      } catch (e) {}

      if (!existingBackup && lsRaw) {
        await idbPut(BACKUP_KEY, lsRaw);
      }
      const idbRec = await idbGet(MAIN_KEY);
      const idbMetaRec = await idbGet(META_KEY);
      const idbPrimaryMeta = Boolean(idbMetaRec && idbMetaRec.value && idbMetaRec.value.idbPrimary === true);
      const isPrimary = idbPrimaryMeta || lsPrimaryFlag;
      const idbUpdatedAt = Number(idbRec && idbRec.updatedAt) || 0;
      const idbIsNewer = Boolean(idbRec && idbRec.value && idbUpdatedAt > lsUpdatedAt && idbRec.value !== lsRaw);

      if (idbRec && idbRec.value && (!lsRaw || isPrimary || idbIsNewer)) {
        try {
          const parsed = JSON.parse(idbRec.value);
          const valid = typeof migrate === 'function' ? migrate(parsed) : parsed;
          if (typeof db !== 'undefined' && db && valid && Array.isArray(valid.recipes) && valid.recipes.length > 0) {
            const prevEquipObj = db.equipment && typeof db.equipment === 'object' ? db.equipment : null;
            const prevBeanObj = db.beanCatalog && typeof db.beanCatalog === 'object' ? db.beanCatalog : null;
            const prevCafeObj = db.cafeLogs && typeof db.cafeLogs === 'object' ? db.cafeLogs : null;
            for (const k of Object.keys(db)) {
              if (!(k in valid)) delete db[k];
            }
            Object.assign(db, valid);
            if (prevEquipObj && Array.isArray(prevEquipObj.items) && valid.equipment && Array.isArray(valid.equipment.items)) {
              prevEquipObj.version = valid.equipment.version ?? 1;
              prevEquipObj.legacyImported = valid.equipment.legacyImported ?? true;
              prevEquipObj.items.splice(0, prevEquipObj.items.length, ...valid.equipment.items);
              db.equipment = prevEquipObj;
            }
            if (prevBeanObj && Array.isArray(prevBeanObj.items) && valid.beanCatalog && Array.isArray(valid.beanCatalog.items)) {
              prevBeanObj.version = valid.beanCatalog.version ?? 1;
              prevBeanObj.items.splice(0, prevBeanObj.items.length, ...valid.beanCatalog.items);
              db.beanCatalog = prevBeanObj;
            }
            if (prevCafeObj && Array.isArray(prevCafeObj) && Array.isArray(valid.cafeLogs)) {
              prevCafeObj.splice(0, prevCafeObj.length, ...valid.cafeLogs);
              db.cafeLogs = prevCafeObj;
            }
            idbPrimaryActive = isPrimary || !lsRaw;
            if (typeof store !== 'undefined') store = true;
            if (idbPrimaryActive) {
              const st = document.getElementById('storageStatus');
              if (st) st.textContent = L('IndexedDB 擴充儲存模式 · 建議定期備份', 'IndexedDB extended storage · back up periodically');
            }
            const isBrewActive = typeof run !== 'undefined' && !!run;
            if (!isBrewActive && typeof selected !== 'undefined' && !db.recipes.some(r => r && r.id === selected)) {
              selected = db.recipes[0].id;
            }
            if (!isBrewActive && typeof load === 'function') load();
            if (typeof logs === 'function') logs();
            if (typeof render === 'function') render();
            try {
              window.dispatchEvent(new CustomEvent('coffee-storage-hydrated', { detail: { idbPrimary: idbPrimaryActive, updatedAt: idbUpdatedAt } }));
            } catch (e) {}
            if (typeof window.CoffeeScheduleVisualSync === 'function') {
              try { window.CoffeeScheduleVisualSync(); } catch (e) {}
            }
          }
        } catch (e) {
          console.warn('[CoffeeStorage] IndexedDB hydrate skipped:', e);
        }
      } else if (lsRaw && !idbRec) {
        const now = Date.now();
        await idbPut(MAIN_KEY, lsRaw, now);
        try { localStorage.setItem(LS_UPDATED_AT_KEY, String(now)); } catch (e) {}
      } else if (lsRaw && idbRec && idbRec.value === lsRaw && lsUpdatedAt === 0 && idbUpdatedAt > 0) {
        try { localStorage.setItem(LS_UPDATED_AT_KEY, String(idbUpdatedAt)); } catch (e) {}
      }
    } catch (e) {}
    renderStorageMeter();
  }

  async function renderStorageMeter() {
    const settings = document.getElementById('settings');
    if (!settings) return;
    let box = document.getElementById('coffeeStorageMeterBox');
    if (!box) {
      box = document.createElement('article');
      box.id = 'coffeeStorageMeterBox';
      box.className = 'box';
      box.setAttribute('data-coffee-user-text', 'true');
      const anchor = document.getElementById('cloudSyncBox');
      if (anchor) anchor.after(box);
      else settings.append(box);
    }
    const stats = await getStorageStats();
    const warn = stats.pct !== null && stats.pct >= 75;
    box.innerHTML = `
      <h3 style="margin:0 0 6px;font-size:15px;">${L('本機儲存引擎（IndexedDB ＋ localStorage）', 'Local Storage Engine (IndexedDB + localStorage)')}</h3>
      <p class="hint" style="margin:0;font-size:13px;">
        ${L('目前資料大小：', 'Current data size: ')}<strong>${formatBytes(stats.lsBytes)}</strong>
        ${stats.idbSupported ? ' · ' + L('IndexedDB 鏡像備份已啟用（突破 5MB 上限）', 'IndexedDB mirror active (beyond 5MB limit)') : ''}
      </p>
      ${stats.usage !== null && stats.quota !== null ? `
        <p class="hint" style="margin:4px 0 0;font-size:12.5px;${warn ? 'color:var(--danger,#f87171);' : ''}">
          ${L(`瀏覽器配額：已使用 ${formatBytes(stats.usage)} / ${formatBytes(stats.quota)}（${stats.pct}%）`, `Browser quota: ${formatBytes(stats.usage)} / ${formatBytes(stats.quota)} (${stats.pct}%)`)}
          ${warn ? ' · ' + L('注意：空間偏高，建議匯出 JSON 備份', 'Warning: Running high, export a JSON backup') : ''}
        </p>` : ''}
    `;
  }

  wrapGlobalSave();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { wrapGlobalSave(); initMigrationAndHydration(); });
  } else {
    initMigrationAndHydration();
  }
  window.addEventListener('coffee-tab-change', e => {
    if (e && e.detail && e.detail.id === 'settings') renderStorageMeter();
  });

  let lastLang = document.documentElement.lang;
  new MutationObserver(() => {
    const cur = document.documentElement.lang;
    if (cur === lastLang) return;
    lastLang = cur;
    renderStorageMeter();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  window.CoffeeStorage = {
    openIDB,
    idbGet,
    idbPut,
    mirrorSnapshot,
    isIdbPrimary: () => idbPrimaryActive,
    getStorageStats,
    renderStorageMeter,
    formatBytes
  };
})();
