# Lights Out 3D — 100 關實體電子機

以真實物理質感 3D 物件呈現的經典 **Tiger Electronics Lights Out (1995)** 網頁遊戲，內建 **100 關經數學驗證的 5×5 關卡**、**科技藍 LED 發光效果**、**3 款可即時切換的實物外型**，並獨立設計 **電腦版 (`desktop.html`)** 與 **手機版 (`mobile.html`)**。

A photorealistic physical-hardware 3D edition of classic **Tiger Electronics Lights Out (1995)** with **100 mathematically verified 5×5 levels**, electric **Tech Blue LED** illumination, **3 live-swappable hardware casings**, free 3D orbit inspection, a clean unobstructed viewport controlled from the **bottom-right Menu button (`選單`)**, and dedicated **Desktop** and **Mobile** editions.

---

## 特色 / Features

- **100 關經典規則（Tiger 5×5）**：按下一粒按鍵會切換自己＋上下左右相鄰燈（邊緣不穿透），熄滅全部 25 粒科技藍燈即可過關；全部 100 關皆由 GF(2) 求解器驗證唯一且可解（第 1 關 `Par 1` → 第 100 關全亮終極挑戰 `Par 15`）。
- **3 款實體 3D 外型（可於選單即時切換）**：
  - **1A 經典掌上電子機**：Tiger 1995 復古造型、磨砂 ABS 雙層外殼、防滑握柄、揚聲器孔陣、背光矩陣 LCD 與柔軟矽膠發光按鍵。
  - **1B 桌面工藝燈光盒**：深胡桃木底座、拉絲鈦灰鋁合金面板、橡膠腳墊、煙燻玻璃 OLED 與磨砂水晶透光方塊。
  - **1C 復古機械儀器板**：重型噴砂鋼殼、防撞鋁軌、內六角螺絲、VFD 數碼螢幕與導光雙層機械鍵帽。
- **科技藍光影 & 自由 3D 檢視**：動態科技藍溢出光點會跟隨亮燈重心移動；點擊按鍵有彈簧下沉手感與專屬合成音效；拖曳背景可 360° 旋轉傾斜檢視實物細節。
- **零干擾介面**：主畫面只保留右下角「**選單**」按鈕，收錄 100 關選關器、外型切換、提示／撤銷／重置、視角重置、音效、鄰近輔助框、版本切換及 **繁體中文 / 简体中文 / English** 語言切換。
- **獨立雙版本 / Dual Editions**：
  - `index.html`：自動偵測裝置並載入對應版本
  - `desktop.html`：電腦版（右側浮動玻璃抽屜、高畫質陰影／光暈、鍵盤快捷鍵 `H` / `Z` / `R` / `1-3` / `M` / `[` `]`）
  - `mobile.html`：手機版（底部滑出抽屜、直式自適應取景、觸控防誤觸、震動回饋、`env(safe-area-inset)` 邊界適配）

---

## 本地開發與測試 / Development & Verification

```bash
npm install
npm run dev      # 啟動開發伺服器 (Start Vite dev server)
npm test         # 執行單元測試 (Run Vitest suite for solver, 100 levels & state)
npm run build    # TypeScript 檢查與多頁面打包 (Typecheck & build dist/)
```

打包完成後，`dist/` 會輸出 `index.html`、`desktop.html` 及 `mobile.html`（使用相對路徑 `base: './'`，可直接部署到 GitHub Pages）。
