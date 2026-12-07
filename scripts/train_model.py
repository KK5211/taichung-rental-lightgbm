"""重新訓練 LightGBM 模型的指令稿。"""

from pathlib import Path
import sys

# 取得專案根目錄，讓這個 script 可以匯入 src 裡的程式。
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from src.model import train_and_save_model

if __name__ == "__main__":
    # 只有直接執行這個檔案時，才會真的開始訓練模型。
    bundle = train_and_save_model()
    print("LightGBM model artifact saved.")
    print(bundle["metrics"])
