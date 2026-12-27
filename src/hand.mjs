// 엄지로 그은 호를 보고 어느 손인지 짐작한다. 엄지는 손목 쪽을 축으로 돌아서
// 왼손이면 축이 선의 왼쪽 아래에, 오른손이면 오른쪽 아래에 생긴다.
export function guessHand(points) {
  const n = points.length;
  if (n < 6) return null;
  let length = 0;
  for (let i = 1; i < n; i += 1) length += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  if (length < 80) return null;

  const mx = points.reduce((s, p) => s + p.x, 0) / n;
  const my = points.reduce((s, p) => s + p.y, 0) / n;
  let suu = 0; let svv = 0; let suv = 0; let suz = 0; let svz = 0;
  for (const p of points) {
    const u = p.x - mx; const v = p.y - my; const z = u * u + v * v;
    suu += u * u; svv += v * v; suv += u * v; suz += u * z; svz += v * z;
  }
  const det = suu * svv - suv * suv;
  if (Math.abs(det) < 1e-6) return null;
  const cu = (suz * svv - svz * suv) / (2 * det);
  const cv = (svz * suu - suz * suv) / (2 * det);
  const radius = Math.sqrt(cu * cu + cv * cv + (suu + svv) / n);

  if (radius > length * 3) return null; // 거의 직선
  if (cv <= 0) return null; // 축이 위쪽이면 엄지로 그은 호가 아니다
  if (Math.abs(cu) < radius * 0.12) return null; // 좌우를 가르기 어렵다
  return cu < 0 ? 'left' : 'right';
}
