"""Solara 會從這個檔案找到 WebApp 的首頁元件。"""

# HuggingFace Space 或 `solara run app.py` 會尋找名為 Page 的元件。
from src.ui import Page

# __all__ 告訴 Python：這個檔案主要公開 Page 這個名稱。
__all__ = ["Page"]
