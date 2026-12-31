// coffee-cloud-sync.js
// 跨裝置雲端同步模組（一隅・咖啡角 v2）
// 特色：Local-First、首登防護性本機備份、內容雜湊 + updatedAt 衝突比對、軟刪除墓碑（不復活已刪資料）、大批量分批上傳

const FIREBASE_SDK_VER = '11.10.0';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {
  getAuth,
  signInWithPopup,
  signInWithRedirect,
  reauthenticateWithPopup,
  getRedirectResult,
  GoogleAuthProvider,
  signOut,
  deleteUser,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {
  getFirestore,
  doc,
  collection,
  query,
  where,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  writeBatch
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyCYZKHQrqLGExQGDUf8d3pknW46TeGNGOY",
  authDomain: "coffee-corner-96380.firebaseapp.com",
  projectId: "coffee-corner-96380",
  storageBucket: "coffee-corner-96380.firebasestorage.app",
  messagingSenderId: "135285994980",
  appId: "1:135285994980:web:a0026e7821dd71292b83f1",
  measurementId: "G-GV6G9BV1MD"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const dbStore = getFirestore(app);
const provider = new GoogleAuthProvider();

const STORAGE_KEY = 'yiyu-coffee-v2';
const SYNC_META_PREFIX = 'yiyu-coffee-sync-meta-v1:';
const CONFLICTS_KEY = 'yiyu-coffee-sync-conflicts-v1';
const LAST_UID_KEY = 'yiyu-coffee-sync-last-uid';
const PENDING_DELETE_UID_KEY = 'yiyu-coffee-pending-delete-uid';
const TOMBSTONE_TTL_MS = 90 * 24 * 60 * 60 * 1000;
const CONFLICT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const FULL_RECONCILE_INTERVAL_MS = 24 * 60 * 60 * 1000;
const MAX_BATCH_OPS = 350;

function isIosStandalonePWA() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone = window.navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  return isIos && isStandalone;
}

function loadConflicts() {
  try {
    const raw = localStorage.getItem(CONFLICTS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    const now = Date.now();
    return Array.isArray(arr) ? arr.filter(x => x && (now - Number(x.savedAt || 0)) <= CONFLICT_TTL_MS) : [];
  } catch (e) {
    return [];
  }
}

function recordConflictSnapshot(colName, id, overwrittenLocal, cloudWinner) {
  try {
    const list = loadConflicts();
    list.unshift({
      uid: `${colName}:${id}:${Date.now()}`,
      colName,
      id,
      savedAt: Date.now(),
      overwrittenLocal: JSON.parse(JSON.stringify(overwrittenLocal)),
      cloudWinner: JSON.parse(JSON.stringify(cloudWinner))
    });
    localStorage.setItem(CONFLICTS_KEY, JSON.stringify(list.slice(0, 50)));
  } catch (e) {}
}

function openConflictsDialog() {
  if (typeof document === 'undefined') return;
  let dlg = document.getElementById('coffeeSyncConflictsDialog');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'coffeeSyncConflictsDialog';
    dlg.className = 'workspace-dialog';
    dlg.setAttribute('data-coffee-user-text', 'true');
    dlg.style.maxWidth = '600px';
    dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
    document.body.append(dlg);
  }
  const list = loadConflicts();
  dlg.replaceChildren();
  const h = document.createElement('h3');
  h.textContent = L('同步衝突本機備份（保留 7 天）', 'Sync Conflict Backups (7-day retention)');
  const p = document.createElement('p');
  p.className = 'hint';
  p.textContent = L('當兩台裝置同時修改同一筆資料且雲端覆寫本機時，原本的本機版本會自動保存在這裡。', 'When two devices edited the same item and cloud won, your overwritten local copy is kept here for 7 days.');
  dlg.append(h, p);
  if (!list.length) {
    const empty = document.createElement('p');
    empty.className = 'hint';
    empty.textContent = L('目前沒有任何同步衝突紀錄。', 'No sync conflicts recorded.');
    dlg.append(empty);
  } else {
    list.forEach(item => {
      const box = document.createElement('article');
      box.className = 'box';
      const label = item.overwrittenLocal?.name || item.overwrittenLocal?.bean || item.overwrittenLocal?.shop || item.id;
      const tStr = new Date(item.savedAt).toLocaleString(isEn() ? 'en-US' : 'zh-TW');
      box.innerHTML = `<strong>${String(label).replace(/[<>&]/g, '')}</strong> <small>(${item.colName} · ${tStr})</small>`;
      const restoreBtn = document.createElement('button');
      restoreBtn.type = 'button';
      restoreBtn.textContent = L('還原此本機版本', 'Restore local copy');
      restoreBtn.onclick = () => {
        const local = getLocalDB();
        const arr = getCollectionArray(local, item.colName, true);
        const idx = arr.findIndex(x => getItemId(item.colName, x) === item.id);
        const copyItem = JSON.parse(JSON.stringify(item.overwrittenLocal));
        copyItem.updatedAt = Date.now();
        if (idx >= 0) arr[idx] = copyItem;
        else arr.unshift(copyItem);
        applyDbToMemoryAndUI(local, true);
        recordLocalSaveMutation();
        if (typeof msg === 'function') msg(L('已還原衝突備份並排入同步', 'Conflict copy restored and queued for sync'));
        dlg.close();
      };
      box.append(document.createElement('br'), restoreBtn);
      dlg.append(box);
    });
  }
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = L('關閉', 'Close');
  close.onclick = () => dlg.close();
  dlg.append(close);
  if (!dlg.open) dlg.showModal();
}

const isEn = () => document.documentElement.lang === 'en';
const L = (zh, en) => (isEn() ? en : zh);

let isApplyingCloudSync = false;
let isSyncInProgress = false;
let isDeletingAccount = false;
let activeSyncPromise = null;
let pendingSyncAfterFinish = false;
let syncTimer = null;
let inWindowSave = false;
let lastStateInfo = { state: 'idle', email: '', timeStr: '', detail: '' };

// -------------------------------------------------------------------------
// 1. 時間戳記、穩定序列化、內容雜湊與文件 ID 安全處理
// -------------------------------------------------------------------------
function toEpochMs(val) {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim()) {
    const parsed = Date.parse(val);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (val && typeof val.toMillis === 'function') {
    try { return val.toMillis(); } catch (e) { return 0; }
  }
  if (val && typeof val.seconds === 'number') {
    return val.seconds * 1000;
  }
  return 0;
}

const VOLATILE_KEYS = new Set([
  'updatedAt', 'deletedAt', '_syncHash', 'guideCursor', 'guideEvents', 'guideMode'
]);

function stableSerialize(val) {
  if (val === null || val === undefined) return 'null';
  if (typeof val !== 'object') return JSON.stringify(val);
  if (Array.isArray(val)) return '[' + val.map(stableSerialize).join(',') + ']';
  const keys = Object.keys(val).filter(k => !VOLATILE_KEYS.has(k)).sort();
  return '{' + keys.map(k => JSON.stringify(k) + ':' + stableSerialize(val[k])).join(',') + '}';
}

function hashItem(item) {
  const str = stableSerialize(item);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function getItemId(colName, item) {
  if (!item || typeof item !== 'object') return '';
  if (item.id && typeof item.id === 'string') return item.id;
  if (colName === 'beans') {
    const name = item.bean || item.name || '';
    if (!name) return '';
    return `${name}_${item.roastDate || ''}`;
  }
  return '';
}

function safeDocId(rawId) {
  const encoded = encodeURIComponent(String(rawId || ''))
    .replace(/\./g, '%2E');
  if (!encoded || encoded === '.' || encoded === '..') return 'item_' + hashItem({ rawId });
  if (encoded.startsWith('__') && encoded.endsWith('__')) return 'u_' + encoded;
  return encoded;
}

const RECIPE_CORE_STR_KEYS = [
  'name', 'method', 'dripper', 'shape', 'material', 'filter',
  'grinder', 'grind', 'waterSource', 'bean', 'roaster', 'origin',
  'process', 'roast', 'roastDate', 'openDate', 'notes'
];

function clampNum(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function normalizeRecipeForLocal(r) {
  if (!r || typeof r !== 'object') return r;
  r.id = typeof r.id === 'string' && r.id.trim() ? r.id.trim().slice(0, 159) : 'rec_' + hashItem(r);
  for (const k of RECIPE_CORE_STR_KEYS) {
    r[k] = String(r[k] ?? '').slice(0, 5000);
  }
  if (!r.name.trim()) r.name = '未命名配方';
  if (!r.method.trim()) r.method = '手沖';
  r.dose = clampNum(r.dose, 0.1, 200, 15);
  r.temp = clampNum(r.temp, 15, 100, 92);
  r.cold = clampNum(r.cold, 0, 3000, 0);
  r.ice = clampNum(r.ice, 0, 3000, 0);
  if (Array.isArray(r.steps)) {
    r.steps = r.steps.filter(s => s && typeof s === 'object').slice(0, 60).map(s => {
      const st = { ...s };
      st.type = String(st.type ?? '注水');
      st.note = String(st.note ?? '').slice(0, 1000);
      const secN = Number(st.sec);
      st.sec = Number.isFinite(secN) ? Math.max(0, Math.min(7200, Math.round(secN))) : 0;
      const waterN = Number(st.water);
      st.water = Number.isFinite(waterN) ? Math.max(0, Math.min(3000, waterN)) : 0;
      return st;
    });
  }
  return r;
}

function cleanItemForLocal(colName, docData) {
  if (!docData || typeof docData !== 'object') return null;
  const copy = JSON.parse(JSON.stringify(docData));
  delete copy.deletedAt;
  delete copy._syncHash;
  // 僅保留非數字 sync-stamp 的杯測 ISO updatedAt（或統一不汙染其他資料結構）
  if (colName !== 'cups' || typeof copy.updatedAt === 'number') {
    delete copy.updatedAt;
  }
  if (colName === 'recipes') {
    normalizeRecipeForLocal(copy);
  } else if (colName === 'cups') {
    copy.id = typeof copy.id === 'string' && copy.id.trim() ? copy.id.trim().slice(0, 159) : 'cup_' + hashItem(copy);
    if (typeof copy.date !== 'string' || !Number.isFinite(Date.parse(copy.date))) {
      copy.date = new Date().toISOString();
    }
    const secN = Number(copy.seconds);
    copy.seconds = Number.isFinite(secN) && secN >= 0 ? secN : 0;
    const brkN = Number(copy.breaks);
    copy.breaks = Number.isFinite(brkN) ? Math.min(1000, Math.max(0, Math.round(brkN))) : 0;
    for (const k of ['strength', 'taste', 'next']) {
      copy[k] = String(copy[k] ?? '').slice(0, 5000);
    }
    if (copy.rating === null || copy.rating === undefined || copy.rating === '') {
      copy.rating = null;
    } else {
      const rn = Number(copy.rating);
      copy.rating = Number.isFinite(rn) ? Math.min(5, Math.max(1, rn)) : null;
    }
    for (const k of ['acidity', 'sweetness', 'bitterness', 'body']) {
      if (copy[k] === null || copy[k] === undefined || copy[k] === '') {
        copy[k] = null;
      } else {
        const an = Number(copy[k]);
        copy[k] = Number.isFinite(an) ? Math.min(5, Math.max(1, Math.round(an))) : null;
      }
    }
    for (const k of ['yieldMass', 'tds']) {
      if (copy[k] === null || copy[k] === undefined || copy[k] === '') {
        copy[k] = null;
      } else {
        const mn = Number(copy[k]);
        copy[k] = Number.isFinite(mn) && mn >= 0 ? mn : null;
      }
    }
    copy.markers = Array.isArray(copy.markers)
      ? copy.markers.map(Number).filter(v => Number.isFinite(v) && v >= 0)
      : [];
    if (copy.recipe && typeof copy.recipe === 'object') {
      normalizeRecipeForLocal(copy.recipe);
    }
  } else if (colName === 'equipment') {
    const type = copy.type === 'grinder' ? 'grinder' : 'dripper';
    copy.type = type;
    copy.id = typeof copy.id === 'string' && copy.id.trim() ? copy.id.trim().slice(0, 159) : 'eq_' + hashItem(copy);
    copy.name = String(copy.name ?? '').trim().slice(0, 160);
    copy.brand = String(copy.brand ?? '').trim().slice(0, 160);
    copy.model = String(copy.model ?? '').trim().slice(0, 160);
    copy.shape = type === 'dripper' ? String(copy.shape ?? '其他／不適用').trim().slice(0, 160) || '其他／不適用' : '';
    copy.material = type === 'dripper' ? String(copy.material ?? '其他／未填').trim().slice(0, 160) || '其他／未填' : '';
    copy.unit = type === 'grinder' ? String(copy.unit ?? '').trim().slice(0, 160) : '';
    copy.active = typeof copy.active === 'boolean' ? copy.active : true;
    if (copy.review !== undefined && typeof copy.review !== 'boolean') delete copy.review;
    if (copy.primary !== undefined) {
      copy.primary = Boolean(copy.primary);
    }
    if (type === 'grinder' && copy.zeroOffset !== undefined && copy.zeroOffset !== null) {
      const zo = String(copy.zeroOffset).trim().slice(0, 160);
      if (zo) copy.zeroOffset = zo;
      else delete copy.zeroOffset;
    } else {
      delete copy.zeroOffset;
    }
  } else if (colName === 'beans') {
    copy.id = typeof copy.id === 'string' && copy.id.trim() ? copy.id.trim().slice(0, 159) : 'bean_' + hashItem(copy);
    copy.active = typeof copy.active === 'boolean' ? copy.active : true;
    for (const k of ['bean', 'roaster', 'origin', 'process', 'roast', 'roastDate', 'openDate']) {
      copy[k] = String(copy[k] ?? '').trim().slice(0, 5000);
    }
    if (copy.varietal !== undefined && copy.varietal !== null) {
      const v = String(copy.varietal).trim().slice(0, 120);
      if (v) copy.varietal = v; else delete copy.varietal;
    } else {
      delete copy.varietal;
    }
    if (copy.altitude !== undefined && copy.altitude !== null) {
      const a = String(copy.altitude).trim().slice(0, 80);
      if (a) copy.altitude = a; else delete copy.altitude;
    } else {
      delete copy.altitude;
    }
    if (copy.beanFlavor !== undefined && copy.beanFlavor !== null) {
      copy.beanFlavor = String(copy.beanFlavor).trim().slice(0, 3000);
    } else {
      delete copy.beanFlavor;
    }
    if (copy.rebuy === 'yes' || copy.rebuy === 'maybe' || copy.rebuy === 'no') {
      // valid enum value
    } else {
      delete copy.rebuy;
    }
    if (copy.reflectionNote !== undefined && copy.reflectionNote !== null) {
      const rn = String(copy.reflectionNote).trim().slice(0, 1000);
      if (rn) copy.reflectionNote = rn; else delete copy.reflectionNote;
    } else {
      delete copy.reflectionNote;
    }
  }
  return copy;
}

function prepareCloudPayload(colName, id, item, updatedAtMs, deletedAtMs = 0) {
  if (deletedAtMs > 0) {
    return {
      id,
      deletedAt: deletedAtMs,
      updatedAt: updatedAtMs || deletedAtMs
    };
  }
  const payload = JSON.parse(JSON.stringify(item));
  delete payload.deletedAt;
  delete payload._syncHash;
  if (!payload.id) payload.id = id;
  payload.updatedAt = updatedAtMs;
  return payload;
}

// -------------------------------------------------------------------------
// 2. 本機 DB 與 Sync Meta 讀寫
// -------------------------------------------------------------------------
function getActiveMetaUid() {
  return (auth.currentUser && auth.currentUser.uid) ||
    localStorage.getItem(LAST_UID_KEY) ||
    '_pending';
}

function loadSyncMeta(uid) {
  try {
    const raw = localStorage.getItem(SYNC_META_PREFIX + uid);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        lastSyncedAt: Number(parsed.lastSyncedAt) || 0,
        lastFullReconcileAt: Number(parsed.lastFullReconcileAt) || 0,
        items: parsed.items && typeof parsed.items === 'object' ? parsed.items : {},
        tombstones: parsed.tombstones && typeof parsed.tombstones === 'object' ? parsed.tombstones : {}
      };
    }
  } catch (e) {
    console.warn('[Sync] 讀取同步中繼資料失敗', e);
  }
  return { lastSyncedAt: 0, lastFullReconcileAt: 0, items: {}, tombstones: {} };
}

function saveSyncMeta(uid, meta) {
  try {
    localStorage.setItem(SYNC_META_PREFIX + uid, JSON.stringify(meta));
  } catch (e) {
    console.warn('[Sync] 寫入同步中繼資料失敗', e);
  }
}

function getLocalDB() {
  if (typeof window !== 'undefined' && window.CoffeeStorage && typeof window.CoffeeStorage.isIdbPrimary === 'function' && window.CoffeeStorage.isIdbPrimary() && typeof db !== 'undefined' && db) {
    try { return JSON.parse(JSON.stringify(db)); } catch (e) {}
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('yiyu-coffee-v1');
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn('[Sync] 讀取本機資料庫失敗', e);
  }
  return typeof db !== 'undefined' ? db : { version: 2, recipes: [], cups: [] };
}

function getCollectionArray(sourceDb, colName, ensureCreate = false) {
  if (!sourceDb || typeof sourceDb !== 'object') return [];
  if (colName === 'recipes') {
    if (!Array.isArray(sourceDb.recipes)) {
      if (!ensureCreate) return [];
      sourceDb.recipes = [];
    }
    return sourceDb.recipes;
  }
  if (colName === 'cups') {
    if (!Array.isArray(sourceDb.cups)) {
      if (!ensureCreate) return [];
      sourceDb.cups = [];
    }
    return sourceDb.cups;
  }
  if (colName === 'beans') {
    if (!sourceDb.beanCatalog || typeof sourceDb.beanCatalog !== 'object') {
      if (!ensureCreate) return [];
      sourceDb.beanCatalog = { version: 1, items: [] };
    }
    if (!Array.isArray(sourceDb.beanCatalog.items)) {
      if (!ensureCreate) return [];
      sourceDb.beanCatalog.items = [];
    }
    return sourceDb.beanCatalog.items;
  }
  if (colName === 'equipment') {
    if (!sourceDb.equipment || typeof sourceDb.equipment !== 'object') {
      if (!ensureCreate) return [];
      sourceDb.equipment = { version: 1, legacyImported: true, items: [] };
    }
    if (!Array.isArray(sourceDb.equipment.items)) {
      if (!ensureCreate) return [];
      sourceDb.equipment.items = [];
    }
    return sourceDb.equipment.items;
  }
  if (colName === 'cafeLogs') {
    if (Array.isArray(sourceDb.cafeLogs)) return sourceDb.cafeLogs;
    if (sourceDb.cafeLogs && Array.isArray(sourceDb.cafeLogs.items)) return sourceDb.cafeLogs.items;
    if (!ensureCreate) return [];
    sourceDb.cafeLogs = [];
    return sourceDb.cafeLogs;
  }
  return [];
}

// 偵測本機與已知基準之間的新增、修改與刪除，維護 tombstones
function reconcileLocalDiff(localDb, meta, now, markNewItemsAsNow = false) {
  const cols = ['recipes', 'cups', 'beans', 'equipment', 'cafeLogs'];
  const currentKeys = new Set();

  for (const col of cols) {
    const arr = getCollectionArray(localDb, col);
    for (const item of arr) {
      const id = getItemId(col, item);
      if (!id) continue;
      const mKey = `${col}:${id}`;
      currentKeys.add(mKey);
      const h = hashItem(item);
      const known = meta.items[mKey];
      const explicitTs = toEpochMs(item.updatedAt);

      if (!known) {
        const ts = (markNewItemsAsNow || meta.lastSyncedAt > 0)
          ? Math.max(explicitTs, now)
          : explicitTs;
        meta.items[mKey] = {
          hash: h,
          updatedAt: ts,
          locallyModified: Boolean(markNewItemsAsNow || meta.lastSyncedAt > 0)
        };
        // 若使用者以同 ID 重建曾經刪除的項目，清除舊墓碑
        if (meta.tombstones[mKey] && ts > meta.tombstones[mKey]) {
          delete meta.tombstones[mKey];
        }
      } else {
        if (known.hash !== h) {
          if (!known.prevHash && known.hash) known.prevHash = known.hash;
          known.hash = h;
          known.updatedAt = Math.max(Number(known.updatedAt) || 0, explicitTs, now);
          known.locallyModified = true;
          delete meta.tombstones[mKey];
        } else if (explicitTs > (Number(known.updatedAt) || 0)) {
          known.updatedAt = explicitTs;
        }
      }
    }
  }

  // 曾存在於 meta.items 但本機清單已移除者 -> 標記軟刪除墓碑
  for (const mKey of Object.keys(meta.items)) {
    if (!currentKeys.has(mKey)) {
      delete meta.items[mKey];
      meta.tombstones[mKey] = Math.max(Number(meta.tombstones[mKey]) || 0, now);
    }
  }

  // 清理過期墓碑
  for (const [mKey, delTs] of Object.entries(meta.tombstones)) {
    if (now - Number(delTs) > TOMBSTONE_TTL_MS) {
      delete meta.tombstones[mKey];
    }
  }
}

function applyDbToMemoryAndUI(updatedDb, writeToStorage = true) {
  let finalDb = updatedDb;
  if (typeof migrate === 'function') {
    try {
      finalDb = migrate(updatedDb);
    } catch (err) {
      console.error('[Sync] 合併結果未通過核心格式驗證，中止寫入以保護資料:', err);
      return false;
    }
  }

  isApplyingCloudSync = true;
  try {
    if (writeToStorage) {
      const json = JSON.stringify(finalDb);
      const ts = Date.now();
      let lsWrote = false;
      try {
        localStorage.setItem(STORAGE_KEY, json);
        lsWrote = true;
      } catch (e) {
        console.warn('[Sync] localStorage 寫入受限，改以 IndexedDB 鏡像儲存:', e);
      }
      if (typeof window !== 'undefined' && window.CoffeeStorage) {
        if (typeof window.CoffeeStorage.mirrorSnapshot === 'function') {
          window.CoffeeStorage.mirrorSnapshot(json, ts, !lsWrote).catch(() => {});
        } else if (typeof window.CoffeeStorage.idbPut === 'function') {
          window.CoffeeStorage.idbPut(STORAGE_KEY, json, ts).catch(() => {});
        }
      }
    }
    const isBrewActive = typeof run !== 'undefined' && !!run;
    if (typeof db !== 'undefined' && db && typeof db === 'object') {
      const prevEquipObj = db.equipment && typeof db.equipment === 'object' ? db.equipment : null;
      const prevBeanObj = db.beanCatalog && typeof db.beanCatalog === 'object' ? db.beanCatalog : null;
      const prevCafeObj = db.cafeLogs && typeof db.cafeLogs === 'object' ? db.cafeLogs : null;
      for (const k of Object.keys(db)) {
        if (!(k in finalDb)) delete db[k];
      }
      Object.assign(db, finalDb);
      // 保留 coffee-equipment.js 與 coffee-workspace.js 快取的物件參考，使其無需重整即可即時呈現雲端變更
      if (prevEquipObj && Array.isArray(prevEquipObj.items) && finalDb.equipment && Array.isArray(finalDb.equipment.items)) {
        prevEquipObj.version = finalDb.equipment.version ?? 1;
        prevEquipObj.legacyImported = finalDb.equipment.legacyImported ?? true;
        prevEquipObj.items.splice(0, prevEquipObj.items.length, ...finalDb.equipment.items);
        db.equipment = prevEquipObj;
      }
      if (prevBeanObj && Array.isArray(prevBeanObj.items) && finalDb.beanCatalog && Array.isArray(finalDb.beanCatalog.items)) {
        prevBeanObj.version = finalDb.beanCatalog.version ?? 1;
        prevBeanObj.items.splice(0, prevBeanObj.items.length, ...finalDb.beanCatalog.items);
        db.beanCatalog = prevBeanObj;
      }
      if (prevCafeObj && Array.isArray(prevCafeObj) && Array.isArray(finalDb.cafeLogs)) {
        prevCafeObj.splice(0, prevCafeObj.length, ...finalDb.cafeLogs);
        db.cafeLogs = prevCafeObj;
      }
      if (!isBrewActive && typeof selected !== 'undefined' && Array.isArray(db.recipes) && db.recipes.length > 0) {
        if (!db.recipes.some(r => r.id === selected)) {
          // eslint-disable-next-line no-global-assign
          selected = db.recipes[0].id;
        }
      }
    }
    if (!isBrewActive && typeof load === 'function') try { load(); } catch (e) {}
    if (typeof logs === 'function') try { logs(); } catch (e) {}
    if (typeof render === 'function') try { render(); } catch (e) {}
    if (typeof window !== 'undefined' && typeof window.CoffeeScheduleVisualSync === 'function') {
      try { window.CoffeeScheduleVisualSync(); } catch (e) {}
    }
  } finally {
    isApplyingCloudSync = false;
  }
  return true;
}

// -------------------------------------------------------------------------
// 3. UI 文案與語系連動
// -------------------------------------------------------------------------
function setTextIfChanged(el, text) {
  if (el && el.textContent !== text) el.textContent = text;
}

function setAttrIfChanged(el, attr, val) {
  if (el && el.getAttribute(attr) !== val) el.setAttribute(attr, val);
}

function renderSyncStatusUI() {
  const box = document.getElementById('cloudSyncBox');
  const statusEl = document.getElementById('syncStatusDesc');
  const btnLogin = document.getElementById('btnGoogleLogin');
  const btnLogout = document.getElementById('btnGoogleLogout');
  const btnSync = document.getElementById('btnManualSync');
  const currentLang = document.documentElement.lang || 'zh-Hant';

  if (box) {
    setAttrIfChanged(box, 'data-coffee-user-text', 'true');
    const titleEl = box.querySelector('h3');
    setTextIfChanged(titleEl, L('☁️ 跨裝置雲端同步（Google 帳號）', '☁️ Cross-Device Cloud Sync (Google)'));
    const noticeP = Array.from(box.querySelectorAll('p.hint')).find(p => p.id !== 'cloudSyncLegalLinks');
    if (noticeP && noticeP.getAttribute('data-sync-lang') !== currentLang) {
      noticeP.setAttribute('data-sync-lang', currentLang);
      noticeP.innerHTML = L(
        '※ 登入後將自動雙向同步您的配方、沖煮日記、豆庫與器材（支援時間戳衝突比對與同步刪除）；如需離線留存可隨時使用下方「JSON 備份」。',
        '※ Once signed in, recipes, brew journal, beans, and equipment sync automatically with conflict resolution. Use "JSON backup" below anytime for a manual copy.'
      );
    }
  }

  setTextIfChanged(btnLogin, L('使用 Google 登入同步', 'Sign in with Google'));
  setTextIfChanged(btnLogout, L('登出帳號', 'Sign out'));
  setTextIfChanged(btnSync, L('立即同步', 'Sync now'));
  const btnDeleteCloud = document.getElementById('btnDeleteCloudData');
  setTextIfChanged(btnDeleteCloud, L('刪除雲端帳號與資料', 'Delete cloud data & account'));
  const legalRow = document.getElementById('cloudSyncLegalLinks');
  if (legalRow && legalRow.getAttribute('data-sync-legal-lang') !== currentLang) {
    legalRow.setAttribute('data-sync-legal-lang', currentLang);
    legalRow.innerHTML = L(
      '隱私與條款：<a href="./privacy.html" target="_blank" rel="noopener noreferrer">隱私權政策</a> · <a href="./terms.html" target="_blank" rel="noopener noreferrer">使用條款</a>',
      'Legal: <a href="./privacy.html" target="_blank" rel="noopener noreferrer">Privacy Policy</a> · <a href="./terms.html" target="_blank" rel="noopener noreferrer">Terms of Use</a>'
    );
  }
  const btnConflicts = document.getElementById('btnSyncConflicts');
  if (btnConflicts) {
    const cCount = loadConflicts().length;
    setTextIfChanged(
      btnConflicts,
      cCount
        ? L(`衝突備份 (${cCount})`, `Conflict backups (${cCount})`)
        : L('檢視同步衝突備份', 'Sync conflict backups')
    );
  }

  if (!statusEl) return;
  setAttrIfChanged(statusEl, 'data-sync-state', lastStateInfo.state);

  let nextStatusText = '';
  switch (lastStateInfo.state) {
    case 'syncing':
      nextStatusText = L('🔄 正在同步雲端資料...', '🔄 Syncing with cloud...');
      break;
    case 'synced':
      nextStatusText = L(
        `✅ 已同步（帳號：${lastStateInfo.email}，上次：${lastStateInfo.timeStr}）`,
        `✅ Synced (${lastStateInfo.email}, last: ${lastStateInfo.timeStr})`
      );
      break;
    case 'offline':
      nextStatusText = L(
        '📡 目前離線。資料已安全儲存在本機，恢復連線後將自動同步。',
        '📡 Offline. Changes are safely saved locally and will sync once online.'
      );
      break;
    case 'error':
      nextStatusText = L(
        `⚠️ 同步未完成：${lastStateInfo.detail || '請檢查網路連線'}`,
        `⚠️ Sync incomplete: ${lastStateInfo.detail || 'Check your network connection'}`
      );
      break;
    case 'connected':
      nextStatusText = L(
        `☁️ 已連結：${lastStateInfo.email}，準備同步...`,
        `☁️ Connected: ${lastStateInfo.email}, preparing sync...`
      );
      break;
    default:
      nextStatusText = L(
        '未登入。資料僅保存在此裝置中。',
        'Not signed in. Data stays on this device only.'
      );
      break;
  }
  setTextIfChanged(statusEl, nextStatusText);
}

// -------------------------------------------------------------------------
// 4. 核心雙向同步（含時間戳比較、墓碑刪除與分批提交）
// -------------------------------------------------------------------------
async function commitOpsInChunks(ops) {
  for (let i = 0; i < ops.length; i += MAX_BATCH_OPS) {
    const slice = ops.slice(i, i + MAX_BATCH_OPS);
    const batch = writeBatch(dbStore);
    for (const op of slice) {
      batch.set(op.ref, op.data);
    }
    await batch.commit();
  }
}

async function syncWithCloud(user) {
  if (!user || isDeletingAccount) return;
  try {
    if (localStorage.getItem(PENDING_DELETE_UID_KEY) === user.uid) return;
  } catch (e) {}
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    lastStateInfo = { ...lastStateInfo, state: 'offline', email: user.email || '' };
    renderSyncStatusUI();
    return;
  }
  if (isSyncInProgress) {
    pendingSyncAfterFinish = true;
    return;
  }

  isSyncInProgress = true;
  pendingSyncAfterFinish = false;
  const btnSync = document.getElementById('btnManualSync');
  if (btnSync) btnSync.disabled = true;

  lastStateInfo = { ...lastStateInfo, state: 'syncing', email: user.email || '' };
  renderSyncStatusUI();

  let resolveSyncDone = null;
  activeSyncPromise = new Promise(r => { resolveSyncDone = r; });

  try {
    const userId = user.uid;
    localStorage.setItem(LAST_UID_KEY, userId);

    const now = Date.now();
    const local = getLocalDB();
    const meta = loadSyncMeta(userId);
    reconcileLocalDiff(local, meta, now, false);

    // 1. 平行讀取雲端各集合：支援增量查詢（where updatedAt > lastSyncedAt），每 24 小時自動全量核對一次
    const colNames = ['recipes', 'cups', 'beans', 'equipment', 'cafeLogs'];
    const cloudMaps = { recipes: new Map(), cups: new Map(), beans: new Map(), equipment: new Map(), cafeLogs: new Map() };
    const lastFullAt = Number(meta.lastFullReconcileAt) || 0;
    const lastSyncAt = Number(meta.lastSyncedAt) || 0;
    const useIncremental = lastSyncAt > 0 && lastFullAt > 0 && (now - lastFullAt) < FULL_RECONCILE_INTERVAL_MS;
    const sinceTs = Math.max(0, lastSyncAt - 5000);

    await Promise.all(colNames.map(async colName => {
      const colRef = collection(dbStore, 'users', userId, colName);
      const qRef = useIncremental ? query(colRef, where('updatedAt', '>', sinceTs)) : colRef;
      const snap = await getDocs(qRef);
      snap.forEach(d => {
        const data = d.data();
        const id = getItemId(colName, data) || d.id;
        if (!id) return;
        const prev = cloudMaps[colName].get(id);
        const curTs = Math.max(toEpochMs(data.updatedAt), toEpochMs(data.deletedAt));
        const prevTs = prev ? Math.max(toEpochMs(prev.data.updatedAt), toEpochMs(prev.data.deletedAt)) : -1;
        if (!prev || curTs >= prevTs) {
          cloudMaps[colName].set(id, { docId: d.id, data });
        }
      });
    }));

    // 2. 逐集合執行雙向衝突比對與墓碑合併
    const pendingOps = [];
    const mergedResult = {};
    let hasLocalChanges = false;
    const nextMetaItems = {};
    const nextTombstones = { ...meta.tombstones };

    for (const colName of colNames) {
      const localArr = getCollectionArray(local, colName);
      const localMap = new Map();
      for (const item of localArr) {
        const id = getItemId(colName, item);
        if (id) localMap.set(id, item);
      }

      const cloudMap = cloudMaps[colName];
      const allIds = new Set([...localMap.keys(), ...cloudMap.keys()]);
      for (const mKey of Object.keys(meta.tombstones)) {
        if (mKey.startsWith(colName + ':')) {
          allIds.add(mKey.slice(colName.length + 1));
        }
      }

      const mergedArr = [];

      for (const id of allIds) {
        const mKey = `${colName}:${id}`;
        const localItem = localMap.get(id);
        const known = meta.items[mKey];
        const localTs = localItem
          ? Math.max(known ? (Number(known.updatedAt) || 0) : 0, toEpochMs(localItem.updatedAt))
          : 0;
        const localTombTs = Number(meta.tombstones[mKey]) || 0;

        const cloudEntry = cloudMap.get(id);
        const cloudRaw = cloudEntry ? cloudEntry.data : null;
        const cloudUpdatedTs = cloudRaw ? toEpochMs(cloudRaw.updatedAt) : 0;
        const cloudDeletedTs = cloudRaw ? toEpochMs(cloudRaw.deletedAt) : 0;
        const cloudIsDeleted = Boolean(cloudRaw && cloudDeletedTs > 0 && cloudDeletedTs >= cloudUpdatedTs);
        const docIdToUse = cloudEntry ? cloudEntry.docId : safeDocId(id);

        if (localItem) {
          const localHash = hashItem(localItem);

          if (!cloudRaw) {
            if (useIncremental && known && !known.locallyModified && known.hash === localHash && localTs <= lastSyncAt) {
              // 增量模式下遠端未回傳且本機未變動：維持不動，省去重複上傳
              mergedArr.push(localItem);
              nextMetaItems[mKey] = { hash: known.hash, updatedAt: known.updatedAt };
              delete nextTombstones[mKey];
            } else {
              // 僅本機存在或本機有新修改：上傳雲端
              const stamp = localTs || now;
              mergedArr.push(localItem);
              nextMetaItems[mKey] = { hash: localHash, updatedAt: stamp };
              delete nextTombstones[mKey];
              pendingOps.push({
                ref: doc(dbStore, 'users', userId, colName, docIdToUse),
                data: prepareCloudPayload(colName, id, localItem, stamp)
              });
            }
          } else if (cloudIsDeleted) {
            if (localTs > cloudDeletedTs) {
              // 本機在遠端刪除之後又新建或編輯過 -> 本機勝出並覆寫雲端
              mergedArr.push(localItem);
              nextMetaItems[mKey] = { hash: localHash, updatedAt: localTs };
              delete nextTombstones[mKey];
              pendingOps.push({
                ref: doc(dbStore, 'users', userId, colName, docIdToUse),
                data: prepareCloudPayload(colName, id, localItem, localTs)
              });
            } else {
              // 遠端已刪除較新 -> 本機移除
              hasLocalChanges = true;
              nextTombstones[mKey] = cloudDeletedTs;
            }
          } else {
            // 雙方皆有效存在：比較內容雜湊與時間戳
            const cloudClean = cleanItemForLocal(colName, cloudRaw);
            const cloudHash = hashItem(cloudClean);

            if (localHash === cloudHash) {
              mergedArr.push(localItem);
              nextMetaItems[mKey] = {
                hash: localHash,
                updatedAt: Math.max(localTs, cloudUpdatedTs, now)
              };
              delete nextTombstones[mKey];
            } else if (localTs > cloudUpdatedTs) {
              // 本機較新 -> 保留本機並推上雲端
              mergedArr.push(localItem);
              nextMetaItems[mKey] = { hash: localHash, updatedAt: localTs };
              delete nextTombstones[mKey];
              pendingOps.push({
                ref: doc(dbStore, 'users', userId, colName, docIdToUse),
                data: prepareCloudPayload(colName, id, localItem, localTs)
              });
            } else if (cloudUpdatedTs > localTs) {
              // 雲端較新 -> 下拉更新本機；若本機亦曾異動，自動留存 7 天衝突備份供檢視還原
              if (known && (known.locallyModified || (known.prevHash && known.prevHash !== localHash) || (known.hash && known.hash !== localHash))) {
                recordConflictSnapshot(colName, id, localItem, cloudClean);
              }
              mergedArr.push(cloudClean);
              nextMetaItems[mKey] = { hash: cloudHash, updatedAt: cloudUpdatedTs };
              delete nextTombstones[mKey];
              hasLocalChanges = true;
            } else {
              // 時間戳相等但內容不同時保留本機（安全不覆寫）並推新時間戳
              const stamp = now;
              mergedArr.push(localItem);
              nextMetaItems[mKey] = { hash: localHash, updatedAt: stamp };
              pendingOps.push({
                ref: doc(dbStore, 'users', userId, colName, docIdToUse),
                data: prepareCloudPayload(colName, id, localItem, stamp)
              });
            }
          }
        } else {
          // 本機目前無此筆資料
          if (cloudRaw && !cloudIsDeleted) {
            if (localTombTs >= cloudUpdatedTs && localTombTs > 0) {
              // 本機在更晚時間點主動刪除此筆 -> 上傳軟刪除墓碑
              nextTombstones[mKey] = localTombTs;
              pendingOps.push({
                ref: doc(dbStore, 'users', userId, colName, docIdToUse),
                data: prepareCloudPayload(colName, id, null, localTombTs, localTombTs)
              });
            } else {
              // 雲端新資料（或他處於刪除後重新編輯） -> 拉回本機
              const cloudClean = cleanItemForLocal(colName, cloudRaw);
              const cloudHash = hashItem(cloudClean);
              mergedArr.push(cloudClean);
              nextMetaItems[mKey] = { hash: cloudHash, updatedAt: cloudUpdatedTs || now };
              delete nextTombstones[mKey];
              hasLocalChanges = true;
            }
          } else if (cloudIsDeleted && cloudDeletedTs > 0) {
            nextTombstones[mKey] = Math.max(localTombTs, cloudDeletedTs);
          }
        }
      }

      mergedResult[colName] = mergedArr;
    }

    // 核心驗證保護：vd(d) 要求 recipes 至少 1 筆
    if (mergedResult.recipes.length === 0 && local.recipes && local.recipes.length > 0) {
      const keep = local.recipes[0];
      mergedResult.recipes.push(keep);
      hasLocalChanges = true;
      if (keep.id) {
        nextMetaItems[`recipes:${keep.id}`] = { hash: hashItem(keep), updatedAt: now };
        delete nextTombstones[`recipes:${keep.id}`];
      }
    }

    // 3. 先提交雲端批次寫入，再寫回本機（避免網路失敗時基準不一致）
    if (pendingOps.length > 0) {
      await commitOpsInChunks(pendingOps);
      console.log(`[Sync] 已同步 ${pendingOps.length} 筆變更至雲端`);
    }

    if (hasLocalChanges) {
      const updatedDB = {
        ...local,
        version: 2,
        recipes: mergedResult.recipes,
        cups: mergedResult.cups,
        beanCatalog: { version: 1, items: mergedResult.beans },
        equipment: {
          version: 1,
          legacyImported: local.equipment?.legacyImported ?? true,
          items: mergedResult.equipment
        },
        cafeLogs: Array.isArray(mergedResult.cafeLogs) ? mergedResult.cafeLogs : []
      };
      const applied = applyDbToMemoryAndUI(updatedDB, true);
      if (!applied) {
        lastStateInfo = {
          state: 'error',
          email: user.email || '',
          timeStr: lastStateInfo.timeStr,
          detail: L(
            '雲端資料格式驗證未通過，已暫停更新同步狀態以保護資料',
            'Cloud data validation failed; sync metadata paused to protect data'
          )
        };
        renderSyncStatusUI();
        return;
      }
    }

    saveSyncMeta(userId, {
      lastSyncedAt: now,
      lastFullReconcileAt: useIncremental ? lastFullAt : now,
      items: nextMetaItems,
      tombstones: nextTombstones
    });

    const timeStr = new Date().toLocaleTimeString(isEn() ? 'en-US' : 'zh-TW', {
      hour: '2-digit',
      minute: '2-digit'
    });
    lastStateInfo = { state: 'synced', email: user.email || '', timeStr, detail: '' };
    renderSyncStatusUI();

    if (typeof msg === 'function' && (hasLocalChanges || pendingOps.length > 0)) {
      msg(L(`雲端同步完成（${timeStr}）`, `Cloud sync finished (${timeStr})`));
    }
  } catch (err) {
    console.error('[Sync] 同步過程發生錯誤:', err);
    const offlineErr = typeof navigator !== 'undefined' && navigator.onLine === false;
    lastStateInfo = {
      state: offlineErr ? 'offline' : 'error',
      email: user.email || '',
      timeStr: lastStateInfo.timeStr,
      detail: err && err.message ? err.message : ''
    };
    renderSyncStatusUI();
  } finally {
    isSyncInProgress = false;
    activeSyncPromise = null;
    if (resolveSyncDone) resolveSyncDone();
    if (btnSync) btnSync.disabled = false;
    if (pendingSyncAfterFinish && auth.currentUser && !isDeletingAccount) {
      pendingSyncAfterFinish = false;
      syncWithCloud(auth.currentUser);
    }
  }
}

// -------------------------------------------------------------------------
// 5. 事件綁定、自動追蹤與多頁籤同步
// -------------------------------------------------------------------------
function recordLocalSaveMutation() {
  if (isApplyingCloudSync) return;
  const uid = getActiveMetaUid();
  const meta = loadSyncMeta(uid);
  reconcileLocalDiff(getLocalDB(), meta, Date.now(), true);
  saveSyncMeta(uid, meta);
  triggerDebouncedSync();
}

function triggerDebouncedSync() {
  if (!auth.currentUser) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    if (auth.currentUser) syncWithCloud(auth.currentUser);
  }, 1500);
}

async function deleteRefsInChunks(refs) {
  for (let i = 0; i < refs.length; i += MAX_BATCH_OPS) {
    const slice = refs.slice(i, i + MAX_BATCH_OPS);
    const batch = writeBatch(dbStore);
    for (const ref of slice) {
      batch.delete(ref);
    }
    await batch.commit();
  }
}

async function deleteAccountAndCloudData() {
  const user = auth.currentUser;
  if (!user) {
    if (typeof msg === 'function') {
      msg(L('目前未登入 Google 帳號，無雲端資料可刪除', 'Not signed in; no cloud account or data to delete'));
    }
    return { ok: false, reason: 'not-signed-in' };
  }
  if (isDeletingAccount) return { ok: false, reason: 'in-progress' };
  if (isIosStandalonePWA()) {
    const warnMsg = L(
      'iOS 主畫面 App 受限於 Safari 跨網域政策，無法彈窗重新驗證帳號。為避免只清空雲端資料卻無法刪除帳號，請先改用 Safari 瀏覽器開啟本網站再執行刪除雲端帳號與資料。',
      'iOS Home Screen web apps cannot open the re-authentication popup needed to delete your account cleanly. To avoid wiping data without deleting the account, open Coffee Corner in Safari and delete from there.'
    );
    if (typeof msg === 'function') msg(warnMsg);
    return { ok: false, reason: 'ios-standalone-unsupported' };
  }
  const userId = user.uid;
  const colNames = ['recipes', 'cups', 'beans', 'equipment', 'cafeLogs'];
  clearTimeout(syncTimer);
  pendingSyncAfterFinish = false;
  isDeletingAccount = true;
  const btnDel = document.getElementById('btnDeleteCloudData');
  if (btnDel) btnDel.disabled = true;

  try {
    // Wait for any in-flight sync to settle so no concurrent batch writes race with deletion
    if (activeSyncPromise) {
      try { await activeSyncPromise; } catch (e) {}
    }
    isSyncInProgress = true;

    // Re-authenticate before deleting cloud docs when popup is supported to prevent requires-recent-login mid-flow
    if (!isIosStandalonePWA()) {
      try {
        await reauthenticateWithPopup(user, provider);
      } catch (reauthErr) {
        const code = reauthErr && reauthErr.code;
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          if (typeof msg === 'function') {
            msg(L('已取消重新驗證，雲端資料與帳號未變動', 'Re-authentication cancelled; cloud data and account were not changed'));
          }
          return { ok: false, reason: 'cancelled' };
        }
      }
    }

    try { localStorage.setItem(PENDING_DELETE_UID_KEY, userId); } catch (e) {}

    const allRefs = [];
    for (const colName of colNames) {
      const snap = await getDocs(collection(dbStore, 'users', userId, colName));
      snap.forEach(d => allRefs.push(d.ref));
    }
    if (allRefs.length > 0) {
      await deleteRefsInChunks(allRefs);
    }
    try {
      await deleteDoc(doc(dbStore, 'users', userId));
    } catch (e) {}

    try {
      localStorage.removeItem(SYNC_META_PREFIX + userId);
      localStorage.removeItem(LAST_UID_KEY);
      localStorage.removeItem(CONFLICTS_KEY);
    } catch (e) {}

    let accountDeleted = false;
    let requiresRecentLogin = false;
    try {
      await deleteUser(user);
      accountDeleted = true;
    } catch (authErr) {
      if (authErr && authErr.code === 'auth/requires-recent-login') {
        try {
          await reauthenticateWithPopup(user, provider);
          await deleteUser(user);
          accountDeleted = true;
        } catch (retryErr) {
          requiresRecentLogin = true;
          try { await signOut(auth); } catch (e2) {}
        }
      } else {
        try { await signOut(auth); } catch (e2) {}
      }
    }

    if (accountDeleted) {
      try { localStorage.removeItem(PENDING_DELETE_UID_KEY); } catch (e) {}
    }

    lastStateInfo = { state: 'idle', email: '', timeStr: '', detail: '' };
    renderSyncStatusUI();

    if (typeof msg === 'function') {
      if (accountDeleted) {
        msg(L('已永久刪除雲端同步資料與登入帳號（本機資料仍保留於此裝置）', 'Cloud sync data & account permanently deleted (local device data preserved)'));
      } else if (requiresRecentLogin) {
        msg(L('已清除全部雲端同步資料並登出（已鎖定自動回傳）；重新登入後可再次點擊刪除以移除帳號。', 'All cloud data was wiped and auto-upload paused. Sign in again and click delete once more to remove the auth account.'));
      } else {
        msg(L('已清除全部雲端同步資料並登出帳號（本機資料仍保留於此裝置）', 'All cloud sync data cleared and signed out (local device data preserved)'));
      }
    }
    return { ok: true, deletedDocs: allRefs.length, accountDeleted, requiresRecentLogin };
  } catch (err) {
    console.error('[Sync] 刪除雲端資料失敗:', err);
    if (typeof msg === 'function') {
      msg(L(`刪除雲端資料未完成：${err && err.message ? err.message : '請檢查網路連線'}`, `Cloud deletion incomplete: ${err && err.message ? err.message : 'Check your connection'}`));
    }
    return { ok: false, error: err };
  } finally {
    isSyncInProgress = false;
    isDeletingAccount = false;
    if (btnDel) btnDel.disabled = false;
  }
}

onAuthStateChanged(auth, user => {
  const btnLogin = document.getElementById('btnGoogleLogin');
  const btnLogout = document.getElementById('btnGoogleLogout');
  const btnSync = document.getElementById('btnManualSync');
  const btnDeleteCloud = document.getElementById('btnDeleteCloudData');

  if (user) {
    if (btnLogin) btnLogin.hidden = true;
    if (btnLogout) btnLogout.hidden = false;
    if (btnSync) btnSync.hidden = false;
    if (btnDeleteCloud) btnDeleteCloud.hidden = false;
    let isPendingDel = false;
    try { isPendingDel = localStorage.getItem(PENDING_DELETE_UID_KEY) === user.uid; } catch (e) {}
    if (!isDeletingAccount && !isPendingDel) {
      lastStateInfo = { ...lastStateInfo, state: 'connected', email: user.email || '' };
      renderSyncStatusUI();
      syncWithCloud(user);
    } else {
      lastStateInfo = { ...lastStateInfo, state: 'connected', email: user.email || '' };
      renderSyncStatusUI();
    }
  } else {
    if (btnLogin) btnLogin.hidden = false;
    if (btnLogout) btnLogout.hidden = true;
    if (btnSync) btnSync.hidden = true;
    if (btnDeleteCloud) btnDeleteCloud.hidden = true;
    lastStateInfo = { state: 'idle', email: '', timeStr: '', detail: '' };
    renderSyncStatusUI();
  }
});

async function signInWithGoogle() {
  if (auth.currentUser) return auth.currentUser;
  try {
    if (isIosStandalonePWA()) {
      await signInWithRedirect(auth, provider);
      return null;
    }
    const res = await signInWithPopup(auth, provider);
    return res ? res.user : auth.currentUser;
  } catch (err) {
    if (err && (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment')) {
      await signInWithRedirect(auth, provider);
      return null;
    }
    throw err;
  }
}

function bindUIControls() {
  const btnLogin = document.getElementById('btnGoogleLogin');
  const btnLogout = document.getElementById('btnGoogleLogout');
  const btnSync = document.getElementById('btnManualSync');

  if (btnLogin && !btnLogin._syncBound) {
    btnLogin._syncBound = true;
    btnLogin.onclick = async () => {
      try {
        await signInWithGoogle();
      } catch (err) {
        console.error('[Sync] 登入失敗:', err);
        alert(L(`登入未完成：${err.message || err.code}`, `Sign-in incomplete: ${err.message || err.code}`));
      }
    };
  }
  getRedirectResult(auth).catch((err) => {
    console.warn('[Sync] getRedirectResult error:', err);
    if (isIosStandalonePWA()) {
      const guidance = L(
        'iOS 主畫面 App 受限於 Safari 跨網域登入政策，建議改用 Safari 瀏覽器開啟登入一次或改用 JSON 備份',
        'iOS Home Screen web apps are limited by Safari cross-origin sign-in policy. Open once in Safari to sign in, or use JSON backup.'
      );
      lastStateInfo = { ...lastStateInfo, state: 'error', detail: guidance };
      renderSyncStatusUI();
      if (typeof msg === 'function') msg(guidance);
    } else if (err && err.code && err.code !== 'auth/no-current-user') {
      const detail = err.message || err.code;
      lastStateInfo = { ...lastStateInfo, state: 'error', detail };
      renderSyncStatusUI();
      if (typeof msg === 'function') {
        msg(L(`登入回傳失敗：${detail}`, `Sign-in redirect failed: ${detail}`));
      }
    }
  });

  const syncBox = document.getElementById('cloudSyncBox');
  if (syncBox && !document.getElementById('btnSyncConflicts')) {
    const conflicts = loadConflicts();
    const cfBtn = document.createElement('button');
    cfBtn.type = 'button';
    cfBtn.id = 'btnSyncConflicts';
    cfBtn.textContent = conflicts.length
      ? L(`衝突備份 (${conflicts.length})`, `Conflict backups (${conflicts.length})`)
      : L('檢視同步衝突備份', 'Sync conflict backups');
    cfBtn.onclick = openConflictsDialog;
    if (btnSync && btnSync.parentElement) btnSync.parentElement.append(cfBtn);
  }
  if (syncBox && !document.getElementById('btnDeleteCloudData')) {
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.id = 'btnDeleteCloudData';
    delBtn.className = 'cv-icon-danger';
    delBtn.hidden = !auth.currentUser;
    delBtn.textContent = L('刪除雲端帳號與資料', 'Delete cloud data & account');
    delBtn.onclick = () => {
      if (!auth.currentUser) return;
      const step1 = L(
        '確定要永久刪除雲端同步資料與帳號嗎？將清空您在雲端的所有配方、沖煮日記、豆庫、器材與外喝紀錄（本機資料不會被刪除）。',
        'Permanently delete your cloud data and account? All synced recipes, journal entries, beans, equipment, and café logs will be erased from the cloud (local device data stays intact).'
      );
      const step2 = L(
        '最後確認：此操作無法復原！按下確定後將立即永久清除所有雲端資料並刪除雲端帳號。',
        'Final confirmation: This cannot be undone! Click OK to permanently erase all cloud data and delete your account.'
      );
      if (typeof ask === 'function') {
        ask(step1, () => {
          setTimeout(() => ask(step2, () => { deleteAccountAndCloudData(); }), 60);
        });
      } else if (typeof confirm === 'function' && confirm(step1) && confirm(step2)) {
        deleteAccountAndCloudData();
      }
    };
    if (btnSync && btnSync.parentElement) btnSync.parentElement.append(delBtn);
  }
  if (syncBox && !document.getElementById('cloudSyncLegalLinks')) {
    if (!document.getElementById('coffeeCloudSyncStyle')) {
      const st = document.createElement('style');
      st.id = 'coffeeCloudSyncStyle';
      st.textContent = '#cloudSyncLegalLinks a,.cloud-sync-legal a{color:var(--accent,#c78b4b);text-decoration:underline;text-underline-offset:3px}#cloudSyncLegalLinks a:hover,.cloud-sync-legal a:hover{opacity:.85}';
      document.head.append(st);
    }
    const legalP = document.createElement('p');
    legalP.id = 'cloudSyncLegalLinks';
    legalP.className = 'hint cloud-sync-legal';
    legalP.style.marginTop = '8px';
    syncBox.append(legalP);
  }
  window.CoffeeCloudSync = {
    openConflictsDialog,
    loadConflicts,
    isIosStandalonePWA,
    deleteAccountAndCloudData
  };

  if (btnLogout && !btnLogout._syncBound) {
    btnLogout._syncBound = true;
    btnLogout.onclick = async () => {
      try {
        await signOut(auth);
        if (typeof msg === 'function') {
          msg(L('已登出雲端同步，本機資料已完整保留', 'Signed out of cloud sync; local data is preserved'));
        }
      } catch (err) {
        console.error('[Sync] 登出失敗:', err);
      }
    };
  }

  if (btnSync && !btnSync._syncBound) {
    btnSync._syncBound = true;
    btnSync.onclick = () => {
      if (auth.currentUser) syncWithCloud(auth.currentUser);
    };
  }

  renderSyncStatusUI();
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', bindUIControls);
} else {
  bindUIControls();
}

if (typeof window !== 'undefined') {
  // 多頁籤同步：他頁更新 localStorage 時同步刷新本頁記憶體與畫面
  window.addEventListener('storage', e => {
    if (e.key === STORAGE_KEY && e.newValue && !isApplyingCloudSync) {
      try {
        const parsed = JSON.parse(e.newValue);
        applyDbToMemoryAndUI(parsed, false);
        triggerDebouncedSync();
      } catch (err) {
        console.warn('[Sync] 跨頁籤解析失敗:', err);
      }
    }
  });

  // 網路恢復連線時自動補同步
  window.addEventListener('online', () => {
    if (auth.currentUser) syncWithCloud(auth.currentUser);
  });

  // 監聽語系切換（必須比對語系是否真的改變，否則會與 coffee-i18n.js 的 apply() 形成無限微任務迴圈）
  let lastSyncLang = document.documentElement.lang;
  new MutationObserver(() => {
    const nextLang = document.documentElement.lang;
    if (nextLang === lastSyncLang) return;
    lastSyncLang = nextLang;
    renderSyncStatusUI();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  // 雙重攔截：save() ＋ Storage.prototype.setItem
  if (typeof window.save === 'function' && !window.save._syncWrapped) {
    const origSave = window.save;
    const wrappedSave = function (...args) {
      inWindowSave = true;
      let res = false;
      try {
        res = origSave.apply(this, args);
      } finally {
        inWindowSave = false;
      }
      if (res) recordLocalSaveMutation();
      return res;
    };
    wrappedSave._syncWrapped = true;
    window.save = wrappedSave;
  }

  try {
    const origSetItem = Storage.prototype.setItem;
    if (!origSetItem._syncWrapped) {
      const patchedSetItem = function (k, v) {
        origSetItem.call(this, k, v);
        if (this === localStorage && k === STORAGE_KEY && !isApplyingCloudSync && !inWindowSave) {
          recordLocalSaveMutation();
        }
      };
      patchedSetItem._syncWrapped = true;
      Storage.prototype.setItem = patchedSetItem;
    }
  } catch (e) {
    console.warn('[Sync] setItem hook skipped', e);
  }
}

// =========================================================================
// 短網址配方快照服務（Firestore shared_recipes）
// =========================================================================
const SHORT_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';
function makeShortId(len = 8) {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < len; i++) out += SHORT_ALPHABET[bytes[i] % SHORT_ALPHABET.length];
  return out;
}

window.CoffeeShortShare = {
  canCreate() {
    return !!auth.currentUser;
  },
  async create(pack) {
    if (!auth.currentUser) {
      throw new Error('AUTH_REQUIRED');
    }
    if (!pack || pack.format !== 'coffee-corner.recipe' || pack.version !== 1 || !pack.recipe) {
      throw new Error('Invalid recipe package');
    }
    const serialized = JSON.stringify(pack);
    if (new TextEncoder().encode(serialized).length > 262144) {
      throw new Error('Recipe exceeds 256 KB');
    }
    const shortId = makeShortId(8);
    await setDoc(doc(dbStore, 'shared_recipes', shortId), {
      format: 'coffee-corner.recipe',
      version: 1,
      recipe: JSON.parse(JSON.stringify(pack.recipe)),
      createdAt: Date.now()
    });
    return shortId;
  },
  async resolve(shortId) {
    const id = String(shortId || '').trim();
    if (!/^[A-Za-z0-9_-]{4,32}$/.test(id)) {
      throw new Error('Invalid short link ID');
    }
    const snap = await getDoc(doc(dbStore, 'shared_recipes', id));
    if (!snap.exists()) {
      throw new Error('Shared recipe not found or expired');
    }
    const data = snap.data();
    return {
      format: data.format || 'coffee-corner.recipe',
      version: data.version || 1,
      recipe: data.recipe
    };
  }
};

// =========================================================================
// 拍咖啡豆袋 AI 辨識服務（Firebase AI Logic · Gemini Developer API 免費額度）
// =========================================================================
let aiModulePromise = null;
let aiInstance = null;
let appCheckInitPromise = null;
let lastScanAt = 0;
const APP_CHECK_SITE_KEY = '6Leo5icuAAAAAPrsS5v7vhfsPk9CnJ_keRrZY2A7';
const SCAN_COOLDOWN_MS = 4000;
const SCAN_MAX_FILE_BYTES = 20 * 1024 * 1024;
const SCAN_MAX_EDGE = 1024;
const SCAN_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash'];

async function ensureAppCheck() {
  if (!appCheckInitPromise) {
    appCheckInitPromise = import(`https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VER}/firebase-app-check.js`)
      .then((acMod) => {
        return acMod.initializeAppCheck(app, {
          provider: new acMod.ReCaptchaEnterpriseProvider(APP_CHECK_SITE_KEY),
          isTokenAutoRefreshEnabled: true
        });
      })
      .catch((err) => {
        appCheckInitPromise = null;
        throw err;
      });
  }
  return appCheckInitPromise;
}

async function loadFirebaseAI() {
  await ensureAppCheck();
  if (!aiModulePromise) {
    aiModulePromise = import(`https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VER}/firebase-ai.js`).catch((err) => {
      aiModulePromise = null;
      throw err;
    });
  }
  const mod = await aiModulePromise;
  if (!aiInstance) {
    aiInstance = mod.getAI(app, { backend: new mod.GoogleAIBackend() });
  }
  return { mod, ai: aiInstance };
}

function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const hasImageMime = file && typeof file.type === 'string' && file.type.startsWith('image/');
    const hasImageExt = file && (!file.type || file.type === 'application/octet-stream') &&
      typeof file.name === 'string' &&
      /\.(jpe?g|png|webp|gif|heic|heif|bmp|avif)$/i.test(file.name);
    if (!file || (!hasImageMime && !hasImageExt)) {
      const err = new Error('IMAGE_INVALID');
      err.code = 'IMAGE_INVALID';
      reject(err);
      return;
    }
    if (file.size > SCAN_MAX_FILE_BYTES) {
      const err = new Error('IMAGE_INVALID');
      err.code = 'IMAGE_INVALID';
      reject(err);
      return;
    }
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (!w || !h) throw new Error('IMAGE_INVALID');
        const scale = Math.min(1, SCAN_MAX_EDGE / Math.max(w, h));
        const tw = Math.max(1, Math.round(w * scale));
        const th = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement('canvas');
        canvas.width = tw;
        canvas.height = th;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, tw, th);
        ctx.drawImage(img, 0, 0, tw, th);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        const base64 = dataUrl.split(',')[1] || '';
        if (!base64) throw new Error('IMAGE_INVALID');
        resolve({ base64, mimeType: 'image/jpeg', previewDataUrl: dataUrl });
      } catch (e) {
        if (!e.code) e.code = 'IMAGE_INVALID';
        reject(e);
      } finally {
        URL.revokeObjectURL(objUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      const err = new Error('IMAGE_INVALID');
      err.code = 'IMAGE_INVALID';
      reject(err);
    };
    img.src = objUrl;
  });
}

window.CoffeeBeanScanner = {
  isSignedIn() {
    return !!auth.currentUser;
  },
  getDailyQuota() {
    const utils = window.CoffeeBeanScannerUtils;
    return utils && typeof utils.getDailyQuota === 'function'
      ? utils.getDailyQuota()
      : { date: '', used: 0, limit: 20, remaining: 20, exceeded: false };
  },
  async signIn() {
    return signInWithGoogle();
  },
  async scanFile(fileOrFiles, opts = {}) {
    if (!auth.currentUser) {
      const err = new Error('NOT_SIGNED_IN');
      err.code = 'NOT_SIGNED_IN';
      throw err;
    }
    const now = Date.now();
    if (now - lastScanAt < SCAN_COOLDOWN_MS) {
      const err = new Error('COOLDOWN');
      err.code = 'COOLDOWN';
      throw err;
    }
    const utils = window.CoffeeBeanScannerUtils;
    if (!utils) throw new Error('Scanner utils not loaded');
    if (typeof utils.checkDailyQuota === 'function') utils.checkDailyQuota();

    const fileList = (Array.isArray(fileOrFiles) ? fileOrFiles : [fileOrFiles]).filter(Boolean).slice(0, 2);
    if (!fileList.length) {
      const err = new Error('IMAGE_INVALID');
      err.code = 'IMAGE_INVALID';
      throw err;
    }
    const compressed = await Promise.all(fileList.map(f => compressImageFile(f)));
    const previewDataUrl = compressed[0].previewDataUrl;

    const { mod, ai } = await loadFirebaseAI();
    const { getGenerativeModel, Schema } = mod;

    const responseSchema = Schema.object({
      properties: {
        bean: Schema.string({ description: 'Coffee name' }),
        roaster: Schema.string({ description: 'Roaster or brand name' }),
        origin: Schema.string({ description: 'Country, region, or farm' }),
        process: Schema.string({ description: 'Processing method' }),
        roast: Schema.enumString({
          enum: utils.ROAST_LEVELS,
          description: 'Roast level'
        }),
        roastDate: Schema.string({ description: 'Roast date YYYY-MM-DD or empty string' }),
        beanFlavor: Schema.string({ description: 'Tasting notes / flavor descriptors' }),
        bagWeight: Schema.string({ description: 'Net weight in grams as number string or empty' }),
        bagPrice: Schema.string({ description: 'Price as number string or empty' }),
        varietal: Schema.string({ description: 'Coffee varietal if visible or empty' }),
        altitude: Schema.string({ description: 'Altitude if visible or empty' })
      }
    });

    const prompt = utils.buildScanPrompt(opts.lang || document.documentElement.lang);
    const parts = [
      prompt,
      ...compressed.map(c => ({ inlineData: { mimeType: c.mimeType, data: c.base64 } }))
    ];

    let lastErr = null;
    for (const modelName of SCAN_MODELS) {
      try {
        const model = getGenerativeModel(ai, {
          model: modelName,
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema,
            temperature: 0.1
          }
        });
        const result = await model.generateContent(parts);
        const text = result && result.response && typeof result.response.text === 'function'
          ? result.response.text()
          : '';
        const beanData = utils.parseScannerJson(text);
        lastScanAt = Date.now();
        if (typeof utils.consumeDailyQuota === 'function') utils.consumeDailyQuota();
        return { beanData, modelUsed: modelName, previewDataUrl };
      } catch (err) {
        lastErr = err;
        const msgStr = String(err && (err.message || err.code) || '').toLowerCase();
        if (msgStr.includes('429') || msgStr.includes('resource_exhausted') || msgStr.includes('quota')) {
          lastScanAt = Date.now();
        }
        if (
          msgStr.includes('not enabled') ||
          msgStr.includes('permission_denied') ||
          msgStr.includes('app-check') ||
          msgStr.includes('recaptcha') ||
          msgStr.includes('403')
        ) {
          console.error('[BeanScanner]', err);
          throw err;
        }
      }
    }
    if (lastErr) console.error('[BeanScanner]', lastErr);
    throw lastErr || new Error('SCAN_FAILED');
  },
  async scanCafeCard(file, opts = {}) {
    if (!auth.currentUser) {
      const err = new Error('NOT_SIGNED_IN');
      err.code = 'NOT_SIGNED_IN';
      throw err;
    }
    const now = Date.now();
    if (now - lastScanAt < SCAN_COOLDOWN_MS) {
      const err = new Error('COOLDOWN');
      err.code = 'COOLDOWN';
      throw err;
    }
    const utils = window.CoffeeBeanScannerUtils;
    if (!utils || typeof utils.parseCafeCardJson !== 'function') throw new Error('Scanner utils not loaded');
    if (typeof utils.checkDailyQuota === 'function') utils.checkDailyQuota();
    const { base64, mimeType, previewDataUrl } = await compressImageFile(file);
    const { mod, ai } = await loadFirebaseAI();
    const { getGenerativeModel, Schema } = mod;
    const responseSchema = Schema.object({
      properties: {
        shop: Schema.string({ description: 'Cafe name' }),
        drink: Schema.string({ description: 'Coffee or drink name' }),
        roaster: Schema.string({ description: 'Origin or roaster' }),
        price: Schema.string({ description: 'Price number or empty' }),
        notes: Schema.string({ description: 'Tasting notes' })
      }
    });
    const parts = [
      utils.buildCafeScanPrompt(opts.lang || document.documentElement.lang),
      { inlineData: { mimeType, data: base64 } }
    ];
    let lastErr = null;
    for (const modelName of SCAN_MODELS) {
      try {
        const model = getGenerativeModel(ai, {
          model: modelName,
          generationConfig: { responseMimeType: 'application/json', responseSchema, temperature: 0.1 }
        });
        const result = await model.generateContent(parts);
        const text = result && result.response && typeof result.response.text === 'function' ? result.response.text() : '';
        const cafeData = utils.parseCafeCardJson(text);
        lastScanAt = Date.now();
        if (typeof utils.consumeDailyQuota === 'function') utils.consumeDailyQuota();
        return { cafeData, modelUsed: modelName, previewDataUrl };
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error('SCAN_FAILED');
  }
};
