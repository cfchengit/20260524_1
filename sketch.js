let rainData;
let mappa;
let myMap;
let canvas;

let lastUpdateTime = "載入中...";
let maxRain = 0;
let rainDrops = []; // 雨滴粒子陣列

// 使用代理伺服器繞過 CORS 限制
let proxy = "https://corsproxy.io/?";
let targetUrl = "https://wic.gov.taipei/OpenData/API/Rain/Get?stationNo=&loginId=open_rain&dataKey=85452C1D";
let url = proxy + encodeURIComponent(targetUrl);

// 台北市主要測站經緯度座標對照表 (用於地圖定位)
const stationCoords = {
  "湖田國小": { lat: 25.1528, lon: 121.5323 },
  "大屯國小": { lat: 25.1741, lon: 121.4925 },
  "桃源國中": { lat: 25.1397, lon: 121.4914 },
  "北投國小": { lat: 25.1321, lon: 121.5005 },
  "陽明高中": { lat: 25.0945, lon: 121.5148 },
  "太平國小": { lat: 25.0610, lon: 121.5111 },
  "民生國中": { lat: 25.0602, lon: 121.5606 },
  "中正國中": { lat: 25.0336, lon: 121.5201 },
  "三興國小": { lat: 25.0303, lon: 121.5583 },
  "格致國中": { lat: 25.1362, lon: 121.5387 },
  "平等國小": { lat: 25.1278, lon: 121.5714 },
  "至善國中": { lat: 25.1014, lon: 121.5489 },
  "碧湖國小": { lat: 25.0811, lon: 121.5878 },
  "東湖國小": { lat: 25.0689, lon: 121.6169 },
  "瑠公國中": { lat: 25.0372, lon: 121.5847 },
  "舊莊國小": { lat: 25.0402, lon: 121.6186 },
  "博嘉國小": { lat: 25.0000, lon: 121.5886 },
  "北政國中": { lat: 24.9861, lon: 121.5786 },
  "長安國小": { lat: 25.0489, lon: 121.5283 },
  "萬華國中": { lat: 25.0278, lon: 121.4986 },
  "台灣大學(新)": { lat: 25.0175, lon: 121.5397 },
  "雙園": { lat: 25.0232, lon: 121.4925 },
  "中洲": { lat: 25.1235, lon: 121.4608 }
};

// 測站所屬行政區對照表
const stationToDistrict = {
  "湖田國小": "北投區",
  "大屯國小": "北投區",
  "桃源國中": "北投區",
  "北投國小": "北投區",
  "陽明高中": "士林區",
  "太平國小": "大同區",
  "民生國中": "松山區",
  "中正國中": "中正區",
  "三興國小": "信義區",
  "格致國中": "士林區",
  "平等國小": "士林區",
  "至善國中": "士林區",
  "碧湖國小": "內湖區",
  "東湖國小": "內湖區",
  "瑠公國中": "信義區",
  "舊莊國小": "南港區",
  "博嘉國小": "文山區",
  "北政國中": "文山區",
  "長安國小": "中山區",
  "萬華國中": "萬華區",
  "台灣大學(新)": "大安區",
  "雙園": "萬華區",
  "中洲": "士林區"
};

// 行政區中心經緯度 (用於點擊儀表板後地圖跳轉)
const districtCenters = {
  "北投區": { lat: 25.1321, lon: 121.5005 },
  "士林區": { lat: 25.0945, lon: 121.5148 },
  "大同區": { lat: 25.0610, lon: 121.5111 },
  "松山區": { lat: 25.0602, lon: 121.5606 },
  "中正區": { lat: 25.0336, lon: 121.5201 },
  "信義區": { lat: 25.0303, lon: 121.5583 },
  "內湖區": { lat: 25.0689, lon: 121.6169 },
  "南港區": { lat: 25.0402, lon: 121.6186 },
  "文山區": { lat: 24.9861, lon: 121.5786 },
  "中山區": { lat: 25.0489, lon: 121.5283 },
  "萬華區": { lat: 25.0278, lon: 121.4986 },
  "大安區": { lat: 25.0175, lon: 121.5397 }
};

// 地圖初始化參數
const options = {
  lat: 25.048,
  lng: 121.53,
  zoom: 12,
  style: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
};

function preload() {
  rainData = loadJSON(url, handleData, handleError);
}

function setup() {
  canvas = createCanvas(windowWidth, windowHeight);
  background(255);

  // 初始化 Mappa (使用 Leaflet 引擎)
  mappa = new Mappa('Leaflet');
  myMap = mappa.tileMap(options);
  myMap.overlay(canvas);

  // 初始化 200 顆雨滴
  for (let i = 0; i < 200; i++) {
    rainDrops.push({
      x: random(width),
      y: random(-height, 0),
      speed: random(10, 20),
      len: random(10, 25)
    });
  }
}

function windowResized() {
  // 當視窗大小改變時，重新調整畫布大小
  resizeCanvas(windowWidth, windowHeight);
}

function handleData(data) {
  console.log("API 回傳原始資料：", data);
  rainData = data;

  // 解析資料時間與最大雨量
  let dataArray = data.data || data;
  if (Array.isArray(dataArray) && dataArray.length > 0) {
    // 抓取第一個項目的時間作為更新時間
    let rt = dataArray[0].recTime;
    if (rt && rt.length >= 12) {
      lastUpdateTime = `${rt.substring(0, 4)}/${rt.substring(4, 6)}/${rt.substring(6, 8)} ${rt.substring(8, 10)}:${rt.substring(10, 12)}`;
    }
    // 計算當前全台北市最高雨量
    maxRain = Math.max(...dataArray.map(d => d.rain || 0));
  }
}

function handleError(err) {
  console.error("資料載入失敗！");
  // 如果錯誤物件是 Stream，嘗試抓取其訊息
  if (err && err.toString().includes("408")) {
    console.error("錯誤代碼 408：連線超時。代表代理伺服器或政府 API 反應太慢。");
  }
  rainData = null;
}

function draw() {
  // 使用 clear() 清除畫布，讓底層的地圖能顯示出來
  clear();
  cursor(ARROW); // 每一幀重置游標
  
  if (rainData) {
    // 背景動畫：依照有無雨量決定
    if (maxRain > 0) {
      drawRainAnimation();
    } else {
      drawSunAnimation();
    }

    // 繪製標題背景方框
    let titleBoxHeight = 80;
    let titleBoxWidth = 300; 
    fill(50, 50, 50, 180); // 深灰色，半透明
    noStroke();
    rect(60, 0, titleBoxWidth, titleBoxHeight); // 將方框向右移動，避開地圖按鈕

    // 繪製標題
    fill(255); // 白色文字
    textSize(20);
    textStyle(BOLD);
    textAlign(LEFT, TOP); // 左上角對齊
    text("台北市即時雨量觀測分佈圖", 70, 10); // 調整位置

    // 顯示資料時間
    textSize(14);
    textStyle(NORMAL);
    text("資料來源時間：" + lastUpdateTime, 70, 40); // 調整位置
  
    // 用於儲存當前滑鼠滑過的測站資訊
    let hoverItem = null;

    // 根據你提供的資料結構，陣列位於 rainData.data 中
    let dataArray = [];
    if (rainData.data && Array.isArray(rainData.data)) {
      dataArray = rainData.data;
    } else if (Array.isArray(rainData)) {
      dataArray = rainData;
    }

    // 1. 統計行政區數據
    let districtStats = {};
    let totalRainSum = 0;
    for (let item of dataArray) {
      let dName = stationToDistrict[item.stationName] || "其他";
      if (!districtStats[dName]) districtStats[dName] = { total: 0, stations: [] };
      districtStats[dName].total += item.rain;
      districtStats[dName].stations.push(item);
      totalRainSum += item.rain;
    }
    
    for (let item of dataArray) {
      let coords = stationCoords[item.stationName];
      if (coords) {
        // 將經緯度動態轉換為當前地圖視角下的畫布 X, Y 座標
        let pos = myMap.latLngToPixel(coords.lat, coords.lon);
        let px = pos.x;
        let py = pos.y;

        // 根據雨量決定圓圈大小 (基礎尺寸加大)
        // 無雨時半徑為 20，有雨時從 40 開始隨雨量放大
        let rSize = item.rain > 0 ? map(item.rain, 0, 10, 50, 250) : 30;
        rSize = constrain(rSize, 20, 400);
        
        // 顏色設定：使用鮮豔且具警示感的配色
        let circleColor;
        if (item.rain === 0) {
          circleColor = color(0, 255, 200, 180); // 亮眼的螢光青色 (無雨)
        } else if (item.rain <= 2) {
          circleColor = color(255, 255, 0, 200); // 黃色 (輕微降雨)
        } else if (item.rain <= 5) {
          circleColor = color(255, 165, 0, 220); // 橘色 (中度降雨)
        } else if (item.rain <= 10) {
          circleColor = color(255, 69, 0, 230); // 橘紅色 (大雨)
        } else {
          circleColor = color(200, 0, 255, 240); // 紫色 (極端降雨)
        }
        
        fill(circleColor);
        stroke(255);
        strokeWeight(3.5); // 再度加粗白色外框，讓圓圈與地圖背景完全分離
        ellipse(px, py, rSize);

        // 互動檢查：滑鼠是否在圓圈內
        if (dist(mouseX, mouseY, px, py) < rSize / 2 + 5) {
          hoverItem = {
            name: item.stationName,
            rain: item.rain,
            x: px,
            y: py
          };
        }
      }
    }

    // 計算全市平均雨量
    let avgRain = dataArray.length > 0 ? totalRainSum / dataArray.length : 0;

    // 檢查是否有行政區被滑鼠滑過 (用於儀表板互動)
    let hoveredDistrict = null;
    let isHoveringAvg = false;
    let panelW = 280;
    let panelX = width - panelW - 20;
    let startY = 70; // panelY(20) + 50
    let rowH = 35;
    let sortedD = Object.keys(districtStats).sort();
    if (mouseX > panelX + 10 && mouseX < panelX + panelW - 10) {
      let idx = Math.floor((mouseY - startY) / rowH);
      if (idx >= 0 && idx < sortedD.length) hoveredDistrict = sortedD[idx];

      // 檢查底部平均值區塊是否被懸停
      let barY = height - 100;
      if (mouseY > barY - 5 && mouseY < barY + 55) isHoveringAvg = true;
    }

    // 2. 繪製右側儀表板面板
    drawDashboard(districtStats, avgRain, hoveredDistrict, isHoveringAvg);

    // 最後才繪製 Tooltip，確保它顯示在圓圈最上層
    if (hoverItem) {
      drawTooltip(hoverItem.name, hoverItem.rain);
    }
  } else {
    fill(255, 0, 0);
    textAlign(CENTER);
    text("正在讀取資料或代理伺服器連線中...", width / 2, height / 2);
  }
}

// 處理儀表板點擊事件
function mousePressed() {
  if (!rainData) return;
  
  let panelW = 280;
  let panelX = width - panelW - 20;
  let panelY = 20;
  let startY = panelY + 50;
  let rowH = 35;

  let dataArray = rainData.data || rainData;
  let districtsSet = new Set();
  for (let item of dataArray) districtsSet.add(stationToDistrict[item.stationName] || "其他");
  let sortedDistricts = Array.from(districtsSet).sort();

  // 檢查是否點擊在台北市總平均區塊 (回到全區檢視)
  let barY = height - 100;
  if (mouseX > panelX + 10 && mouseX < panelX + panelW - 10 && mouseY > barY - 5 && mouseY < barY + 55) {
    myMap.map.flyTo([options.lat, options.lng], options.zoom);
    return;
  }

  // 檢查是否點擊在行政區列表行內
  if (mouseX > panelX + 10 && mouseX < panelX + panelW - 10) {
    let index = Math.floor((mouseY - startY) / rowH);
    if (index >= 0 && index < sortedDistricts.length) {
      let center = districtCenters[sortedDistricts[index]];
      if (center) myMap.map.flyTo([center.lat, center.lon], 14);
    }
  }
}

function drawTooltip(name, rain) {
  let txt = `測站: ${name}\n雨量: ${rain.toFixed(1)} mm`;
  let boxW = textWidth("測站: " + name) + 30;
  fill(0, 200);
  noStroke();
  rect(mouseX + 15, mouseY + 15, boxW, 50, 5);
  fill(255);
  textAlign(LEFT, TOP);
  text(txt, mouseX + 25, mouseY + 22);
}

function drawDashboard(stats, avgRain, hoveredDistrict, isHoveringAvg) {
  let panelW = 280;
  let panelX = width - panelW - 20;
  let panelY = 20;
  
  // 背景框
  fill(30, 30, 30, 200);
  noStroke();
  rect(panelX, panelY, panelW, height - 40, 10);
  
  // 面板標題
  fill(255, 200, 0);
  textSize(18);
  textStyle(BOLD);
  textAlign(LEFT, TOP);
  text("各區雨量統計摘要", panelX + 15, panelY + 15);
  
  // 繪製各區數據列表
  let startY = panelY + 50;
  let rowH = 35;
  let districts = Object.keys(stats).sort();
  
  textSize(14);
  textStyle(NORMAL);
  
  for (let i = 0; i < districts.length; i++) {
    let d = districts[i];
    let curY = startY + i * rowH;
    
    // 區分條色塊與懸停高亮
    if (d === hoveredDistrict) {
      fill(255, 255, 255, 80); // 懸停高亮
      cursor(HAND);
    } else if (stats[d].total > 0) {
      fill(255, 100, 0, 40); // 有雨區背景
    } else {
      noFill();
    }

    if (d === hoveredDistrict || stats[d].total > 0) {
      rect(panelX + 10, curY - 5, panelW - 20, rowH - 5, 5);
    }
    
    // 文字資訊
    fill(255);
    textAlign(LEFT, CENTER);
    text(d, panelX + 20, curY + 10);
    
    textAlign(RIGHT, CENTER);
    let rainSum = stats[d].total.toFixed(1);
    fill(stats[d].total > 0 ? color(255, 200, 0) : 180);
    text(`${rainSum} mm (${stats[d].stations.length}站)`, panelX + panelW - 20, curY + 10);

    // 懸停時在左側顯示該區內所有測站的個別資料
    if (d === hoveredDistrict) {
      drawDistrictDetail(panelX - 210, curY, stats[d].stations);
    }
  }

  // 底部總平均雨量進度條
  let barY = height - 100;

  // 全市平均區塊懸停高亮
  if (isHoveringAvg) {
    fill(255, 255, 255, 80);
    rect(panelX + 10, barY - 5, panelW - 20, 55, 5);
    cursor(HAND);
  }

  fill(255, 200, 0);
  textStyle(BOLD);
  textAlign(LEFT, TOP);
  text("台北市總平均雨量", panelX + 15, barY);
  
  let barW = panelW - 30;
  let barH = 12;
  let progress = map(avgRain, 0, 10, 0, barW); // 假設 10mm 為視覺滿載
  progress = constrain(progress, 0, barW);
  
  noStroke();
  fill(60, 200);
  rect(panelX + 15, barY + 25, barW, barH, 6); // 背景槽
  fill(0, 255, 200);
  rect(panelX + 15, barY + 25, progress, barH, 6); // 進度條
  
  fill(255);
  textStyle(NORMAL);
  textAlign(RIGHT, TOP);
  text(avgRain.toFixed(2) + " mm", panelX + panelW - 15, barY);
}

// 繪製行政區內測站詳細清單
function drawDistrictDetail(x, y, stations) {
  let w = 200;
  let h = stations.length * 22 + 20;
  fill(20, 20, 20, 240);
  rect(x, y, w, h, 8);
  fill(255);
  textSize(12);
  textAlign(LEFT, TOP);
  for (let i = 0; i < stations.length; i++) {
    let s = stations[i];
    text(`${s.stationName}: ${s.rain.toFixed(1)} mm`, x + 10, y + 10 + i * 22);
  }
}

function drawRainAnimation() {
  stroke(100, 150, 255, 150); // 半透明藍色
  for (let drop of rainDrops) {
    // 雨量越大，雨滴越粗
    let weight = map(maxRain, 0, 50, 1, 4);
    strokeWeight(weight);
    line(drop.x, drop.y, drop.x, drop.y + drop.len);
    
    drop.y += drop.speed;
    if (drop.y > height) {
      drop.y = random(-100, 0);
      drop.x = random(width);
    }
  }
}

function drawSunAnimation() {
  push();
  // 畫在右上角
  translate(width - 80, 80);
  noStroke();
  
  // 繪製光暈 (隨時間縮放)
  let pulse = sin(frameCount * 0.05) * 10;
  fill(255, 200, 0, 50);
  ellipse(0, 0, 120 + pulse);
  
  // 太陽本體
  fill(255, 220, 0);
  ellipse(0, 0, 70);
  pop();
}