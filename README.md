# dotdotmove

把跑步、健身和三鐵的紀錄放在一起看，回答一個問題：**我這週練得怎麼樣？**

目前可以匯入 COROS 手錶匯出的運動檔案、用週、月、年查看健身、跑步和三鐵，並產生手繪風格的貼圖，貼到 IG 限時動態。

這是我的個人專案，以 AI 協作開發。我負責需求、產品設計、設計決策與驗收，程式主要以 Claude Code 撰寫、Codex 輔助審查。

## 快速開始

需要先安裝 Docker。

```bash
docker compose up -d --build
```

第一次會下載套件，需要幾分鐘。啟動後約 10 秒，匯入範例檔（假資料）：

```bash
curl -F "file=@samples/example-run.tcx" http://localhost:8080/api/imports
```

```json
{"inserted":1,"duplicated":0,"skipped":[],"failed":[]}
```

再查最近 12 週的跑量，也可以直接用瀏覽器開：

```bash
curl "http://localhost:8080/api/stats/weekly-running?weeks=12"
```

再匯入一筆健身，套用系統建議的類型（手錶會把健身標成「其他」）：

```bash
curl -F "file=@samples/example-gym.tcx" http://localhost:8080/api/imports
curl -s http://localhost:8080/api/workouts/type-suggestions -o suggestions.json
curl -X PATCH -H "Content-Type: application/json" --data-binary @suggestions.json http://localhost:8080/api/workouts
```

開 <http://localhost:8080> 就能看到紀錄。按右上角的分享圖示，選一張貼圖，可以複製去背 PNG 貼到限動，或下載有底色的圖片。

停止：`docker compose down`。資料會保留；加上 `-v` 會連資料一起刪除。

## API

| 方法 | 路徑 | 說明 |
|---|---|---|
| POST | `/api/imports` | 上傳一個 `.tcx` 或 `.zip`，欄位名稱 `file`，上限 20 MB |
| GET | `/api/stats/weekly-running?weeks=12` | 最近幾週的跑量，`weeks` 可填 1～104 |
| GET | `/api/stats/training-days?type=RUN` | 每天每類運動的次數、時長與距離；不填 `type` 就列全部 |
| GET | `/api/workouts?type=OTHER` | 列出運動紀錄，由新到舊；不填 `type` 就列全部 |
| GET | `/api/workouts/type-suggestions` | 替「其他」類型的紀錄建議類型，不會修改資料 |
| PATCH | `/api/workouts` | 修改類型，內容是 `[{"id":1,"type":"SWIM"}]`，可以一次改多筆 |

類型有 `RUN` 跑步、`BIKE` 騎車、`SWIM` 游泳、`STRENGTH` 健身、`OTHER` 其他。

## 技術

Java 21、Spring Boot 4、MyBatis、PostgreSQL 17、Flyway、JUnit 5、Testcontainers、React、TypeScript、Vite、Vitest、Docker、GitHub Actions

```
TCX / zip → TcxFileReader → TcxParser → ImportService → PostgreSQL → WeeklyRunningService → JSON
             解開 zip        讀出摘要     略過誤按、去重                 每週加總
```

## 設計上的取捨

- **重複匯入不會多一筆**：以開始時間當唯一鍵，由資料庫擋下重複，同一個檔案傳幾次結果都一樣。
- **一個檔案壞掉，不影響其他檔案**：每個檔案是獨立的一次運動，讀不懂的會列在 `failed`，其他照常匯入。
- **時間存 UTC，統計用台灣時區**：否則週一凌晨的跑步會算進上一週。
- **沒跑步的週顯示 0**：看得出哪幾週中斷，畫圖時也不會跳過。
- **整合測試用真的 PostgreSQL**：匯入用到 PostgreSQL 的 `ON CONFLICT`，換成記憶體資料庫就測不準。
- **類型只建議，不自動改**：COROS 把健身和游泳都標成「其他」。沒有距離的建議健身，距離是 25 公尺倍數的建議游泳，由使用者確認後才套用。
- **不儲存 GPS 路線**：起點和終點常常就是住家，目前只留距離、時間和心率。

## 開發

需要 JDK 21、Node.js 26 和 Docker。

```bash
./mvnw verify                # 執行全部測試，會自動啟動測試用的 PostgreSQL
docker compose up -d db      # 只啟動資料庫，程式在 IDE 執行

cd frontend
npm ci
npm test                     # 前端測試
npm run dev                  # 開發用網頁，API 會轉給 8080
```

每次推送都會由 GitHub Actions 執行全部測試，並確認 Docker 映像檔可以建置。

## 接下來

- [ ] 單日貼圖
- [ ] 健身的重量與組數
- [ ] 登入與多人使用

貼圖設計稿（圖中數字是示意）。上面的字是我自己手寫，存成筆畫座標，所以能隨時換顏色和粗細：

<img src="docs/sticker-design.png" width="480" alt="四張手繪風格的運動貼圖設計稿">
