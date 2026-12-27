import { guessHand } from './hand.js';
import { createSmear, palmBox } from './smear.js';

const root = document.documentElement;
const $ = (s) => document.querySelector(s);

function setHand(hand) {
  root.dataset.hand = hand;
  try { localStorage.setItem('hand', hand); } catch { /* 저장이 막힌 브라우저에서는 이번 화면에만 적용 */ }
  for (const b of document.querySelectorAll('[data-set-hand]')) b.setAttribute('aria-pressed', String(b.dataset.setHand === hand));
}
function fitCanvas(canvas) {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(canvas.clientWidth * ratio);
  canvas.height = Math.round(canvas.clientHeight * ratio);
  const ctx = canvas.getContext('2d');
  ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
  return ctx;
}
const at = (canvas, e) => {
  const box = canvas.getBoundingClientRect();
  return { x: e.clientX - box.left, y: e.clientY - box.top };
};
function onDraw(canvas, { start, move, end }) {
  let active = null;
  canvas.addEventListener('pointerdown', (e) => {
    active = e.pointerId;
    canvas.setPointerCapture?.(e.pointerId);
    start(at(canvas, e));
  });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerId === active) move(at(canvas, e)); });
  const stop = (e) => { if (e.pointerId === active) { active = null; end(); } };
  canvas.addEventListener('pointerup', stop);
  canvas.addEventListener('pointercancel', stop);
}

// 한 화면의 조작을 켠다. 여러 쪽을 한 파일로 묶은 미리 보기에서는 쪽을 바꿀 때마다 부른다.
export function initPage() {
  const pad = $('#swipe-pad');
  if (pad) {
    const ctx = fitCanvas(pad);
    const say = $('#swipe-result');
    let points = [];
    onDraw(pad, {
      start(p) { points = [p]; ctx?.clearRect(0, 0, pad.clientWidth, pad.clientHeight); },
      move(p) {
        const last = points.at(-1);
        points.push(p);
        if (!ctx) return;
        Object.assign(ctx, { strokeStyle: '#ff6a33', lineWidth: 10, lineCap: 'round' });
        ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      },
      end() {
        const hand = guessHand(points);
        if (!hand) { say.textContent = '어느 손인지 잘 모르겠어요. 크게 한 번 더 긋거나 맨 위에서 골라 주세요.'; return; }
        setHand(hand);
        say.textContent = hand === 'left'
          ? '왼손이시네요. 화면을 왼손에 맞췄어요. 아니면 맨 위에서 바꾸세요.'
          : '오른손이시네요. 화면을 오른손에 맞췄어요. 왼손잡이에게 줄 선물을 고를 때도 쓸 수 있어요.';
      },
    });
  }

  const paper = $('#smear-pad');
  if (paper) {
    const ctx = fitCanvas(paper);
    const say = $('#smear-result');
    if (ctx) {
      const smear = createSmear(ctx, { width: () => paper.clientWidth, height: () => paper.clientHeight, hand: () => root.dataset.hand });
      smear.clear();
      const palm = $('#palm');
      const follow = (p) => {
        const box = palmBox(p, root.dataset.hand);
        Object.assign(palm.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` });
        palm.hidden = false;
      };
      onDraw(paper, {
        start(p) { smear.start(p); follow(smear.palm); },
        move(p) { smear.move(p); if (smear.palm) follow(smear.palm); },
        end() {
          smear.end();
          palm.hidden = true;
          say.textContent = root.dataset.hand === 'left'
            ? '손날이 방금 쓴 글자 위로 지나갔어요. 손을 바꿔 다시 써 보세요.'
            : '손날이 빈 종이 위에 있어서 번지지 않아요. 왼손으로 바꿔 보세요.';
        },
      });
      $('#smear-clear').addEventListener('click', () => { smear.clear(); say.textContent = ''; });
      $('#smear-swap').addEventListener('click', () => {
        setHand(root.dataset.hand === 'left' ? 'right' : 'left');
        smear.clear();
        say.textContent = root.dataset.hand === 'left' ? '이제 왼손이에요.' : '이제 오른손이에요.';
      });
    }
  }

  const tell = (text) => { const el = $('#action-result'); if (el) el.textContent = text; };
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
  }
  for (const b of document.querySelectorAll('[data-copy]')) {
    b.addEventListener('click', async () => {
      const ok = await copy($(b.dataset.copy).textContent.trim());
      tell(ok ? '복사했어요. 가게 문의 창에 붙여 넣으세요.' : '복사가 막혀 있어요. 문장을 길게 눌러 복사해 주세요.');
    });
  }
  for (const b of document.querySelectorAll('[data-share]')) {
    b.addEventListener('click', async () => {
      if (navigator.share) {
        try { await navigator.share({ title: document.title, url: location.href }); } catch { /* 공유 창을 닫음 */ }
        return;
      }
      tell(await copy(location.href) ? '주소를 복사했어요.' : '주소창의 주소를 복사해 주세요.');
    });
  }
}

setHand(root.dataset.hand === 'right' ? 'right' : 'left');
for (const b of document.querySelectorAll('[data-set-hand]')) b.addEventListener('click', () => setHand(b.dataset.setHand));
initPage();
