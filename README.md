# 一隅・咖啡角 (coffee-corner)

Local-first 手沖與精品咖啡沖煮日記 PWA（v4.0），已部署於 [https://coffee-corner-xi.vercel.app/](https://coffee-corner-xi.vercel.app/)。

## 主要功能（v4.0）

- **配方工作室與引導沖煮（Brew Studio）**：分段注水、繞圈／中心／攪拌、後加水（bypass）與加冰步驟、平板 100dvh 零捲動介面與手勢切換。
- **Bean Dial-In Memory 與混豆（Frankenbrew）**：針對單品豆記憶研磨與沖煮微調參數，支援多包掃描暫存與混豆配方紀錄。
- **Web Bluetooth 電子秤整合（`coffee-ble-scale.js`）**：支援藍牙秤即時秤重與沖煮 HUD 連動（含 Hybrid Switch HUD 模式）。
- **A/B 盲測實驗**：配對雙杯盲測、盲品評分與解盲比較。
- **AI 豆袋標籤掃描**：使用 Gemini 視覺辨識自動解析多語系咖啡豆袋資訊。
- **離線優先 PWA 與雲端同步**：透過 Service Worker（`sw.js`）提供離線資產快取，並支援 Firebase Auth + Firestore（`coffee-cloud-sync.js`）跨裝置同步，同時保留 JSON 備份與 CSV 匯出。
- **12 套主題與分享卡**：支援深淺色與多風格主題切換、繁體中文／英文介面、收據／筆記風格 PNG 分享卡與 QR Code。

## 開發與驗證

```bash
npm run check          # 全模組 JS 語法檢查
npm run verify:assets  # 檢查 index.html 與 sw.js precache 版本一致性
npm run verify:build   # ESM 檢查與 400KB gzip 體積預算檢查
npm test               # Node 單元測試套件（105 tests）
npm run test:e2e       # Playwright 桌面／手機／平板 E2E smoke tests
```

## 版本日誌

完整版本沿革與提交紀錄請見 [CHANGELOG.md](./CHANGELOG.md)。
