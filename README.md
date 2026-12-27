# 九份實景 3D｜小橘的深夜快遞

[**開始遊戲**](https://xjack.tw/jiufen/)　·　Midnight Meow 公開測試版

[![小橘背著紅郵包，沿九份的雨夜石階送件](docs/cover.jpg)](https://xjack.tw/jiufen/)

昇平戲院的放映師想請一位老朋友來看午夜場。雨還沒停，小橘叼起戲票，沿著紅燈籠往阿妹茶樓跑去。這一晚有三趟快遞，石階上還藏著三格青色底片。

## 怎麼玩

小橘會自己往前跑。每條魚乾讓牠加速 5%，右上角會顯示當趟的速度倍率。連吃八條能跑到 1.4 倍速，每五條還能補一顆心。撞到障礙會扣一顆心、清掉加速效果，短暫減速後逐漸回到原速。

木箱可以換道或跳過，紅白路障要跳。撐傘的行人只在路邊活動，不必閃避。送到時等白線進入橘色區再蓋章。

| 動作 | 手機 | 鍵盤 |
| --- | --- | --- |
| 換道 | 左右滑或按方向鍵 | ← → 或 A、D |
| 跳躍 | 上滑或按「跳躍」 | 空白鍵、↑ 或 W |
| 暫停 | 按右上角暫停 | P 或 Esc |

需要支援 WebGL 2 的瀏覽器。進度會在每趟出發前儲存在這個瀏覽器。換裝置、換網域或清除網站資料後，無法接續原本的進度。封鎖儲存空間時仍可玩單次遊戲。

## 九份豎崎路

場景以昇平戲院、阿妹茶樓到基山街之間約 74 公尺的階梯為原型。沿線街屋、屋簷與招牌參考照片建模，燈籠、雨霧和石階反光由瀏覽器即時繪製。建築尺寸和階梯高度有估算，人物與送件情節是虛構的。

- 路線取自 [OpenStreetMap 豎崎路](https://www.openstreetmap.org/way/217815406)，© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，依 ODbL 1.0 使用。
- 地形參考內政部 [2026 年版全臺灣 20 公尺網格數值地形模型](https://data.gov.tw/dataset/178729)，依政府資料開放授權條款第 1 版使用。
- 材質與天空來自 [Poly Haven](https://polyhaven.com/license)（CC0）。引擎為 [Three.js](docs/THREE-LICENSE.txt)（MIT）。
- 主角小橘來自 [桐桐貓貓島](https://tong.xjack.tw/)。本作原創程式、美術與故事保留著作權，第三方素材依原授權使用。

## 本機執行

使用 Node.js 24 和 Python 3。在專案根目錄執行以下指令，再開啟 [本機遊戲](http://127.0.0.1:8080/)。

```sh
npm ci --ignore-scripts
npm test
npm run build
python -m http.server 8080 --bind 127.0.0.1 --directory docs
```

`src/street.js` 建立街景與光影，`src/actors.js` 處理角色和物件，`src/pace.js` 處理跑速與閃避判定，`src/game.js` 控制關卡和操作，`src/save.js` 驗證進度。修改原始碼後要重新建置 `docs/game.js`。網頁、樣式和材質直接放在 `docs/`，整個資料夾可部署在網站子路徑。
