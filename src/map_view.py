"""建立互動式地圖，讓使用者點選目標房屋位置。"""

from __future__ import annotations

import json
import os

# lru_cache 是 Python 內建的快取工具。
# 當函式已經執行過一次，且輸入條件一樣時，下次可直接拿上次結果，
# 不必重新讀檔或重新計算，WebApp 因此會比較快。
from functools import lru_cache

import geopandas as gpd
import numpy as np

from .config import DATA_PATH, EPSG_WEB

MAP_CENTER = (24.1477, 120.6736)


def _red_color(value: float, vmin: float, vmax: float) -> str:
    # 依照 ln_rent 大小，把租屋點轉成由淺到深的紅色。
    palette = ["#fee5d9", "#fcbba1", "#fc9272", "#fb6a4a", "#de2d26", "#a50f15"]
    if not np.isfinite(value) or vmax <= vmin:
        return palette[2]
    frac = min(max((value - vmin) / (vmax - vmin), 0.0), 1.0)
    return palette[min(int(frac * len(palette)), len(palette) - 1)]


@lru_cache(maxsize=1)
# 這個 decorator 會幫 load_map_gdf() 加上快取。
# maxsize=1 表示只記住 1 份結果；因為此函式沒有參數，
# 每次都是讀同一份租屋點位資料，所以快取一份就夠。
def load_map_gdf() -> gpd.GeoDataFrame:
    # 讀取租屋點資料，並轉成網頁地圖使用的經緯度座標。
    gdf = gpd.read_file(DATA_PATH)
    gdf = gdf[gdf.geometry.notna() & ~gdf.geometry.is_empty].copy()
    if gdf.crs is None:
        gdf = gdf.set_crs(3826)
    gdf = gdf.to_crs(EPSG_WEB)
    cols = [
        "rent_ping",
        "ln_rent",
        "area_pings",
        "pet_friendly",
        "apartment",
        "elevator_building",
        "core_zone",
        "geometry",
    ]
    gdf = gdf[[col for col in cols if col in gdf.columns]].copy()

    # APP_MAP_MAX_POINTS 控制地圖最多顯示幾筆；0 代表不限制。
    max_points = int(os.environ.get("APP_MAP_MAX_POINTS", "15000") or "0")
    if max_points > 0 and len(gdf) > max_points:
        gdf = gdf.sample(max_points, random_state=42).copy()
    return gdf


@lru_cache(maxsize=1)
def map_geojson() -> tuple[dict, float, float]:
    # ipyleaflet 可直接讀 GeoJSON，所以這裡把 GeoDataFrame 轉成 GeoJSON。
    # 這個函式也使用快取，避免每次畫面更新都重新產生 GeoJSON。
    # `tuple[dict, float, float]` 表示回傳三個東西：
    # 1. GeoJSON 字典、2. ln_rent 色階下限、3. ln_rent 色階上限。
    gdf = load_map_gdf()

    # 用第 2 與第 98 百分位數當色階範圍，可避免極端值讓顏色太集中。
    vmin = float(gdf["ln_rent"].quantile(0.02))
    vmax = float(gdf["ln_rent"].quantile(0.98))
    gdf = gdf.copy()

    # 幫每個租屋點依照 ln_rent 指派一個紅色系顏色。
    gdf["_color"] = gdf["ln_rent"].apply(lambda value: _red_color(float(value), vmin, vmax))

    # gdf.to_json() 會得到 JSON 字串；json.loads() 會轉回 Python 字典。
    return json.loads(gdf.to_json(drop_id=True)), vmin, vmax


def _format_value(value) -> str:
    # popup 內的數值需要整理成比較容易閱讀的文字。
    # `-> str` 表示這個函式最後會回傳文字。
    if value is None:
        return ""
    try:
        # NaN 代表缺漏值；在 popup 中顯示成空白比較乾淨。
        if np.isnan(value):
            return ""
    except TypeError:
        pass
    if isinstance(value, float):
        # 小數顯示到第 3 位，並加上千分位逗號。
        return f"{value:,.3f}"
    return str(value)


def _popup_html(properties: dict) -> str:
    # 使用者點租屋點時，popup 會顯示這些欄位。
    # properties 是某一筆 GeoJSON feature 的屬性資料。
    # 這個函式會把屬性資料組成 HTML 表格字串。
    labels = {
        "rent_ping": "每坪租金",
        "ln_rent": "ln_rent",
        "area_pings": "坪數",
        "pet_friendly": "可養寵物",
        "apartment": "公寓",
        "elevator_building": "電梯大樓",
        "core_zone": "核心區",
    }
    rows = []
    for key, label in labels.items():
        if key in properties:
            # 每個 rows 元素都是表格中的一列 <tr>。
            rows.append(
                f"<tr><th style='text-align:left;padding:2px 8px 2px 0'>{label}</th>"
                f"<td style='text-align:right;padding:2px 0'>{_format_value(properties[key])}</td></tr>"
            )
    # 將所有列合併成一個完整的 HTML table。
    return "<table style='font-size:12px'>" + "".join(rows) + "</table>"


def create_leafmap_widget(lat_state, lon_state):
    # 這個函式建立真正顯示在 Solara 頁面上的 leafmap 地圖。
    # lat_state 與 lon_state 是 Solara reactive 變數，用來保存目前目標座標。
    # 地圖點選、marker 拖曳、右側座標顯示都會使用同一組狀態。
    import leafmap
    from ipyleaflet import GeoJSON, Marker, Popup
    from ipywidgets import HTML

    data, _vmin, _vmax = map_geojson()
    map_height = os.environ.get("APP_MAP_HEIGHT", "calc(100vh - 96px)")

    # 建立地圖本體，預設中心在臺中市區。
    m = leafmap.Map(center=MAP_CENTER, zoom=12, height=map_height)
    m.layout.width = "100%"
    m.layout.height = map_height
    m.layout.min_height = "760px"
    try:
        m.add_basemap("OpenStreetMap")
    except Exception:
        pass

    def style_callback(feature):
        # 每一個租屋點都依照自己的 _color 欄位決定顏色。
        properties = feature.get("properties", {})
        return {
            "radius": 4,
            "color": "#7f1d1d",
            "weight": 0.5,
            "fillColor": properties.get("_color", "#fb6a4a"),
            "fillOpacity": 0.72,
        }

    houses_layer = GeoJSON(
        data=data,
        name="Taichung rental houses: ln_rent",
        style_callback=style_callback,
        point_style={"radius": 4, "fillOpacity": 0.72, "weight": 0.5},
        hover_style={"fillOpacity": 1.0, "weight": 1.5},
    )
    # 將租屋點 GeoJSON 加到地圖上。
    m.add_layer(houses_layer)

    # 藍色 marker 代表使用者目前想預測的目標房屋位置。
    marker = Marker(location=(lat_state.value, lon_state.value), draggable=True, title="Target house")
    m.add_layer(marker)

    # popup 會在使用者點選既有租屋點時顯示該筆資料。
    popup = Popup(location=(lat_state.value, lon_state.value), close_button=True, auto_close=True, close_on_escape_key=True)

    def set_target(lat: float, lon: float):
        # 更新藍色標記與 Solara reactive 狀態，右側座標也會跟著變。
        marker.location = (float(lat), float(lon))
        lat_state.value = float(lat)
        lon_state.value = float(lon)

    def sync_marker(change):
        # 使用者拖曳 marker 時，把新位置同步回 lat_state 與 lon_state。
        if change.get("name") == "location":
            lat, lon = change["new"]
            lat_state.value = float(lat)
            lon_state.value = float(lon)

    marker.observe(sync_marker, names="location")

    def handle_map_click(**kwargs):
        # 使用者點地圖空白處時，將該位置設為目標房屋位置。
        if kwargs.get("type") == "click" and kwargs.get("coordinates"):
            lat, lon = kwargs["coordinates"]
            set_target(lat, lon)

    def handle_house_click(**kwargs):
        # 使用者點既有租屋點時，同步設為目標位置並顯示屬性 popup。
        # GeoJSON 的點座標順序是 [lon, lat]，和 Leaflet 的 (lat, lon) 不同。
        feature = kwargs.get("feature") or {}
        geometry = feature.get("geometry") or {}
        coords = geometry.get("coordinates")
        if coords and len(coords) >= 2:
            lon, lat = coords[:2]
            set_target(lat, lon)
            popup.location = (float(lat), float(lon))
        popup.child = HTML(value=_popup_html(feature.get("properties", {})))
        if popup not in m.layers:
            m.add_layer(popup)

    # 註冊互動事件：地圖點擊與租屋點點擊。
    m.on_interaction(handle_map_click)
    houses_layer.on_click(handle_house_click)
    try:
        m.add_layer_control()
    except Exception:
        pass
    return m
