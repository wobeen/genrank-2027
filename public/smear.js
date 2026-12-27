// 쓰는 동안 손날이 놓이는 자리를 펜 끝 옆에 두고, 그 자리에 있는 잉크를 끌고 간다.
// 왼손이면 손날이 펜 왼쪽(방금 쓴 글자 위), 오른손이면 펜 오른쪽(빈 종이)에 온다.
export const PALM = { near: 26, far: 96, up: 26, down: 54 };

export function palmBox({ x, y }, hand) {
  const left = hand === 'left' ? x - PALM.far : x + PALM.near;
  return { x: left, y: y - PALM.up, w: PALM.far - PALM.near, h: PALM.up + PALM.down };
}

export function createSmear(ctx, { width, height, hand }) {
  let last = null;
  const canvas = ctx.canvas;

  function clear() {
    ctx.clearRect(0, 0, width(), height());
    last = null;
  }

  function drag(from, to) {
    const box = palmBox(from, hand());
    const x = Math.max(0, box.x); const y = Math.max(0, box.y);
    const w = Math.min(width(), box.x + box.w) - x; const h = Math.min(height(), box.y + box.h) - y;
    if (w <= 1 || h <= 1) return;
    const ratio = canvas.width / width();
    const dx = to.x - from.x; const dy = to.y - from.y;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalAlpha = Math.min(0.12, Math.hypot(dx, dy) * 0.018);
    ctx.drawImage(canvas, x * ratio, y * ratio, w * ratio, h * ratio, x + dx, y + dy * 0.4, w, h);
    ctx.restore();
  }

  return {
    clear,
    start(p) { last = p; },
    move(p) {
      if (!last) return;
      drag(last, p);
      ctx.strokeStyle = '#1b2a6b'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      last = p;
    },
    end() { last = null; },
  };
}
