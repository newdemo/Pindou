// main.js —— 组装入口
// 负责将数据/渲染/视图/手势/UI 各模块串起来，并处理 DOM 层的图例与弹窗。
// 支持两种数据来源：内置示例数据、或上传的已像素化图纸（运行时解析为矩阵）。

import { colorMap as demoColorMap, createPatternData, countColors } from './usePatternData.js';
import { imageToPattern } from './imageToPattern.js';
import { Viewport } from './Viewport.js';
import { Renderer } from './Renderer.js';
import { PointerController } from './PointerController.js';

const stage = document.getElementById('stage');
const canvas = document.getElementById('patternCanvas');
const legendEl = document.getElementById('legend');
const cellInfoEl = document.getElementById('cellInfo');
const statusEl = document.getElementById('status');
const fileInput = document.getElementById('fileInput');
const btnUpload = document.getElementById('btnUpload');
const btnReset = document.getElementById('btnReset');
const btnClear = document.getElementById('btnClear');

// 当前数据（可被上传替换）
let pattern = createPatternData(48, 48);
let colorMap = demoColorMap;
let counts = countColors(pattern);
let selectedCode = null;

// 视图 + 渲染（实例复用，仅替换其内部数据）
const viewport = new Viewport(pattern);
const renderer = new Renderer(canvas, pattern, colorMap, viewport);

// 手势（绑定一次，随视图内部数据变化自动生效）
new PointerController(canvas, viewport, {
  onChange: () => {
    hideCellInfo();
    renderer.scheduleRender();
  },
  onTap: (x, y) => {
    const cell = viewport.screenToCell(x, y);
    if (cell) showCellInfo(cell, x, y);
    else hideCellInfo();
  },
});

function resize() {
  renderer.resize(stage.clientWidth, stage.clientHeight);
}

function fitAndRender() {
  viewport.fit(stage.clientWidth, stage.clientHeight);
  renderer.scheduleRender();
}

// 用新数据替换当前图纸（内置或上传解析结果通用）
function applyData(nextPattern, nextColorMap) {
  pattern = nextPattern;
  colorMap = nextColorMap;
  counts = countColors(pattern);
  selectedCode = null;

  viewport.setPattern(pattern);
  renderer.setData(pattern, colorMap);
  buildLegend();
  hideCellInfo();
  fitAndRender();
}

// ---- 图例 ----
function buildLegend() {
  legendEl.innerHTML = '';
  Object.values(colorMap).forEach((def) => {
    const item = document.createElement('div');
    item.className = 'legend-item';
    item.dataset.code = def.code;
    item.innerHTML = `
      <span class="dot" style="background:${def.hex}"></span>
      <span>${def.code} ${def.name}</span>
      <span class="count">×${counts[def.code] || 0}</span>
    `;
    item.addEventListener('click', () => toggleHighlight(def.code));
    legendEl.appendChild(item);
  });
}

function toggleHighlight(code) {
  selectedCode = selectedCode === code ? null : code;
  renderer.setSelected(selectedCode);
  hideCellInfo();
  [...legendEl.children].forEach((el) => {
    el.classList.toggle('active', el.dataset.code === selectedCode);
  });
}

// ---- 格子信息弹窗 ----
function showCellInfo(cell, screenX, screenY) {
  const code = pattern.cells[cell.row][cell.col];
  const def = colorMap[code];
  if (!def) return;
  cellInfoEl.innerHTML = `
    <div class="code"><span class="swatch" style="background:${def.hex}"></span>${def.code} · ${def.name}</div>
    <div class="row">坐标：第 ${cell.row + 1} 行，第 ${cell.col + 1} 列</div>
    <div class="row">色值：${def.hex}</div>
  `;
  cellInfoEl.style.display = 'block';

  const pad = 12;
  const bw = cellInfoEl.offsetWidth;
  const bh = cellInfoEl.offsetHeight;
  let left = screenX + pad;
  let top = screenY + pad;
  if (left + bw > stage.clientWidth) left = screenX - bw - pad;
  if (top + bh > stage.clientHeight) top = screenY - bh - pad;
  cellInfoEl.style.left = Math.max(0, left) + 'px';
  cellInfoEl.style.top = Math.max(0, top) + 'px';
}

function hideCellInfo() {
  cellInfoEl.style.display = 'none';
}

// ---- 状态提示 ----
let statusTimer = 0;
function showStatus(text, kind = 'info', autoHide = 0) {
  clearTimeout(statusTimer);
  statusEl.textContent = text;
  statusEl.className = kind;
  if (autoHide > 0) {
    statusTimer = setTimeout(() => { statusEl.className = ''; }, autoHide);
  }
}

// ---- 上传流程 ----
btnUpload.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  fileInput.value = ''; // 允许重复上传同一文件
  if (!file) return;

  showStatus('正在解析图纸…', 'info');
  try {
    const { pattern: p, colorMap: cm, meta } = await imageToPattern(file);
    applyData(p, cm);
    showStatus(
      `解析成功：${p.width}×${p.height} 格，${meta.colors} 种颜色`,
      'success',
      2600,
    );
  } catch (err) {
    console.warn('图纸解析失败：', err);
    showStatus(err && err.message ? err.message : '图片解析失败，请更换图片重试', 'error', 4200);
  }
});

// ---- 工具按钮 ----
btnReset.addEventListener('click', () => {
  hideCellInfo();
  fitAndRender();
});
btnClear.addEventListener('click', () => {
  if (selectedCode) toggleHighlight(selectedCode);
});

// ---- 启动 ----
buildLegend();
resize();
fitAndRender();

let resizeTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    resize();
    viewport.clampToBounds(stage.clientWidth, stage.clientHeight);
    renderer.scheduleRender();
  }, 100);
});
