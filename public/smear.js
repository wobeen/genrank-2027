// 쓰는 동안 손날이 놓이는 자리를 펜 끝 옆에 두고, 그 자리에 있는 잉크를 끌고 간다. 손날은 옆으로만 밀리지 않고 조금씩 내려앉아서 가로획도 아래로 번진다.
// 왼손이면 손날이 펜 왼쪽(방금 쓴 글자 위), 오른손이면 펜 오른쪽(빈 종이)에 온다.
export const PALM = { near: 26, far: 96, up: 26, down: 54 };

export function palmBox({ x, y }, hand) {
  const left = hand === 'left' ? x - PALM.far : x + PALM.near;
  return { x: left, y: y - PALM.up, w: PALM.far - PALM.near, h: PALM.up + PALM.down };
}

export function createSmear(ctx, { width, height, hand }) {
  let last = null;
  let palm = null; // 손날은 획마다 흔들리지 않고 글줄을 따라 천천히 옮겨 간다
  const canvas = ctx.canvas;

  function clear() {
    ctx.clearRect(0, 0, width(), height());
    last = null; palm = null;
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
    const move = Math.hypot(dx, dy);
    ctx.globalAlpha = Math.min(0.16, move * 0.04);
    ctx.drawImage(canvas, x * ratio, y * ratio, w * ratio, h * ratio, x + dx, y + dy * 0.4 + move * 0.45, w, h);
    ctx.restore();
  }

  return {
    clear,
    get palm() { return palm; },
    start(p) {
      last = p;
      // 바로 옆에 이어 쓰면 손을 떼지 않은 것으로 보고, 멀리 옮기면 새로 내려놓는다
      if (!palm || Math.hypot(p.x - palm.x, p.y - palm.y) > 70) palm = p;
    },
    move(p) {
      if (!last) return;
      const next = { x: palm.x + (p.x - palm.x) * 0.12, y: palm.y + (p.y - palm.y) * 0.06 };
      if (hand() === 'right') next.x = Math.max(next.x, p.x); // 오른손은 늘 펜보다 앞에 있다
      drag(palm, next);
      palm = next;
      ctx.strokeStyle = '#1b2a6b'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      last = p;
    },
    end() { last = null; },
  };
}
