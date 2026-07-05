// usePatternData —— 静态数据源
// 本阶段写死 ColorMap 并生成一套示例 PatternData。
// 后续接入 AI 图片解析时，只需替换本模块的输出，其余渲染/交互逻辑不变。

// 色号定义表：code -> { code, name, hex }
export const colorMap = {
  A01: { code: 'A01', name: '黑', hex: '#1a1a1a' },
  A02: { code: 'A02', name: '白', hex: '#f5f5f5' },
  A03: { code: 'A03', name: '大红', hex: '#e60012' },
  A04: { code: 'A04', name: '橙', hex: '#f39800' },
  A05: { code: 'A05', name: '柠黄', hex: '#ffd400' },
  A06: { code: 'A06', name: '草绿', hex: '#22ac38' },
  A07: { code: 'A07', name: '天蓝', hex: '#00a0e9' },
  A08: { code: 'A08', name: '深蓝', hex: '#1d2088' },
  A09: { code: 'A09', name: '紫', hex: '#920783' },
  A10: { code: 'A10', name: '粉', hex: '#f5a3c7' },
  A11: { code: 'A11', name: '棕', hex: '#8b5a2b' },
  A12: { code: 'A12', name: '灰', hex: '#888c8f' },
};

// 生成一张示例图纸：以简单的几何 / 渐变 / 噪声组合，保证有明显的分色块，方便验证高亮。
// 返回 PatternData: { width, height, cells: string[][] }
export function createPatternData(width = 48, height = 48) {
  const codes = Object.keys(colorMap);
  const cells = [];

  const cx = (width - 1) / 2;
  const cy = (height - 1) / 2;
  const maxR = Math.sqrt(cx * cx + cy * cy);

  for (let r = 0; r < height; r++) {
    const rowArr = [];
    for (let c = 0; c < width; c++) {
      const dx = c - cx;
      const dy = r - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // 同心环 + 斜向条纹 + 边框，组合出多个色块区域
      let idx;
      if (r === 0 || c === 0 || r === height - 1 || c === width - 1) {
        idx = 0; // 边框黑
      } else {
        const ring = Math.floor((dist / maxR) * 6); // 0..6 同心环
        const stripe = Math.floor((c + r) / 6) % 3; // 斜向条纹微扰
        idx = (ring * 2 + stripe + 1) % codes.length;
      }
      rowArr.push(codes[idx]);
    }
    cells.push(rowArr);
  }

  return { width, height, cells };
}

// 统计图纸中每个色号出现的格子数，供图例展示
export function countColors(pattern) {
  const counts = {};
  for (let r = 0; r < pattern.height; r++) {
    for (let c = 0; c < pattern.width; c++) {
      const code = pattern.cells[r][c];
      counts[code] = (counts[code] || 0) + 1;
    }
  }
  return counts;
}
