"""重新建立空間運算快取的指令稿。"""

from pathlib import Path
import sys

# 取得專案根目錄，讓這個 script 可以匯入 src 裡的程式。
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from src.spatial import build_and_save_spatial_cache

if __name__ == "__main__":
    # 只有直接執行這個檔案時，才會重新建立 spatial_cache.joblib。
    build_and_save_spatial_cache()
    print("Spatial cache artifact saved.")
