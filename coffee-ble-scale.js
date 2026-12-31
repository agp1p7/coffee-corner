// coffee-ble-scale.js
// Optional Web Bluetooth Smart Scale Bridge for 一隅・咖啡角 (Coffee Corner)
// Supports Acaia (Pearl/Lunar/Pyxis), Timemore Black Mirror, Bookoo Themis,
// Felicita Arc, Decent Scale, and generic ASCII/signed-int16 BLE scales.
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined') {
    window.CoffeeBleScale = api;
  } else if (root && typeof root === 'object') {
    root.CoffeeBleScale = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // ---- BLE Service & Characteristic UUIDs ----
  const PROTOCOLS = Object.freeze({
    ACAIA_OLD: Object.freeze({
      id: 'acaia',
      label: 'Acaia (Pearl / Lunar)',
      service: '00001820-0000-1000-8000-00805f9b34fb',
      notifyChar: '00002a80-0000-1000-8000-00805f9b34fb',
      writeChar: '00002a80-0000-1000-8000-00805f9b34fb'
    }),
    ACAIA_PYXIS: Object.freeze({
      id: 'acaia',
      label: 'Acaia (Pyxis / Lunar 2021 / Pearl S)',
      service: '49535343-fe7d-4ae5-8fa9-9fafd205e455',
      notifyChar: '49535343-1e4d-4bd9-ba61-23c647249616',
      writeChar: '49535343-8841-43f4-a8d4-ecbe34729bb3'
    }),
    TIMEMORE: Object.freeze({
      id: 'timemore',
      label: 'Timemore Black Mirror',
      service: '0000181d-0000-1000-8000-00805f9b34fb',
      notifyChar: '00002a9d-0000-1000-8000-00805f9b34fb',
      writeChar: '0000553f-0000-1000-8000-00805f9b34fb'
    }),
    DECENT: Object.freeze({
      id: 'decent',
      label: 'Decent Scale / Generic FFF0',
      service: '0000fff0-0000-1000-8000-00805f9b34fb',
      notifyChar: '0000fff4-0000-1000-8000-00805f9b34fb',
      writeChar: '000036f5-0000-1000-8000-00805f9b34fb',
      altNotifyChar: '0000fff1-0000-1000-8000-00805f9b34fb',
      altWriteChar: '0000fff2-0000-1000-8000-00805f9b34fb'
    }),
    BOOKOO: Object.freeze({
      id: 'bookoo',
      label: 'Bookoo Themis',
      service: '00000ffe-0000-1000-8000-00805f9b34fb',
      notifyChar: '0000ff11-0000-1000-8000-00805f9b34fb',
      writeChar: '0000ff12-0000-1000-8000-00805f9b34fb'
    }),
    FELICITA: Object.freeze({
      id: 'felicita',
      label: 'Felicita Arc',
      service: '0000ffe0-0000-1000-8000-00805f9b34fb',
      notifyChar: '0000ffe1-0000-1000-8000-00805f9b34fb',
      writeChar: '0000ffe1-0000-1000-8000-00805f9b34fb'
    })
  });

  const SUPPORTED_SCALES = Object.freeze([
    { id: 'acaia', name: 'Acaia Pearl / Lunar / Pyxis' },
    { id: 'timemore', name: 'Timemore Black Mirror' },
    { id: 'bookoo', name: 'Bookoo Themis' },
    { id: 'felicita', name: 'Felicita Arc' },
    { id: 'decent', name: 'Decent Scale' },
    { id: 'generic', name: 'Generic BLE Scale' }
  ]);

  // ---- Pure Byte Conversion & Checksum Helpers ----

  function toBytes(input) {
    if (!input) return new Uint8Array(0);
    if (input instanceof Uint8Array) return input;
    if (typeof ArrayBuffer !== 'undefined') {
      if (input instanceof ArrayBuffer) return new Uint8Array(input);
      if (ArrayBuffer.isView(input)) {
        return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
      }
    }
    if (Array.isArray(input)) {
      return Uint8Array.from(input.map(n => Number(n) & 0xff));
    }
    if (typeof input === 'string') {
      const out = new Uint8Array(input.length);
      for (let i = 0; i < input.length; i++) out[i] = input.charCodeAt(i) & 0xff;
      return out;
    }
    return new Uint8Array(0);
  }

  function round1(n) {
    return Math.round((Number(n) || 0) * 10) / 10;
  }

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function xorChecksum(bytes, start, end) {
    let x = 0;
    for (let i = start; i < end; i++) x ^= bytes[i];
    return x & 0xff;
  }

  // ---- Acaia Packet Builders & Parser ----

  function buildAcaiaPacket(msgType, payload) {
    const body = Array.isArray(payload) || payload instanceof Uint8Array ? Array.from(payload) : [];
    let cksum1 = 0;
    let cksum2 = 0;
    for (let i = 0; i < body.length; i++) {
      if (i % 2 === 0) cksum1 = (cksum1 + (body[i] & 0xff)) & 0xff;
      else cksum2 = (cksum2 + (body[i] & 0xff)) & 0xff;
    }
    return Uint8Array.from([0xef, 0xdd, msgType & 0xff, ...body.map(v => v & 0xff), cksum1, cksum2]);
  }

  function buildAcaiaIdentPacket() {
    return buildAcaiaPacket(0x0b, [
      0x30, 0x31, 0x32, 0x33, 0x34, 0x35, 0x36, 0x37,
      0x38, 0x39, 0x30, 0x31, 0x32, 0x33, 0x34
    ]);
  }

  function buildAcaiaNotificationPacket() {
    return buildAcaiaPacket(0x0c, [9, 0, 1, 1, 2, 2, 5, 3, 4]);
  }

  function buildAcaiaTarePacket() {
    return buildAcaiaPacket(0x04, [0x00]);
  }

  function buildAcaiaHeartbeatPacket() {
    return buildAcaiaPacket(0x00, [0x02, 0x00]);
  }

  function decodeAcaiaWeightBlock(bytes, offset) {
    if (offset + 6 > bytes.length) return null;
    const raw = (bytes[offset] & 0xff) |
      ((bytes[offset + 1] & 0xff) << 8) |
      ((bytes[offset + 2] & 0xff) << 16);
    const unitByte = bytes[offset + 4] & 0xff;
    const flags = bytes[offset + 5] & 0xff;
    let divisor = 10;
    if (unitByte === 0) divisor = 1;
    else if (unitByte === 1) divisor = 10;
    else if (unitByte === 2) divisor = 100;
    else if (unitByte === 3) divisor = 1000;
    else if (unitByte === 4) divisor = 10000;
    else return null;

    let weight = raw / divisor;
    if ((flags & 0x02) !== 0) weight = -weight;
    const stable = (flags & 0x01) === 0;
    return {
      weight: round2(weight),
      stable,
      unit: 'g',
      protocol: 'acaia'
    };
  }

  function parseAcaiaPacket(input) {
    const bytes = toBytes(input);
    if (bytes.length < 9) return null;
    // Locate 0xEF 0xDD header
    let idx = -1;
    for (let i = 0; i <= bytes.length - 4; i++) {
      if (bytes[i] === 0xef && bytes[i + 1] === 0xdd) {
        idx = i;
        break;
      }
    }
    if (idx < 0) return null;
    const msgType = bytes[idx + 2];

    // Direct weight frame (msgType 0x05): [EF, DD, 05, b0, b1, b2, b3, unit, flags, ...]
    if (msgType === 0x05) {
      return decodeAcaiaWeightBlock(bytes, idx + 3);
    }

    // Event frame (msgType 0x0C): [EF, DD, 0C, len, eventType, ...eventPayload, c1, c2]
    if (msgType === 0x0c) {
      if (idx + 5 >= bytes.length) return null;
      const eventType = bytes[idx + 4];
      if (eventType === 0x05) {
        return decodeAcaiaWeightBlock(bytes, idx + 5);
      }
      // Combined heartbeat/timer+weight event (eventType 0x0B): scan inner eventType 0x05
      if (eventType === 0x0b) {
        for (let pos = idx + 5; pos <= bytes.length - 7; pos++) {
          if (bytes[pos] === 0x05) {
            const decoded = decodeAcaiaWeightBlock(bytes, pos + 1);
            if (decoded) return decoded;
          }
        }
      }
    }
    return null;
  }

  // ---- Decent Scale Parser & Tare Packet ----

  function buildDecentTarePacket() {
    const cmd = [0x03, 0x0f, 0x00, 0x00, 0x00, 0x00];
    cmd.push(xorChecksum(cmd, 0, 6));
    return Uint8Array.from(cmd);
  }

  function parseDecentPacket(input) {
    const bytes = toBytes(input);
    if (bytes.length < 7) return null;
    if (bytes[0] !== 0x03) return null;
    const msgType = bytes[1];
    if (msgType !== 0xce && msgType !== 0xca) return null;
    const expectedXor = xorChecksum(bytes, 0, 6);
    if (bytes[6] !== expectedXor) return null;
    let raw = ((bytes[2] & 0xff) << 8) | (bytes[3] & 0xff);
    if (raw & 0x8000) raw -= 0x10000;
    return {
      weight: round1(raw / 10),
      stable: msgType === 0xca,
      unit: 'g',
      protocol: 'decent'
    };
  }

  // ---- Bookoo Themis Parser & Tare Packet ----

  function buildBookooTarePacket() {
    return Uint8Array.from([0x03, 0x0a, 0x01, 0x00, 0x00, 0x08]);
  }

  function parseBookooPacket(input) {
    const bytes = toBytes(input);
    if (bytes.length < 13) return null;
    if (bytes[0] !== 0x03 || bytes[1] !== 0x0b) return null;
    if (bytes.length >= 20) {
      const expectedXor = xorChecksum(bytes, 0, 19);
      if (bytes[19] !== expectedXor) return null;
    }
    const signByte = bytes[6];
    const neg = signByte === 0x2d; // '-'
    const rawWeight = ((bytes[7] & 0xff) << 16) | ((bytes[8] & 0xff) << 8) | (bytes[9] & 0xff);
    const weight = round2((neg ? -rawWeight : rawWeight) / 100);

    const flowNeg = bytes[10] === 0x2d;
    const rawFlow = ((bytes[11] & 0xff) << 8) | (bytes[12] & 0xff);
    const flowRate = round2((flowNeg ? -rawFlow : rawFlow) / 100);

    return {
      weight,
      flowRate,
      stable: Math.abs(flowRate) < 0.05,
      unit: 'g',
      protocol: 'bookoo'
    };
  }

  // ---- Timemore Black Mirror / Felicita Arc / Generic Fallback Parser ----

  function parseTimemorePacket(input) {
    const bytes = toBytes(input);
    if (bytes.length < 4) return null;
    // Timemore Black Mirror weight notification: byte 0 status/flag (0x00..0x03), bytes 1..3 signed 24-bit LE in 0.1g
    if (bytes[0] > 0x03) return null;
    let raw = (bytes[1] & 0xff) | ((bytes[2] & 0xff) << 8) | ((bytes[3] & 0xff) << 16);
    if (raw & 0x800000) raw -= 0x1000000;
    const weight = round1(raw / 10);
    if (Math.abs(weight) > 5000) return null;
    return {
      weight,
      stable: (bytes[0] & 0x01) === 0,
      unit: 'g',
      protocol: 'timemore'
    };
  }

  function parseGenericWeight(input, hint) {
    const bytes = toBytes(input);
    if (!bytes.length) return null;

    // 1. Felicita Arc ASCII frame: [0x01, 0x02, '+'|'-', d0..d5, ...] (weight in 0.01g)
    if (bytes.length >= 9 && bytes[0] === 0x01 && bytes[1] === 0x02 && (bytes[2] === 0x2b || bytes[2] === 0x2d)) {
      let digits = '';
      let validDigits = true;
      for (let i = 3; i < 9; i++) {
        const ch = bytes[i];
        if (ch >= 0x30 && ch <= 0x39) digits += String.fromCharCode(ch);
        else if (ch === 0x20) digits += '0';
        else { validDigits = false; break; }
      }
      if (validDigits && digits.length === 6) {
        const val = parseInt(digits, 10) / 100;
        const weight = round2(bytes[2] === 0x2d ? -val : val);
        return { weight, stable: true, unit: 'g', protocol: 'felicita' };
      }
    }

    // 2. Explicit Timemore hint or 11-12 byte Timemore Black Mirror notification
    if (hint === 'timemore') {
      const tm = parseTimemorePacket(bytes);
      if (tm) return tm;
    }

    // 3. Printable ASCII string fallback (e.g. "+125.4g", " 42.5 g\r\n", "ST,GS,+ 120.5g")
    let printableCount = 0;
    let text = '';
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i];
      if ((b >= 0x20 && b <= 0x7e) || b === 0x0d || b === 0x0a || b === 0x09) {
        printableCount++;
        text += String.fromCharCode(b);
      }
    }
    if (bytes.length >= 2 && printableCount === bytes.length) {
      const match = text.match(/([+-]?\s*\d+(?:\.\d+)?)\s*(g|gr|oz)?/i);
      if (match) {
        const num = Number(match[1].replace(/\s+/g, ''));
        if (Number.isFinite(num)) {
          const unit = (match[2] || 'g').toLowerCase();
          const grams = unit === 'oz' ? num * 28.3495 : num;
          return {
            weight: round2(grams),
            stable: !/^US/i.test(text.trim()),
            unit: 'g',
            protocol: 'ascii'
          };
        }
      }
    }

    // 4. Timemore Black Mirror heuristic (11-12 bytes starting with 0x00..0x03)
    if (bytes.length >= 11 && bytes.length <= 14 && bytes[0] <= 0x03) {
      const tm = parseTimemorePacket(bytes);
      if (tm) return tm;
    }

    // 5. Generic signed int16 little-endian fallback (0.1g resolution)
    if (bytes.length >= 2 && bytes.length <= 8) {
      let raw = (bytes[0] & 0xff) | ((bytes[1] & 0xff) << 8);
      if (raw & 0x8000) raw -= 0x10000;
      return {
        weight: round1(raw / 10),
        stable: true,
        unit: 'g',
        protocol: 'int16'
      };
    }

    return null;
  }

  function parseWeightPacket(input, protocolHint) {
    const bytes = toBytes(input);
    if (!bytes.length) return null;
    if (protocolHint === 'acaia') return parseAcaiaPacket(bytes) || parseGenericWeight(bytes);
    if (protocolHint === 'decent') return parseDecentPacket(bytes) || parseGenericWeight(bytes);
    if (protocolHint === 'bookoo') return parseBookooPacket(bytes) || parseGenericWeight(bytes);
    if (protocolHint === 'timemore') return parseTimemorePacket(bytes) || parseGenericWeight(bytes, 'timemore');
    if (protocolHint === 'felicita') return parseGenericWeight(bytes, 'felicita');

    return (
      parseAcaiaPacket(bytes) ||
      parseBookooPacket(bytes) ||
      parseDecentPacket(bytes) ||
      parseGenericWeight(bytes)
    );
  }

  // ---- Flow Rate & 1 Hz Trace Downsampling ----

  function computeFlowRate(samples, windowMs) {
    const win = Number.isFinite(Number(windowMs)) && Number(windowMs) > 0 ? Number(windowMs) : 1000;
    if (!Array.isArray(samples) || samples.length < 2) return 0;

    const valid = samples
      .filter(s => s && Number.isFinite(Number(s.t)) && Number.isFinite(Number(s.w)))
      .map(s => ({ t: Number(s.t), w: Number(s.w) }))
      .sort((a, b) => a.t - b.t);
    if (valid.length < 2) return 0;

    const latestT = valid[valid.length - 1].t;
    let slice = valid.filter(s => latestT - s.t <= win);
    if (slice.length < 2) {
      slice = valid.slice(-2);
    }
    const dt = slice[slice.length - 1].t - slice[0].t;
    if (dt < 50) return 0;

    // Ordinary least squares slope in grams per second
    const t0 = slice[0].t;
    const n = slice.length;
    let sumX = 0;
    let sumY = 0;
    let sumXX = 0;
    let sumXY = 0;
    for (let i = 0; i < n; i++) {
      const x = (slice[i].t - t0) / 1000;
      const y = slice[i].w;
      sumX += x;
      sumY += y;
      sumXX += x * x;
      sumXY += x * y;
    }
    const denom = n * sumXX - sumX * sumX;
    if (Math.abs(denom) < 1e-9) return 0;
    const slope = (n * sumXY - sumX * sumY) / denom;
    if (!Number.isFinite(slope)) return 0;
    return round2(slope);
  }

  function downsampleTrace(samples, maxPoints) {
    const limit = Number.isFinite(Number(maxPoints)) && Number(maxPoints) >= 2 ? Math.floor(Number(maxPoints)) : 600;
    if (!Array.isArray(samples) || !samples.length) return [];

    // Support both [{ t, w }, ...] (ms) and [[sec, grams], ...]
    const normalized = [];
    for (let i = 0; i < samples.length; i++) {
      const item = samples[i];
      if (Array.isArray(item) && item.length >= 2 && Number.isFinite(Number(item[0])) && Number.isFinite(Number(item[1]))) {
        normalized.push({ sec: Number(item[0]), w: Number(item[1]), isSec: true });
      } else if (item && Number.isFinite(Number(item.t)) && Number.isFinite(Number(item.w))) {
        normalized.push({ t: Number(item.t), w: Number(item.w), isSec: false });
      }
    }
    if (!normalized.length) return [];

    let pts;
    if (normalized[0].isSec) {
      normalized.sort((a, b) => a.sec - b.sec);
      pts = normalized.map(p => ({ sec: Math.max(0, Math.floor(p.sec)), w: p.w }));
    } else {
      normalized.sort((a, b) => a.t - b.t);
      const t0 = normalized[0].t;
      pts = normalized.map(p => ({ sec: Math.max(0, Math.floor((p.t - t0) / 1000)), w: p.w }));
    }

    // 1 Hz bucketing: keep latest reading within each integer second
    const buckets = new Map();
    for (let i = 0; i < pts.length; i++) {
      buckets.set(pts[i].sec, round1(pts[i].w));
    }

    const out = Array.from(buckets.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([sec, w]) => [sec, w]);

    if (out.length <= limit) return out;

    // Uniform subsampling preserving first and last point
    const reduced = [];
    const lastIdx = out.length - 1;
    for (let i = 0; i < limit; i++) {
      const idx = Math.round((i * lastIdx) / (limit - 1));
      reduced.push(out[idx]);
    }
    return reduced;
  }

  // ---- Runtime State & Bridge ----

  let device = null;
  let server = null;
  let notifyChar = null;
  let writeChar = null;
  let activeProtocol = null;
  let heartbeatTimer = null;

  let connected = false;
  let deviceName = '';
  let rawWeight = 0;
  let tareOffset = 0;
  let weight = 0;
  let flowRate = 0;
  let stable = true;
  let autoStartArmed = false;
  let autoStartCallback = null;
  let recording = false;
  let recentSamples = [];
  let traceSamples = [];
  const listeners = new Set();

  function isSupported() {
    return Boolean(
      typeof navigator !== 'undefined' &&
      navigator.bluetooth &&
      typeof navigator.bluetooth.requestDevice === 'function'
    );
  }

  function getState() {
    return {
      connected,
      deviceName,
      weight,
      flowRate,
      stable,
      autoStartArmed,
      recording,
      traceCount: traceSamples.length
    };
  }

  function emitChange() {
    const snap = getState();
    for (const fn of Array.from(listeners)) {
      try { fn(snap); } catch (e) {}
    }
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('coffee-ble-weight', {
          detail: {
            weight: snap.weight,
            flowRate: snap.flowRate,
            connected: snap.connected,
            deviceName: snap.deviceName,
            stable: snap.stable
          }
        }));
      } catch (e) {}
    }
  }

  function triggerFirstDropAutoStart() {
    autoStartArmed = false;
    const cb = autoStartCallback;
    let triggered = false;

    if (typeof cb === 'function') {
      try { cb(getState()); triggered = true; } catch (e) {}
    }

    if (typeof document !== 'undefined') {
      // 1. Active countdown modal's "立即開始" / "Start now" button
      const countdownDlg = document.getElementById('coffeePrepCountdown');
      if (countdownDlg && countdownDlg.open) {
        const nowBtn = countdownDlg.querySelector('button.flow-primary') ||
          Array.from(countdownDlg.querySelectorAll('button')).find(b => /立即開始|Start now/i.test(b.textContent || ''));
        if (nowBtn && !nowBtn.disabled) {
          try { nowBtn.click(); triggered = true; } catch (e) {}
        }
      }

      // 2. Prepare stage: click #start directly to start brewing on first drop
      if (!triggered) {
        const prepEl = document.getElementById('flowPrepare');
        const startBtn = document.getElementById('start');
        const inPrepare = prepEl ? !prepEl.hidden : true;
        if (inPrepare && startBtn && !startBtn.disabled) {
          try { startBtn.click(); triggered = true; } catch (e) {}
        }
      }
    }

    emitChange();
    return triggered;
  }

  function ingestReading(reading, timestamp) {
    if (!reading || !Number.isFinite(Number(reading.weight))) return getState();
    const nowMs = Number.isFinite(Number(timestamp)) ? Number(timestamp) : Date.now();
    rawWeight = round2(Number(reading.weight));
    weight = round1(rawWeight - tareOffset);
    stable = reading.stable !== undefined ? Boolean(reading.stable) : true;

    recentSamples.push({ t: nowMs, w: weight });
    // Retain last 2500ms of samples for flow rate calculation
    while (recentSamples.length > 2 && nowMs - recentSamples[0].t > 2500) {
      recentSamples.shift();
    }

    if (Number.isFinite(Number(reading.flowRate))) {
      flowRate = round2(Number(reading.flowRate));
    } else {
      flowRate = computeFlowRate(recentSamples, 1000);
    }

    if (recording) {
      traceSamples.push({ t: nowMs, w: weight });
    }

    if (autoStartArmed && weight >= 0.5) {
      triggerFirstDropAutoStart();
    } else {
      emitChange();
    }
    return getState();
  }

  function handleNotification(event) {
    const val = event && event.target && event.target.value;
    if (!val) return;
    const parsed = parseWeightPacket(val, activeProtocol);
    if (parsed) ingestReading(parsed, Date.now());
  }

  function stopHeartbeat() {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
  }

  async function writeBytes(bytes) {
    if (!writeChar || !bytes) return false;
    try {
      if (typeof writeChar.writeValueWithoutResponse === 'function') {
        await writeChar.writeValueWithoutResponse(bytes);
      } else if (typeof writeChar.writeValue === 'function') {
        await writeChar.writeValue(bytes);
      } else {
        return false;
      }
      return true;
    } catch (e) {
      try {
        if (typeof writeChar.writeValue === 'function') {
          await writeChar.writeValue(bytes);
          return true;
        }
      } catch (err) {}
      return false;
    }
  }

  function onDisconnected() {
    stopHeartbeat();
    connected = false;
    notifyChar = null;
    writeChar = null;
    server = null;
    activeProtocol = null;
    flowRate = 0;
    recentSamples = [];
    emitChange();
  }

  async function tryBindProtocol(gattServer, proto) {
    try {
      const svc = await gattServer.getPrimaryService(proto.service);
      if (!svc) return null;
      let nChar = null;
      let wChar = null;
      try { nChar = await svc.getCharacteristic(proto.notifyChar); } catch (e) {}
      if (!nChar && proto.altNotifyChar) {
        try { nChar = await svc.getCharacteristic(proto.altNotifyChar); } catch (e) {}
      }
      try { wChar = await svc.getCharacteristic(proto.writeChar); } catch (e) {}
      if (!wChar && proto.altWriteChar) {
        try { wChar = await svc.getCharacteristic(proto.altWriteChar); } catch (e) {}
      }
      if (!nChar && typeof svc.getCharacteristics === 'function') {
        const chars = await svc.getCharacteristics();
        nChar = chars.find(c => c.properties && (c.properties.notify || c.properties.indicate)) || null;
        if (!wChar) {
          wChar = chars.find(c => c.properties && (c.properties.write || c.properties.writeWithoutResponse)) || null;
        }
      }
      if (nChar) return { proto, notifyChar: nChar, writeChar: wChar };
    } catch (e) {}
    return null;
  }

  async function connect() {
    if (!isSupported()) {
      throw new Error('Web Bluetooth is not supported in this browser.');
    }
    const allServices = [
      PROTOCOLS.ACAIA_OLD.service,
      PROTOCOLS.ACAIA_PYXIS.service,
      PROTOCOLS.TIMEMORE.service,
      PROTOCOLS.DECENT.service,
      PROTOCOLS.BOOKOO.service,
      PROTOCOLS.FELICITA.service
    ];

    const dev = await navigator.bluetooth.requestDevice({
      filters: [
        ...allServices.map(s => ({ services: [s] })),
        { namePrefix: 'ACAIA' },
        { namePrefix: 'PEARL' },
        { namePrefix: 'LUNAR' },
        { namePrefix: 'PYXIS' },
        { namePrefix: 'PROCH' },
        { namePrefix: 'TIMEMORE' },
        { namePrefix: 'BLACK MIRROR' },
        { namePrefix: 'Decent' },
        { namePrefix: 'BOOKOO' },
        { namePrefix: 'FELICITA' },
        { namePrefix: 'ARC' }
      ],
      optionalServices: allServices
    });

    if (device && device !== dev) {
      await disconnect();
    }

    device = dev;
    deviceName = dev.name || 'BLE Smart Scale';
    dev.addEventListener('gattserverdisconnected', onDisconnected);

    server = await dev.gatt.connect();
    const order = [
      PROTOCOLS.ACAIA_PYXIS,
      PROTOCOLS.ACAIA_OLD,
      PROTOCOLS.BOOKOO,
      PROTOCOLS.DECENT,
      PROTOCOLS.TIMEMORE,
      PROTOCOLS.FELICITA
    ];

    let bound = null;
    for (const proto of order) {
      bound = await tryBindProtocol(server, proto);
      if (bound) break;
    }
    if (!bound) {
      await disconnect();
      throw new Error('No compatible coffee scale GATT service found on this device.');
    }

    activeProtocol = bound.proto.id;
    notifyChar = bound.notifyChar;
    writeChar = bound.writeChar;
    tareOffset = 0;
    recentSamples = [];
    connected = true;

    notifyChar.addEventListener('characteristicvaluechanged', handleNotification);
    await notifyChar.startNotifications();

    if (activeProtocol === 'acaia') {
      await writeBytes(buildAcaiaIdentPacket());
      await writeBytes(buildAcaiaNotificationPacket());
      stopHeartbeat();
      heartbeatTimer = setInterval(() => {
        if (connected) writeBytes(buildAcaiaHeartbeatPacket());
      }, 3000);
    }

    emitChange();
    return getState();
  }

  async function disconnect() {
    stopHeartbeat();
    if (notifyChar) {
      try { notifyChar.removeEventListener('characteristicvaluechanged', handleNotification); } catch (e) {}
      try { await notifyChar.stopNotifications(); } catch (e) {}
    }
    if (device) {
      try { device.removeEventListener('gattserverdisconnected', onDisconnected); } catch (e) {}
      try {
        if (device.gatt && device.gatt.connected) device.gatt.disconnect();
      } catch (e) {}
    }
    device = null;
    server = null;
    notifyChar = null;
    writeChar = null;
    activeProtocol = null;
    connected = false;
    deviceName = '';
    flowRate = 0;
    tareOffset = 0;
    recentSamples = [];
    emitChange();
    return getState();
  }

  async function tare() {
    if (connected && writeChar) {
      let sent = false;
      if (activeProtocol === 'acaia') sent = await writeBytes(buildAcaiaTarePacket());
      else if (activeProtocol === 'decent') sent = await writeBytes(buildDecentTarePacket());
      else if (activeProtocol === 'bookoo') sent = await writeBytes(buildBookooTarePacket());
      else if (activeProtocol === 'felicita') sent = await writeBytes(Uint8Array.from([0x54])); // 'T'
      else if (activeProtocol === 'timemore') sent = await writeBytes(Uint8Array.from([0x03, 0x0a, 0x01, 0x00, 0x00, 0x08]));
      if (sent) {
        tareOffset = 0;
        weight = 0;
        flowRate = 0;
        recentSamples = [];
        emitChange();
        return true;
      }
    }
    // Software tare fallback
    tareOffset = rawWeight;
    weight = 0;
    flowRate = 0;
    recentSamples = [];
    emitChange();
    return true;
  }

  function setAutoStart(enabled, onTrigger) {
    autoStartArmed = Boolean(enabled);
    if (typeof onTrigger === 'function') autoStartCallback = onTrigger;
    else if (!enabled && onTrigger === null) autoStartCallback = null;
    emitChange();
    return autoStartArmed;
  }

  function startTrace() {
    traceSamples = [];
    recording = true;
    if (connected) {
      traceSamples.push({ t: Date.now(), w: weight });
    }
    emitChange();
    return true;
  }

  function stopTrace() {
    recording = false;
    const out = downsampleTrace(traceSamples, 600);
    emitChange();
    return out;
  }

  function subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  }

  function resetStateForTest() {
    stopHeartbeat();
    device = null;
    server = null;
    notifyChar = null;
    writeChar = null;
    activeProtocol = null;
    connected = false;
    deviceName = '';
    rawWeight = 0;
    tareOffset = 0;
    weight = 0;
    flowRate = 0;
    stable = true;
    autoStartArmed = false;
    autoStartCallback = null;
    recording = false;
    recentSamples = [];
    traceSamples = [];
    listeners.clear();
  }

  // ---- Theme-Aware Dialog UI (Browser Only) ----

  function injectDialogStyles() {
    if (typeof document === 'undefined' || document.getElementById('coffeeBleScaleStyle')) return;
    const st = document.createElement('style');
    st.id = 'coffeeBleScaleStyle';
    st.textContent = `
      dialog#coffeeBleScaleDialog {
        width: min(480px, calc(100vw - 24px));
        max-height: 88vh;
        overflow: auto;
        background: var(--surface, #171513);
        color: var(--ink, #F3EFE8);
        border: 1px solid var(--rule-strong, rgba(239,234,225,0.24));
        border-radius: 14px;
        padding: 20px;
      }
      dialog#coffeeBleScaleDialog::backdrop {
        background: var(--backdrop, rgba(8,7,6,0.8));
      }
      .ble-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        margin-bottom: 14px;
      }
      .ble-head h2 {
        margin: 0;
        font-size: 1.15rem;
        font-weight: 600;
        color: var(--ink, #F3EFE8);
      }
      .ble-close {
        margin: 0 !important;
        min-height: 36px !important;
        padding: 5px 12px !important;
        font-size: 13px !important;
        background: var(--surface-2, #1F1C19) !important;
        color: var(--ink, #F3EFE8) !important;
        border: 1px solid var(--rule-strong, rgba(239,234,225,0.24)) !important;
      }
      .ble-status-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--surface-2, #1F1C19);
        border: 1px solid var(--rule, rgba(239,234,225,0.12));
        margin-bottom: 14px;
        font-size: 13.5px;
      }
      .ble-dot {
        display: inline-block;
        width: 9px;
        height: 9px;
        border-radius: 50%;
        margin-right: 7px;
        background: var(--ink-3, #9E9488);
        vertical-align: middle;
      }
      .ble-dot.is-on {
        background: var(--success, #67A87D);
        box-shadow: 0 0 8px var(--success, #67A87D);
      }
      .ble-readout {
        display: grid;
        grid-template-columns: 1.3fr 1fr;
        gap: 10px;
        margin-bottom: 14px;
      }
      .ble-metric {
        padding: 14px 12px;
        border-radius: 12px;
        background: var(--input-bg, #141210);
        border: 1px solid var(--rule, rgba(239,234,225,0.12));
        text-align: center;
      }
      .ble-metric-label {
        font-size: 12px;
        color: var(--ink-3, #9E9488);
        margin-bottom: 4px;
      }
      .ble-metric-val {
        font-family: var(--font-mono, ui-monospace, monospace);
        font-size: 2rem;
        font-weight: 700;
        line-height: 1.1;
        font-variant-numeric: tabular-nums;
        color: var(--ink, #F3EFE8);
      }
      .ble-metric-val.is-flow {
        color: var(--accent, #C88A4B);
        font-size: 1.65rem;
      }
      .ble-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        margin-bottom: 14px;
      }
      .ble-actions button {
        margin: 0 !important;
        min-height: 44px !important;
        font-size: 14px !important;
      }
      .ble-primary {
        background: var(--accent, #C88A4B) !important;
        color: var(--accent-ink, #11100F) !important;
        border-color: var(--accent, #C88A4B) !important;
        font-weight: 600 !important;
      }
      .ble-secondary {
        background: var(--surface-2, #1F1C19) !important;
        color: var(--ink, #F3EFE8) !important;
        border: 1px solid var(--rule-strong, rgba(239,234,225,0.24)) !important;
      }
      .ble-toggle-row {
        display: flex !important;
        align-items: center;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 10px;
        border: 1px solid var(--accent-border, rgba(200,138,75,0.42));
        background: var(--accent-soft, rgba(200,138,75,0.11));
        color: var(--ink, #F3EFE8) !important;
        font-size: 13.5px !important;
        cursor: pointer;
        margin-bottom: 14px;
      }
      .ble-toggle-row input[type="checkbox"] {
        width: 20px !important;
        height: 20px !important;
        min-height: 20px !important;
        margin: 0;
        flex-shrink: 0;
      }
      .ble-note {
        padding: 10px 12px;
        border-radius: 10px;
        border: 1px solid var(--rule, rgba(239,234,225,0.14));
        background: var(--surface-2, #1F1C19);
        color: var(--ink-2, #C8C0B4);
        font-size: 13px;
        line-height: 1.6;
        margin-bottom: 14px;
      }
      .ble-note.is-warn {
        border-color: var(--danger-border, rgba(209,107,98,0.42));
        background: var(--danger-soft, rgba(209,107,98,0.11));
        color: var(--ink, #F3EFE8);
      }
      .ble-error {
        color: var(--danger, #D16B62);
        font-size: 13px;
        margin: 0 0 10px;
        min-height: 1.2em;
      }
      .ble-scales-title {
        font-size: 12.5px;
        color: var(--ink-3, #9E9488);
        margin: 0 0 6px;
      }
      .ble-scales-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .ble-scale-chip {
        display: inline-block;
        padding: 4px 9px;
        border-radius: 999px;
        font-size: 12px;
        background: var(--surface-2, #1F1C19);
        border: 1px solid var(--rule, rgba(239,234,225,0.14));
        color: var(--ink-2, #C8C0B4);
      }
    `;
    document.head.append(st);
  }

  let dialogEl = null;
  let dialogUnsub = null;

  function openDialog() {
    if (typeof document === 'undefined') return null;
    injectDialogStyles();

    const isEn = () => document.documentElement && document.documentElement.lang === 'en';
    const L = (zh, en) => (isEn() ? en : zh);
    const E = (tag, text) => {
      const el = document.createElement(tag);
      if (text !== undefined) el.textContent = text;
      return el;
    };

    if (!dialogEl) {
      dialogEl = E('dialog');
      dialogEl.id = 'coffeeBleScaleDialog';
      dialogEl.className = 'workspace-dialog';
      dialogEl.setAttribute('data-coffee-user-text', 'true');
      dialogEl.addEventListener('close', () => {
        if (dialogUnsub) {
          dialogUnsub();
          dialogUnsub = null;
        }
      });
      document.body.append(dialogEl);
    }

    dialogEl.replaceChildren();

    const head = E('div');
    head.className = 'ble-head';
    head.append(E('h2', L('藍牙電子秤連線', 'Bluetooth Smart Scale')));
    const closeBtn = E('button', L('關閉', 'Close'));
    closeBtn.type = 'button';
    closeBtn.className = 'ble-close';
    closeBtn.onclick = () => dialogEl.close();
    head.append(closeBtn);

    const statusRow = E('div');
    statusRow.className = 'ble-status-row';
    const statusLeft = E('span');
    const statusDot = E('span');
    statusDot.className = 'ble-dot';
    const statusText = E('span');
    statusLeft.append(statusDot, statusText);
    const stableBadge = E('span');
    stableBadge.style.fontSize = '12px';
    stableBadge.style.color = 'var(--ink-3, #9E9488)';
    statusRow.append(statusLeft, stableBadge);

    const supported = isSupported();
    const unsupportedNote = E('div');
    unsupportedNote.className = 'ble-note is-warn';
    unsupportedNote.hidden = supported;
    unsupportedNote.textContent = L(
      '此瀏覽器不支援 Web Bluetooth（例如 iOS Safari 或 Firefox）。免擔心：手動沖煮的「即時配速導引」與計時功能仍 100% 正常可用！若想連線電子秤，建議在桌面版 Chrome／Edge、Android Chrome 或 iOS Bluefy 瀏覽器開啟。',
      'Web Bluetooth is unavailable in this browser (e.g. iOS Safari or Firefox). No worries — manual live pace guidance & timer work 100% without a scale! To connect a scale, use Chrome/Edge on desktop/Android or Bluefy on iOS.'
    );

    const readout = E('div');
    readout.className = 'ble-readout';
    const weightBox = E('div');
    weightBox.className = 'ble-metric';
    weightBox.append(E('div', L('即時重量', 'Live Weight')));
    weightBox.firstChild.className = 'ble-metric-label';
    const weightVal = E('div', '0.0 g');
    weightVal.className = 'ble-metric-val';
    weightBox.append(weightVal);

    const flowBox = E('div');
    flowBox.className = 'ble-metric';
    flowBox.append(E('div', L('即時流速', 'Flow Rate')));
    flowBox.firstChild.className = 'ble-metric-label';
    const flowVal = E('div', '0.0 g/s');
    flowVal.className = 'ble-metric-val is-flow';
    flowBox.append(flowVal);
    readout.append(weightBox, flowBox);

    const errLine = E('p');
    errLine.className = 'ble-error';
    errLine.hidden = true;

    const actions = E('div');
    actions.className = 'ble-actions';
    const connBtn = E('button');
    connBtn.type = 'button';
    connBtn.className = 'ble-primary';
    const tareBtn = E('button', L('歸零 (Tare)', 'Tare (Zero)'));
    tareBtn.type = 'button';
    tareBtn.className = 'ble-secondary';
    actions.append(connBtn, tareBtn);

    const autoLabel = E('label');
    autoLabel.className = 'ble-toggle-row';
    const autoCheck = E('input');
    autoCheck.type = 'checkbox';
    const autoText = E('span', L('首滴自動開始計時（偵測重量 ≥ 0.5g 自動啟動）', 'Auto-start timer on first drop (triggers at ≥ 0.5g)'));
    autoLabel.append(autoCheck, autoText);

    const scalesTitle = E('p', L('支援常見精品電子秤協議', 'Supported Smart Scale Protocols'));
    scalesTitle.className = 'ble-scales-title';
    const chips = E('div');
    chips.className = 'ble-scales-chips';
    SUPPORTED_SCALES.forEach(sc => {
      const chip = E('span', sc.name);
      chip.className = 'ble-scale-chip';
      chips.append(chip);
    });

    function syncUI(st) {
      const s = st || getState();
      statusDot.classList.toggle('is-on', s.connected);
      statusText.textContent = s.connected
        ? L(`已連線：${s.deviceName}`, `Connected: ${s.deviceName}`)
        : supported
          ? L('未連線（可點擊下方搜尋電子秤）', 'Disconnected')
          : L('瀏覽器不支援 Web Bluetooth', 'Web Bluetooth unavailable');
      stableBadge.textContent = s.connected
        ? (s.stable ? L('穩定', 'Stable') : L('注水中…', 'Pouring…'))
        : '';
      weightVal.textContent = `${Number(s.weight || 0).toFixed(1)} g`;
      flowVal.textContent = `${Number(s.flowRate || 0).toFixed(1)} g/s`;
      connBtn.textContent = s.connected ? L('中斷連線', 'Disconnect') : L('搜尋並連線電子秤', 'Connect Scale');
      connBtn.disabled = !supported && !s.connected;
      tareBtn.disabled = !s.connected;
      autoCheck.checked = Boolean(s.autoStartArmed);
    }

    connBtn.onclick = async () => {
      errLine.hidden = true;
      errLine.textContent = '';
      connBtn.disabled = true;
      try {
        if (connected) {
          await disconnect();
        } else {
          await connect();
        }
      } catch (err) {
        const cancelled = err && (err.name === 'NotFoundError' || /cancel/i.test(String(err.message || '')));
        if (!cancelled) {
          errLine.textContent = L(
            `連線失敗：${err && err.message ? err.message : '請確認電子秤已開機且在附近'}`,
            `Connection failed: ${err && err.message ? err.message : 'Check scale power and proximity'}`
          );
          errLine.hidden = false;
        }
      } finally {
        syncUI(getState());
      }
    };

    tareBtn.onclick = async () => {
      await tare();
      syncUI(getState());
    };

    autoCheck.onchange = () => {
      setAutoStart(autoCheck.checked);
    };

    dialogEl.append(head, statusRow, unsupportedNote, readout, errLine, actions, autoLabel, scalesTitle, chips);
    syncUI(getState());

    if (dialogUnsub) dialogUnsub();
    dialogUnsub = subscribe(syncUI);

    if (typeof dialogEl.showModal === 'function' && !dialogEl.open) {
      dialogEl.showModal();
    }
    return dialogEl;
  }

  return {
    PROTOCOLS,
    SUPPORTED_SCALES,
    // Pure packet builders & parsers
    buildAcaiaPacket,
    buildAcaiaIdentPacket,
    buildAcaiaNotificationPacket,
    buildAcaiaTarePacket,
    buildAcaiaHeartbeatPacket,
    buildDecentTarePacket,
    buildBookooTarePacket,
    parseAcaiaPacket,
    parseDecentPacket,
    parseBookooPacket,
    parseTimemorePacket,
    parseGenericWeight,
    parseWeightPacket,
    computeFlowRate,
    downsampleTrace,
    // Bridge API
    isSupported,
    getState,
    connect,
    disconnect,
    tare,
    setAutoStart,
    startTrace,
    stopTrace,
    subscribe,
    openDialog,
    // Test / simulation hooks
    ingestReading,
    _resetForTest: resetStateForTest
  };
});
