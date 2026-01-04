import * as d3 from "d3";
import moviesData from './movies_data.json';

// ==========================================
// 1. 资源导入区 (在这里管理所有图片！)
// ==========================================

// --- A. 主界面三大背景图 ---
// ⚠️ 注意：只要您有本地图片，就必须在这里 import，否则打包后找不到！
import bgLastEmperor from './image/modaihuangdi.png';
import heike from './image/heike.jpg'; 
import aiyue from './image/aiyue.jpg';// 替换了原来的 HTML data-bg
// 如果您有黑客帝国的本地图，请把下面这行解开注释，并替换 URL
// import bgMatrix from './image/matrix_bg.png'; 
// import bgLaLaLand from './image/lalaland_bg.png';

// --- B. 历史事件小图 ---
import imgWenge from './image/wenge.png';
import imgDengji from './image/dengji.png';
import imgDahun from './image/dahun.png';
import weiman from './image/weiman.png';
import zhuchu from './image/zhuchu.png';

// ==========================================
// 2. 全局配置
// ==========================================
let isDetailMode = false; // 全局开关

// 🌍 主界面背景图配置 (Key 必须对应 HTML 里的 id)
const bgConfig = {
  "movie-last-emperor": bgLastEmperor, // ✅ 使用本地导入的变量
  
  "movie-matrix": heike, // 🌐 还是网络图，以后有了本地图，改成上面的变量即可
  
  "movie-lalaland":aiyue
};

// 🏛️ 《末代皇帝》历史节点配置
const lastEmperorEvents = [
  { seconds: 18.5 * 60, year: "1908", title: "登基", img: imgDengji },
  { seconds: 90 * 60,   year: "1922", title: "大婚", img: imgDahun },
  { seconds: 124 * 60,  year: "1924", title: "逐出紫禁城", img: zhuchu },
  { seconds: 142 * 60,  year: "1934", title: "伪满", img: weiman },
  { seconds: 205 * 60,  year: "1967", title: "文革", img: imgWenge }
];

// ==========================================
// 3. 核心图表类
// ==========================================
class MovieBarcodeChart {
  constructor(containerId, data) {
    this.containerId = containerId;
    this.data = data;
    this.container = d3.select(containerId);
    this.init();
  }

  init() {
    const wrapper = this.container.select(".chart-container");
    wrapper.selectAll("*").remove();

    this.canvas = wrapper.append("canvas").style("width", "100%").style("height", "100%");
    this.ctx = this.canvas.node().getContext("2d");

    this.observer = new ResizeObserver(entries => {
      for (let entry of entries) {
        this.width = entry.contentRect.width;
        this.height = entry.contentRect.height;
        if (this.width > 0) requestAnimationFrame(() => this.draw());
      }
    });
    this.observer.observe(wrapper.node());

    if (this.containerId === "#movie-last-emperor") {
      this.canvas.on("mousemove", (event) => this.handleMouseMove(event));
      this.canvas.on("mouseleave", () => this.hideCard());
    }
  }

  draw() {
    if (!this.width || !this.height) return;
    const dpr = window.devicePixelRatio || 1;
    this.canvas.attr("width", this.width * dpr).attr("height", this.height * dpr);
    this.ctx.scale(dpr, dpr);
    this.ctx.clearRect(0, 0, this.width, this.height);

    const count = this.data.length;
    const barWidth = this.width / count;
    for (let i = 0; i < count; i++) {
      this.ctx.fillStyle = this.data[i].color;
      this.ctx.fillRect(i * barWidth, 0, barWidth + 0.5, this.height);
    }

    if (isDetailMode && this.containerId === "#movie-last-emperor") {
      this.drawMarkers();
    }
  }

  drawMarkers() {
    const ctx = this.ctx;
    const totalSeconds = this.data.length > 0 ? this.data[this.data.length - 1].seconds : 1;

    lastEmperorEvents.forEach(evt => {
      const x = (evt.seconds / totalSeconds) * this.width;
      ctx.fillStyle = "#d4af37";
      ctx.shadowBlur = 5;
      ctx.shadowColor = "rgba(0,0,0,0.8)";
      ctx.beginPath();
      ctx.moveTo(x - 8, 0);
      ctx.lineTo(x + 8, 0);
      ctx.lineTo(x, 12);
      ctx.fill();

      ctx.strokeStyle = "rgba(212, 175, 55, 0.4)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x, this.height);
      ctx.stroke();
      ctx.setLineDash([]);
    });
  }

  handleMouseMove(event) {
    if (!isDetailMode) return;
    const [mouseX] = d3.pointer(event);
    const totalSeconds = this.data[this.data.length - 1].seconds;
    const currentSeconds = (mouseX / this.width) * totalSeconds;
    const match = lastEmperorEvents.find(e => Math.abs(e.seconds - currentSeconds) < 180);

    if (match) {
      const targetX = (match.seconds / totalSeconds) * this.width;
      this.showCard(match, targetX);
    } else {
      this.hideCard();
    }
  }

  showCard(eventData, xPos) {
    const card = d3.select("#history-card");
    const img = d3.select("#card-img");
    const year = d3.select("#card-year");
    const title = d3.select("#card-title");
    const stem = d3.select(".bookmark-stem");

    img.attr("src", eventData.img);
    year.text(eventData.year);
    title.text(eventData.title);

    const cardWidth = 360; 
    const screenWidth = window.innerWidth; 
    const safeMargin = 20; 

    let finalLeft = xPos;
    let stemOffset = 0; 

    if (xPos + cardWidth / 2 > screenWidth - safeMargin) {
      const overflow = (xPos + cardWidth / 2) - (screenWidth - safeMargin);
      finalLeft = xPos - overflow;
      stemOffset = overflow; 
    } else if (xPos - cardWidth / 2 < safeMargin) {
      const underflow = safeMargin - (xPos - cardWidth / 2);
      finalLeft = xPos + underflow;
      stemOffset = -underflow;
    }

    card.style("left", finalLeft + "px");
    stem.style("transform", `translateX(${stemOffset}px)`);

    card.classed("hidden", false);
    setTimeout(() => { card.classed("active", true); }, 10);
  }

  hideCard() {
    const card = d3.select("#history-card");
    card.classed("active", false);
    setTimeout(() => {
        if (!card.classed("active")) card.classed("hidden", true);
    }, 300);
  }
}

// ==========================================
// 4. 饱和度曲线图表
// ==========================================
function drawSaturationChart(data) {
  const container = d3.select("#saturation-chart");
  container.selectAll("*").remove(); 
  const rect = container.node().getBoundingClientRect();
  const width = rect.width || container.node().parentNode.getBoundingClientRect().width;
  const height = rect.height;
  
  if (!width || !height) return;

  const svg = container.append("svg")
    .attr("width", width)
    .attr("height", height)
    .style("overflow", "visible");

  const x = d3.scaleLinear().domain([0, d3.max(data, d => d.seconds)]).range([0, width]);
  const y = d3.scaleLinear().domain([0, 1]).range([height - 10, 10]); 

  const area = d3.area().x(d => x(d.seconds)).y0(height).y1(d => y(d.saturation)).curve(d3.curveBasis); 
  const line = d3.line().x(d => x(d.seconds)).y(d => y(d.saturation)).curve(d3.curveBasis);

  const defs = svg.append("defs");
  const gradient = defs.append("linearGradient")
    .attr("id", "sat-gradient")
    .attr("x1", "0%").attr("y1", "0%").attr("x2", "0%").attr("y2", "100%");
  
  gradient.append("stop").attr("offset", "0%").attr("stop-color", "#fff").attr("stop-opacity", 0.3);
  gradient.append("stop").attr("offset", "100%").attr("stop-color", "#fff").attr("stop-opacity", 0);

  svg.append("path").datum(data).attr("fill", "url(#sat-gradient)").attr("d", area).style("opacity", 0).transition().duration(1000).style("opacity", 1);
  svg.append("path").datum(data).attr("fill", "none").attr("stroke", "#fff").attr("stroke-width", 2).attr("d", line).style("opacity", 0).transition().duration(1000).delay(200).style("opacity", 1);
}

// ==========================================
// 5. 主流程交互
// ==========================================
async function main() {
  const chartInstances = {}; 

  setTimeout(() => {
    chartInstances.le = new MovieBarcodeChart("#movie-last-emperor", moviesData.last_emperor);
    chartInstances.matrix = new MovieBarcodeChart("#movie-matrix", moviesData.matrix);
    chartInstances.lala = new MovieBarcodeChart("#movie-lalaland", moviesData.lalaland);
  }, 100);

  const bgLayer = document.querySelector("#bg-layer");
  const strip = document.querySelector(".spectrum-strip");
  const segments = document.querySelectorAll(".movie-segment");
  const detailUI = document.querySelector("#detail-ui");
  const backBtn = document.querySelector("#btn-back");
  const infoHeader = document.querySelector("#info-display");
  const topBranding = document.querySelector(".top-branding");
  const titleEl = document.querySelector("#movie-title");
  const themeEl = document.querySelector("#movie-theme");
  const yearEl = document.querySelector("#movie-year");
  const defaultTitle = titleEl.textContent;
  const defaultTheme = themeEl.textContent;
  const defaultYear = yearEl.textContent;

  // A. 悬停交互 (核心修改点：改用 JS 配置读取图片)
  segments.forEach(segment => {
    segment.addEventListener("mouseenter", () => {
      if (isDetailMode) return;
      
      // ❌ 不要再用这个了： const bgUrl = segment.getAttribute("data-bg");
      
      // ✅ 改用这个：从我们顶部的配置里读
      const bgImage = bgConfig[segment.id]; 
      
      if (bgImage) {
        bgLayer.style.backgroundImage = `url('${bgImage}')`;
      }
      
      titleEl.textContent = segment.getAttribute("data-title");
      themeEl.textContent = segment.getAttribute("data-theme");
      yearEl.textContent = segment.getAttribute("data-year");
    });

    segment.addEventListener("click", () => {
      if (isDetailMode) return;
      isDetailMode = true;
      strip.classList.add("mode-detail");
      segment.classList.add("active");
      infoHeader.classList.add("mode-detail-header");
      topBranding.classList.add("hidden");
      Object.values(chartInstances).forEach(chart => chart.draw());

      setTimeout(() => {
        detailUI.classList.remove("hidden");
        const id = segment.id; 
        let dataKey = "";
        if (id.includes("matrix")) dataKey = "matrix";
        else if (id.includes("lalaland")) dataKey = "lalaland";
        else dataKey = "last_emperor";
        
        if (moviesData[dataKey]) {
            drawSaturationChart(moviesData[dataKey]);
        }
      }, 600);
    });
  });

  strip.addEventListener("mouseleave", () => {
    if (isDetailMode) return;
    titleEl.textContent = defaultTitle;
    themeEl.textContent = defaultTheme;
    yearEl.textContent = defaultYear;
    bgLayer.style.backgroundImage = "";
  });

  backBtn.addEventListener("click", () => {
    isDetailMode = false;
    detailUI.classList.add("hidden");
    const card = d3.select("#history-card");
    card.classed("active", false);
    card.classed("hidden", true);
    strip.classList.remove("mode-detail");
    segments.forEach(s => s.classList.remove("active"));
    infoHeader.classList.remove("mode-detail-header");
    topBranding.classList.remove("hidden");
    bgLayer.style.backgroundImage = "";
    Object.values(chartInstances).forEach(chart => chart.draw());
  });
}

main();