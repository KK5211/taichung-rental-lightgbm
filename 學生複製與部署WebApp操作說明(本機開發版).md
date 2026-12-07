# 學生複製與執行臺中租金預測 WebApp 操作說明（本機開發版）

版本日期：2026-12-08（115-1 W13 版；2026-05-24 初版）

本文件說明如何在自己的電腦，用 VS Code 搭配 uv 執行範本 WebApp。**課堂上一律先用 Codespaces**，見《學生複製與部署WebApp操作說明（Codespace 版）》。本機版是 Codespaces 用不了時的備援，也適合想在自己電腦長期開發期末 App 的組。

> **115-1 的範圍：只在本機或 Codespace 執行，不部署。** HuggingFace 免費帳號已經不能建立 Docker Space。HW13 改用本機執行的同學做到第四節即可，截圖的網址列會是 `127.0.0.1:8765`。請在筆記裡說明為什麼改用本機（HW13 決策點 1）。

整體流程：

```text
Fork 老師的 repo → 安裝 VS Code、Git、uv → clone 自己的 fork（含 Git LFS 大檔）
→ uv 建環境、裝套件 → 啟動 App，在瀏覽器操作 →（期末加分）修改後 push 回自己的 fork
```

範本 repository：

```text
https://github.com/chingmu-kuroro/taichung-rental-lightgbm
```

以下幾項本機版和 Codespace 版相同，請直接看 Codespace 版：

- 檔案角色：第八節。
- 使用 AI 的注意事項：第十節。
- 修改方式：第十一節。
- 檢核表：第十四節。


## 一、需要安裝的工具

1. **VS Code**：到 `https://code.visualstudio.com` 下載安裝。
2. **Git（含 Git LFS）**：
   - Windows：到 `https://git-scm.com` 下載 Git for Windows，已經內含 Git LFS。
   - macOS：`brew install git git-lfs`。
3. **uv**（安裝 Python 與套件的工具）：
   - Windows，在 PowerShell 執行：

     ```powershell
     powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
     ```

   - macOS，在終端機執行：

     ```bash
     curl -LsSf https://astral.sh/uv/install.sh | sh
     ```

不需要另外安裝 Python 或 Anaconda，uv 會自動下載本專案要用的 Python 3.11。

裝好後，**關掉再重新開啟** VS Code，在終端機（選單 `Terminal → New Terminal`）確認：

```bash
git --version
git lfs version
uv --version
```

三個指令都要印出版本號。Git LFS 第一次使用前，先執行一次：

```bash
git lfs install
```


## 二、Fork 並 clone 到自己的電腦

### 1. Fork

和 Codespace 版第三節相同：開啟範本 repository，按 `Fork`，Owner 選自己的帳號。完成後，你的 repository 是 `https://github.com/<GITHUB_USER>/taichung-rental-lightgbm`。


### 2. 選一個放專案的資料夾

建議放在**路徑只有英文與數字**的資料夾，例如 `C:\projects`（macOS 用 `~/projects`）。

**不要**放在 OneDrive、Google Drive、Dropbox 等雲端同步資料夾。原因是虛擬環境 `.venv` 有幾百 MB 到 1 GB，同步會很慢，也容易出錯。


### 3. Clone

**方法 A（VS Code）：**

1. 按 `Ctrl + Shift + P`（macOS 是 `Cmd + Shift + P`），輸入 `Git: Clone`。
2. 貼上自己 fork 的網址 `https://github.com/<GITHUB_USER>/taichung-rental-lightgbm.git`。
3. 選擇上一步的資料夾，完成後按 `Open` 開啟專案。

**方法 B（終端機）：**

```bash
cd C:\projects
git clone https://github.com/<GITHUB_USER>/taichung-rental-lightgbm.git
cd taichung-rental-lightgbm
code .
```

有裝 Git LFS 的話，clone 時會一起下載約 70 MB 的大型檔案。


### 4. 確認大型檔案

在 VS Code 開新的終端機，確認終端機的位置在專案資料夾，再執行：

```bash
git lfs pull
git lfs ls-files
```

- **`git lfs ls-files`** 應列出 16 個檔案。檔名前是 `*`，表示檔案已下載；是 `-` 的話，表示只有指標檔。
- **檔案大小：** 在 VS Code 左側的 Explorer 看 `artifacts/`，`spatial_cache.joblib` 應該約 19 MB。只有 1 KB 以下的是指標檔，請確認 Git LFS 已安裝，再執行一次 `git lfs pull`。
- **備援：** `git lfs pull` 一直失敗（例如出現 `over quota`）時，改從老師的 HuggingFace Space 下載（Codespace 版第四節的備援）。在專案資料夾執行：

  ```bash
  uv run --with huggingface_hub hf download Chingmu/taichung-rental-lightgbm --repo-type space --include "*.gpkg" --include "*.joblib" --local-dir .
  ```

  請先完成第三節建立 `.venv`，再執行這個指令。


## 三、建立 Python 環境並安裝套件

在專案資料夾的終端機執行：

```bash
uv venv --python 3.11
uv pip install -r requirements.txt
```

- `uv venv` 會在專案裡建立 `.venv` 資料夾；電腦上沒有 Python 3.11 時，uv 會自動下載。
- 安裝約需 1～3 分鐘，看網路速度而定。
- `.venv/` 已列在 `.gitignore`，不會被 commit。

VS Code 跳出「是否選擇這個環境」的提示時，可以按 `Yes`；也可以按 `Ctrl + Shift + P` → `Python: Select Interpreter`，選 `.venv` 裡的 Python。這只影響 VS Code 的程式提示，不影響下面的執行指令。


## 四、執行並操作 App

### 1. 啟動

```bash
uv run solara run app.py --host=127.0.0.1 --port=8765
```

看到 `Solara server is starting at http://127.0.0.1:8765` 就是啟動了，瀏覽器通常會自動開啟。沒有自動開的話，自己在瀏覽器輸入：

```text
http://127.0.0.1:8765
```

- **為什麼用 `uv run`：** 它會自動使用專案的 `.venv`，不必先「啟用」虛擬環境，也就不會遇到 Windows PowerShell 不允許執行 `Activate.ps1` 的問題。
- **`127.0.0.1` 的意思：** 只有這台電腦連得到。Codespace 版用 `0.0.0.0`，是為了讓 GitHub 能把 port 轉發出去，本機用不到。
- **第一次開啟比較慢：** 要載入模型與空間快取，約需 30 秒到 1 分鐘，畫面轉圈是正常的。
- **終端機的警告：** 出現 `InconsistentVersionWarning`、`use_reactive found within a loop` 等警告，不影響執行（見 Codespace 版第十三節第 8 題）。


### 2. 操作

首頁與地圖預測的操作方式，和 Codespace 版第五節第 3 步相同：

1. 在地圖上點一個位置，或拖曳標記。
2. 在右側調整房屋屬性。
3. 按「計算預測租金」，看預測的每坪租金。

HW13 的兩張截圖（首頁、地圖預測結果）也照 Codespace 版第五節第 4 步，網址列會是 `127.0.0.1:8765`。


### 3. 停止與調整設定

回到終端機按 `Ctrl + C`，App 就會停止。

要調整地圖點數等設定時，可以在啟動前設定環境變數（變數說明見 Codespace 版第九節）：

```powershell
# Windows PowerShell
$env:APP_MAP_MAX_POINTS="5000"
uv run solara run app.py --host=127.0.0.1 --port=8765
```

```bash
# macOS
export APP_MAP_MAX_POINTS=5000
uv run solara run app.py --host=127.0.0.1 --port=8765
```


## 五、修改後存回自己的 GitHub

第一次在這台電腦 commit 之前，先設定名字與 email。email 可以用 GitHub 提供的 noreply 地址，在 GitHub 的 **Settings → Emails** 查得到：

```bash
git config --global user.name "你的名字"
git config --global user.email "你的 GitHub noreply email"
```

之後每次修改：

```bash
git status
git add src/ui.py README.md          # 只加入你改過、要保存的檔案
git commit -m "說明這次改了什麼"
git push origin main
```

- **登入：** 第一次 push 時會跳出 GitHub 登入視窗，在瀏覽器登入並授權即可。
- **用 VS Code 操作：** 也可以用左側的 `Source Control` 面板，勾選檔案後 commit，再按 `Sync Changes` push。
- **大型檔案與密鑰：** 注意事項和 Codespace 版第七節相同。


## 六、常見問題

### 1. `uv`、`git lfs` 找不到指令

安裝後要**關掉再重新開啟** VS Code 或終端機，新的指令才會生效。Windows 若仍找不到，請重新開機。


### 2. 讀 gpkg 或 joblib 時出錯

錯誤訊息裡有 `not recognized as a supported file format`、`invalid load key` 或 `UnpicklingError`，通常表示檔案只是 Git LFS 的指標檔。請確認：

1. `git lfs version` 有印出版本號。
2. 已執行 `git lfs install` 與 `git lfs pull`。
3. 檔案大小是 MB 級。


### 3. `ModuleNotFoundError`

可能有兩個原因：

- **沒有用 `uv run` 啟動：** 直接執行 `solara` 的話，用到的是別的 Python。請改用第四節的 `uv run solara run ...`。
- **套件沒裝好：** 重新執行 `uv pip install -r requirements.txt`。


### 4. `Address already in use`

8765 被占用了，通常是上一個 App 還在別的終端機執行。到那個終端機按 `Ctrl + C`，或改用 `--port=8766`。


### 5. 安裝很慢或失敗

- **網路：** 確認網路正常。學校網路擋下載時，改用手機熱點試試。
- **防毒軟體：** 可能讓第一次安裝變慢，等一下即可。
- **資料夾位置：** 專案放在雲端同步資料夾，或路徑有中文、空白時，先搬到 `C:\projects` 這類路徑，刪掉 `.venv` 資料夾，再重做第三節。
- 真的不行，就回到 Codespace 版。


### 6. 想讓別人連到自己電腦上的 App

本機版的 `127.0.0.1` 只有自己連得到。期末現場展示請用 Codespace 版第五節第 7 步，把 Port 設為 Public。不要為了展示去改防火牆或路由器設定。


## 七、參考資料

- VS Code：`https://code.visualstudio.com/docs`
- VS Code 使用 Git：`https://code.visualstudio.com/docs/sourcecontrol/overview`
- uv：`https://docs.astral.sh/uv/`
- Git LFS：`https://git-lfs.com`
- Solara documentation：`https://solara.dev/documentation`
- GitHub fork a repository：`https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/fork-a-repo`
