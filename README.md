---
title: Taichung Rental LightGBM
emoji: 🏠
colorFrom: green
colorTo: red
sdk: docker
app_port: 7860
---

# 臺中市租屋每坪租金預測 WebApp

本專案用 Python、Solara、leafmap 與 LightGBM 建立互動式 WebApp：在地圖上點選位置、輸入房屋屬性，就能預測臺中市租屋的每坪租金。這個 repository 是課程範本，學生 fork 之後，在 GitHub Codespaces 執行與修改。

> 最上方的 YAML 區塊是部署到 HuggingFace Space 才會用到的設定，執行 App 用不到，但請不要刪除。HuggingFace 免費帳號已經不能建立 Docker Space，課程只在 Codespaces（或自己的電腦）執行，不部署。

## 快速開始（GitHub Codespaces）

1. 按右上角 `Fork`，在自己的帳號建立副本。
2. 在**自己的 fork** 按 `Code` → `Codespaces` → `Create codespace on main`。
3. 在 Codespace 的終端機執行：

   ```bash
   git lfs pull
   python -m pip install -r requirements.txt
   solara run app.py --host=0.0.0.0 --port=8765
   ```

4. 從右下角的提示或 `PORTS` 面板開啟 8765。網址格式是 `https://<codespace 名稱>-8765.app.github.dev`。

詳細步驟、常見問題與修改方式：

- [操作說明（Codespace 版）](<學生複製與部署WebApp操作說明(Codespace版).md>)：課堂主要流程。
- [操作說明（本機開發版）](<學生複製與部署WebApp操作說明(本機開發版).md>)：在自己的電腦用 VS Code 搭配 uv 執行。

## 主要功能

- **首頁儀表板：** 呈現模型表現指標、特徵變數說明、LightGBM 特徵重要性，以及 SHAP 平均絕對貢獻度。
- **地圖預測頁：** 以 OpenStreetMap 與租屋點位圖層顯示臺中市的租屋樣本，用紅色漸層呈現 `ln_rent` 的大小。
- **互動式選取座標：** 在地圖上點選目標位置，或拖曳目標標記調整座標。
- **計算區位特徵：** 依目標座標計算道路距離、500 公尺環域內的 POI 數量、是否位於核心區，以及空間落後特徵。
- **預測租金：** 結合使用者輸入的房屋屬性與計算出的區位特徵，代入 LightGBM 模型預測每坪租金。

## 模型

- **資料：** `Taichung_rental_houses_v4.gpkg` 的租屋點位與屬性。
- **特徵與目標：** 隨機抽 30,000 筆，使用課堂 notebook 的 F3_SPATIAL 特徵集，共 29 個特徵。預測目標是 `ln_rent`，介面中再還原為「元／坪」。
- **表現：** 隨機切出 20% 作為測試資料，R² 為 0.7011，RMSE 為 0.1818（`ln_rent` 尺度，相當於典型誤差約兩成）。
- **存檔：** 模型存在 `artifacts/lightgbm_rent_model.joblib`，訓練時間為 2026-05-23。

## 使用限制

- **資料時間：** 預測值反映訓練資料的時間與範圍，不代表現在的行情。
- **適用範圍：** 只適用臺中市內、與訓練資料相似的物件。租屋樣本稀少的地區，以及坪數、管理費等超出訓練資料範圍的輸入，預測較不可靠。
- **驗證方式：** 測試資料是隨機切分，不是空間交叉驗證，對沒有樣本的地區可能高估準確度。
- **預測不等於因果：** 這是預測模型，特徵重要性與 SHAP 呈現的是相關，不能解讀成「加裝電梯會讓租金上漲多少」這類因果效果。

## 專案結構

| 檔案或資料夾 | 角色 |
|---|---|
| `app.py` | Solara App 的入口，載入 `src/ui.py` 的 `Page`。 |
| `src/config.py` | 資料路徑、模型特徵、POI 圖層名稱、核心區定義與特徵說明。 |
| `src/model.py` | 模型的訓練、載入、標準化與預測，以及空間落後特徵。 |
| `src/spatial.py` | 讀取 POI、路網、行政區圖層，計算道路距離、環域數量與核心區變數。 |
| `src/map_view.py` | leafmap／ipyleaflet 互動式地圖與點選事件。 |
| `src/ui.py` | Solara 頁籤、首頁儀表板、地圖預測頁與輸入表單。 |
| `scripts/train_model.py` | 重建 `artifacts/lightgbm_rent_model.joblib`。 |
| `scripts/build_spatial_cache.py` | 重建 `artifacts/spatial_cache.joblib`。 |
| `artifacts/`、`POIs/`、`*.gpkg` | 模型、空間快取與圖資，由 Git LFS 管理（約 70 MB）。 |
| `Dockerfile`、`HuggingFace部署說明.txt` | 部署到 HuggingFace Docker Space 用（需要 PRO 帳號）。 |

**需要的 POI 圖層：** 下列檔案都放在 `POIs/`。

- `112Taichung_road_network.gpkg`
- `Taichung_rail_stations.gpkg`
- `Taichung_MRT.gpkg`
- `Taichung_youbikes.gpkg`：YouBike 特徵必須使用其中的 `youbike20` 圖層。
- `Taichung_highway_inters.gpkg`
- `Taichung_parks.gpkg`
- `Taichung_schools.gpkg`
- `Taichung_temples.gpkg`
- `Taichung_stores.gpkg`
- `Taichung_busstops.gpkg`
- `Taichung_medical_service.gpkg`
- `taichung_town_joined_2.gpkg`

## 環境變數

| 變數 | 預設值 | 作用 |
|---|---|---|
| `APP_MAP_MAX_POINTS` | `15000` | 地圖最多畫幾個租屋點；`0` 代表全部畫出。 |
| `APP_MAP_HEIGHT` | `calc(100vh - 96px)` | 地圖高度，也可以寫固定值，例如 `820px`。 |

## 部署（選用，需要 HuggingFace PRO 帳號）

本專案可以用 Docker SDK 部署到 HuggingFace Space（`Dockerfile` 以 `solara run` 在 port 7860 啟動）。不過自 2026 年起，免費帳號已經不能建立 Docker Space。部署步驟見 Codespace 版操作說明的附錄。

## 授權

MIT License，見 `LICENSE`。
