// imageToPattern —— 将「已像素化的规则网格」拼豆图纸解析为内部矩阵
//
// 适用范围（第一版）：颜色块排列整齐、格子边界清晰的规则网格图。
// 不处理：拍照 / 倾斜 / 透视 / 阴影 / 复杂背景。
//
// 输出与 usePatternData 完全一致：{ pattern: {width,height,cells}, colorMap }
// 因此 Renderer / 图例 / 高亮 / 点击 等既有逻辑无需改动。

const MAX_CELLS_PER_SIDE = 240; // 单边格子上限，超出则按整数倍降采样
const MAX_PALETTE = 128;        // 色板上限
const COLOR_MERGE_DIST = 26;    // 颜色合并阈值（RGB 欧氏距离）

// 解析入口：接收 File / Blob，返回 Promise<{ pattern, colorMap }>
// 失败时 reject(Error(可读提示))
export async function imageToPattern(file) {
  if (!file) throw new Error('未选择文件');
  const type = (file.type || '').toLowerCase();
  const nameOk = /\.(png|jpe?g)$/i.test(file.name || '');
  const typeOk = type === 'image/png' || type === 'image/jpeg' || type === 'image/jpg';
  if (!typeOk && !nameOk) {
    throw new Error('仅支持 PNG / JPG 格式的图片');
  }

  const bitmap = await loadBitmap(file);
  try {
    return buildPattern(bitmap);
  } finally {
    if (bitmap.close) bitmap.close();
  }
}

async function loadBitmap(file) {
  // 优先用 createImageBitmap；不支持则回退 Image 元素
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file);
    } catch (_) { /* 回退 */ }
  }
  return await new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片无法读取，可能已损坏')); };
    img.src = url;
  });
}

function buildPattern(bitmap) {
  const w = bitmap.width;
  const h = bitmap.height;
  if (!w || !h) throw new Error('图片尺寸无效');
  if (w < 4 || h < 4) throw new Error('图片太小，无法识别网格');

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(bitmap, 0, 0);

  let img;
  try {
    img = ctx.getImageData(0, 0, w, h);
  } catch (_) {
    throw new Error('无法读取图片像素数据');
  }
  const data = img.data;

  // 1. 计算列/行方向的边缘强度信号
  const colEdge = edgeSignalX(data, w, h);
  const rowEdge = edgeSignalY(data, w, h);

  // 2. 由边缘间隔推断格子间距（像素/格）
  const pitchX = detectPitch(colEdge, w);
  const pitchY = detectPitch(rowEdge, h);
  if (!pitchX || !pitchY) {
    throw new Error('未能识别规则网格，请确认图片为像素化拼豆图纸');
  }

  let cols = Math.max(1, Math.round(w / pitchX));
  let rows = Math.max(1, Math.round(h / pitchY));

  // 3. 尺寸约束：超上限则整数倍降采样
  const stepX = cols > MAX_CELLS_PER_SIDE ? Math.ceil(cols / MAX_CELLS_PER_SIDE) : 1;
  const stepY = rows > MAX_CELLS_PER_SIDE ? Math.ceil(rows / MAX_CELLS_PER_SIDE) : 1;
  const outCols = Math.ceil(cols / stepX);
  const outRows = Math.ceil(rows / stepY);
  if (outCols < 1 || outRows < 1) {
    throw new Error('识别出的网格尺寸异常');
  }

  // 4. 采样每个格子中心区域颜色，并量化为色板
  const palette = [];            // { r,g,b, code, hex, count }
  const cells = [];
  for (let r = 0; r < outRows; r++) {
    const srcR = Math.min(rows - 1, r * stepY);
    const rowArr = [];
    for (let c = 0; c < outCols; c++) {
      const srcC = Math.min(cols - 1, c * stepX);
      const rgb = sampleCell(data, w, h, srcC, srcR, pitchX, pitchY);
      const entry = quantize(palette, rgb);
      entry.count++;
      rowArr.push(entry.code);
    }
    cells.push(rowArr);
  }

  if (palette.length === 0) {
    throw new Error('未能从图片提取到颜色');
  }

  // 5. 组装 colorMap
  const colorMap = {};
  palette.forEach((p) => {
    colorMap[p.code] = { code: p.code, name: p.hex.toUpperCase(), hex: p.hex };
  });

  return {
    pattern: { width: outCols, height: outRows, cells },
    colorMap,
    meta: { srcWidth: w, srcHeight: h, pitchX, pitchY, colors: palette.length },
  };
}

// ---- 边缘信号 ----

function edgeSignalX(data, w, h) {
  const sig = new Float64Array(w);
  const rowStep = Math.max(1, Math.floor(h / 200)); // 抽样部分行即可，降计算量
  for (let x = 1; x < w; x++) {
    let sum = 0, n = 0;
    for (let y = 0; y < h; y += rowStep) {
      const i = (y * w + x) * 4;
      const j = (y * w + (x - 1)) * 4;
      sum += Math.abs(data[i] - data[j]) + Math.abs(data[i + 1] - data[j + 1]) + Math.abs(data[i + 2] - data[j + 2]);
      n++;
    }
    sig[x] = n ? sum / n : 0;
  }
  return sig;
}

function edgeSignalY(data, w, h) {
  const sig = new Float64Array(h);
  const colStep = Math.max(1, Math.floor(w / 200));
  for (let y = 1; y < h; y++) {
    let sum = 0, n = 0;
    for (let x = 0; x < w; x += colStep) {
      const i = (y * w + x) * 4;
      const j = ((y - 1) * w + x) * 4;
      sum += Math.abs(data[i] - data[j]) + Math.abs(data[i + 1] - data[j + 1]) + Math.abs(data[i + 2] - data[j + 2]);
      n++;
    }
    sig[y] = n ? sum / n : 0;
  }
  return sig;
}

// 由边缘峰值间隔推断格子间距：取相邻峰间隔的众数
function detectPitch(sig, len) {
  const maxV = Math.max(...sig);
  if (maxV <= 0) return len; // 全图纯色：视为 1 格
  const thr = maxV * 0.35;

  // 峰值检测（局部极大且高于阈值）
  const peaks = [];
  for (let i = 1; i < len - 1; i++) {
    if (sig[i] >= thr && sig[i] >= sig[i - 1] && sig[i] >= sig[i + 1]) {
      if (peaks.length && i - peaks[peaks.length - 1] < 2) continue; // 合并相邻
      peaks.push(i);
    }
  }
  if (peaks.length < 2) return len; // 边缘太少，视为单格或纯色

  // 相邻峰间隔直方图，取众数
  const hist = new Map();
  for (let i = 1; i < peaks.length; i++) {
    const gap = peaks[i] - peaks[i - 1];
    if (gap < 2) continue;
    hist.set(gap, (hist.get(gap) || 0) + 1);
  }
  if (hist.size === 0) return len;

  let bestGap = 0, bestCount = 0;
  for (const [gap, count] of hist) {
    if (count > bestCount || (count === bestCount && gap < bestGap)) {
      bestGap = gap; bestCount = count;
    }
  }
  return bestGap || len;
}

// 采样单个格子中心区域的平均颜色
function sampleCell(data, w, h, gx, gy, pitchX, pitchY) {
  const x0 = Math.round(gx * pitchX);
  const y0 = Math.round(gy * pitchY);
  const cx = Math.min(w - 1, Math.floor(x0 + pitchX / 2));
  const cy = Math.min(h - 1, Math.floor(y0 + pitchY / 2));
  // 取中心 3x3 邻域平均，抗单点噪声
  let r = 0, g = 0, b = 0, n = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const px = Math.min(w - 1, Math.max(0, cx + dx));
      const py = Math.min(h - 1, Math.max(0, cy + dy));
      const i = (py * w + px) * 4;
      r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
    }
  }
  return { r: Math.round(r / n), g: Math.round(g / n), b: Math.round(b / n) };
}

// 将颜色量化到色板：命中相近色则复用，否则新建
function quantize(palette, rgb) {
  let best = null, bestD = Infinity;
  for (const p of palette) {
    const d = (p.r - rgb.r) ** 2 + (p.g - rgb.g) ** 2 + (p.b - rgb.b) ** 2;
    if (d < bestD) { bestD = d; best = p; }
  }
  if (best && bestD <= COLOR_MERGE_DIST * COLOR_MERGE_DIST) {
    return best;
  }
  if (palette.length >= MAX_PALETTE && best) {
    return best; // 超上限则并入最近色
  }
  const code = 'C' + String(palette.length + 1).padStart(2, '0');
  const entry = { r: rgb.r, g: rgb.g, b: rgb.b, code, hex: rgbToHex(rgb.r, rgb.g, rgb.b), count: 0 };
  palette.push(entry);
  return entry;
}

function rgbToHex(r, g, b) {
  const c = (v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}
