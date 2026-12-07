"""集中管理資料路徑、模型特徵與 POI 圖層設定。"""

# `from __future__ import annotations` 讓 Python 延後處理型別註記。
# 初學者可以先把它理解成：這行不會改變程式主要功能，
# 只是讓 `dict[str, float]`、`Path | None` 這類 type hints 更安全、更彈性。
from __future__ import annotations

from pathlib import Path

# APP_ROOT 是專案根目錄，後面所有資料路徑都從這裡開始組合。
APP_ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = APP_ROOT / "Taichung_rental_houses_v4.gpkg"
POI_DIR = APP_ROOT / "POIs"
ARTIFACT_DIR = APP_ROOT / "artifacts"
MODEL_ARTIFACT_PATH = ARTIFACT_DIR / "lightgbm_rent_model.joblib"
SPATIAL_CACHE_PATH = ARTIFACT_DIR / "spatial_cache.joblib"

# EPSG_MODEL 是臺灣常用的 TWD97 / TM2 座標系，適合計算距離。
# EPSG_WEB 是經緯度座標系，適合顯示在網頁地圖上。
EPSG_MODEL = 3826
EPSG_WEB = 4326

# 固定 random seed 可以讓抽樣與模型訓練結果比較容易重現。
SEED = 42
ML_N = 30_000
KNN_K = 20

# BASE_X 是模型最主要使用的特徵欄位。
BASE_X = [
    "pet_friendly", "limited", "deposit_months", "mgmt_fee", "water_fee",
    "area_pings", "parking", "apartment", "elevator_building",
    "ln_dist_road_railsta", "ln_dist_road_mrt", "ln_dist_road_ubike",
    "ln_dist_road_highway", "ln_dist_road_park", "ln_dist_road_school",
    "ln_dist_eucl_temple", "ln_stores_500m", "ln_bus_stops_500m",
    "ln_medical_service_500m", "core_zone", "air_conditioner", "laundry",
    "sum_equip_idx",
]

# INTER_VARS 是交互作用特徵，例如「可養寵物」與其他條件相乘。
INTER_VARS = ["inter_equip", "inter_apt", "inter_elev", "inter_core"]

# SPATIAL_VARS 是根據目標座標附近租屋樣本重新計算的空間特徵。
SPATIAL_VARS = ["Wy", "W_pet_friendly"]

# FEATURE_COLUMNS 是最後送進 LightGBM 模型的完整欄位順序。
FEATURE_COLUMNS = BASE_X + INTER_VARS + SPATIAL_VARS

# 這些連續變數在訓練與預測時會做標準化。
CONTINUOUS_VARS = [
    "area_pings", "ln_dist_road_railsta", "ln_dist_road_mrt", "ln_dist_road_ubike",
    "ln_dist_road_highway", "ln_dist_road_park", "ln_dist_road_school",
    "ln_dist_eucl_temple", "ln_stores_500m", "ln_bus_stops_500m",
    "ln_medical_service_500m", "sum_equip_idx",
]

# USER_CONTINUOUS 會出現在右側表單中，讓使用者用滑桿輸入。
USER_CONTINUOUS = ["area_pings", "deposit_months", "mgmt_fee", "water_fee", "sum_equip_idx"]

# USER_BINARY 會出現在右側表單中，讓使用者用下拉選單選是或否。
USER_BINARY = [
    "pet_friendly", "limited", "parking", "apartment", "elevator_building",
    "air_conditioner", "laundry",
]

# 每個 POI 圖層都寫成「檔案路徑、圖層名稱」的組合。
POI_LAYERS = {
    "railsta": (POI_DIR / "Taichung_rail_stations.gpkg", "rail_station"),
    "mrt": (POI_DIR / "Taichung_MRT.gpkg", "Taichung_MRT"),
    "ubike": (POI_DIR / "Taichung_youbikes.gpkg", "youbike20"),
    "highway": (POI_DIR / "Taichung_highway_inters.gpkg", "taichung_highway_inters"),
    "park": (POI_DIR / "Taichung_parks.gpkg", "parks"),
    "school": (POI_DIR / "Taichung_schools.gpkg", "schools"),
    "temple": (POI_DIR / "Taichung_temples.gpkg", "temples"),
    "stores": (POI_DIR / "Taichung_stores.gpkg", "stores"),
    "busstops": (POI_DIR / "Taichung_busstops.gpkg", "busstops"),
    "medical": (POI_DIR / "Taichung_medical_service.gpkg", "hospital_done_0924"),
    "towns": (POI_DIR / "taichung_town_joined_2.gpkg", "taichung_town_joined_2"),
    "roads": (POI_DIR / "112Taichung_road_network.gpkg", "112Taichung_road_network"),
}

# 這些 POI 需要沿著道路網計算最近距離。
ROAD_DISTANCE_FEATURES = {
    "railsta": "ln_dist_road_railsta",
    "mrt": "ln_dist_road_mrt",
    "ubike": "ln_dist_road_ubike",
    "highway": "ln_dist_road_highway",
    "park": "ln_dist_road_park",
    "school": "ln_dist_road_school",
}

# 核心區的行政區清單，用來判斷 core_zone。
CORE_TOWNS = {"東區", "西區", "南區", "北區", "中區", "西屯區", "北屯區", "南屯區"}

# 首頁會用這個字典顯示每個特徵的中文說明。
FEATURE_DESCRIPTIONS = {
    "pet_friendly": "是否可養寵物，1=可，0=不可。",
    "limited": "租屋限制條件，1=有限制，0=未標示限制。",
    "deposit_months": "押金月數。",
    "mgmt_fee": "管理費。",
    "water_fee": "水費。",
    "area_pings": "出租坪數。",
    "parking": "是否提供停車位。",
    "apartment": "是否為公寓類型。",
    "elevator_building": "是否為電梯大樓。",
    "ln_dist_road_railsta": "至最近火車站的道路距離取自然對數。",
    "ln_dist_road_mrt": "至最近捷運站出口的道路距離取自然對數。",
    "ln_dist_road_ubike": "至最近 YouBike 站的道路距離取自然對數。",
    "ln_dist_road_highway": "至最近交流道的道路距離取自然對數。",
    "ln_dist_road_park": "至最近公園的道路距離取自然對數。",
    "ln_dist_road_school": "至最近學校的道路距離取自然對數。",
    "ln_dist_eucl_temple": "至最近寺廟的直線距離取自然對數。",
    "ln_stores_500m": "500 公尺環域內商店數量取 ln(count+1)。",
    "ln_bus_stops_500m": "500 公尺環域內公車站數量取 ln(count+1)。",
    "ln_medical_service_500m": "500 公尺環域內醫療診所數量取 ln(count+1)。",
    "core_zone": "是否位於核心商業區。",
    "air_conditioner": "是否提供冷氣。",
    "laundry": "是否提供洗衣設備。",
    "sum_equip_idx": "家具、其他家電與影音網路設備指標總和。",
    "inter_equip": "pet_friendly 與 sum_equip_idx 的交互項。",
    "inter_apt": "pet_friendly 與 apartment 的交互項。",
    "inter_elev": "pet_friendly 與 elevator_building 的交互項。",
    "inter_core": "pet_friendly 與 core_zone 的交互項。",
    "Wy": "目標點鄰近 20 筆租屋樣本 ln_rent 的空間滯後平均。",
    "W_pet_friendly": "目標點鄰近 20 筆租屋樣本 pet_friendly 的空間滯後平均。",
}
