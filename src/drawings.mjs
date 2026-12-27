// 물건 그림. 노란 선은 물건, 주황 선은 왼손이 걸리는 곳이다. 번호는 things.mjs의 points 순서와 같다.
const mark = (n, x, y) => `<g class="d-mark"><circle cx="${x}" cy="${y}" r="12"/><text x="${x}" y="${y + 5}" text-anchor="middle">${n}</text></g>`;

const DRAWINGS = {
  mouse: `
    <path class="d-body" d="M184 28c46 0 72 38 75 98 4 72-14 144-80 146-66 2-81-58-77-116 2-32 15-42 13-66-3-36 28-62 69-62z"/>
    <path class="d-line" d="M184 28l3 104M116 134c40-10 100-12 142-2"/>
    <rect class="d-fill" x="176" y="60" width="19" height="42" rx="9.5"/>
    <path class="d-hot" d="M116 112c-5 12-10 17-11 34l12 2c1-14 5-22 10-32zM104 152c-1 14-1 22 1 34l12-3c-2-10-2-18-1-29z"/>
    <path class="d-hotline" d="M271 132c5 40 0 84-22 112"/>
    ${mark(1, 72, 150)}${mark(2, 298, 190)}`,
  knife: `
    <path class="d-body" d="M18 52h214v46c-70 12-162 2-214-46z"/>
    <path class="d-body" d="M232 52h96c12 0 16 8 16 18s-4 20-16 20h-96z"/>
    <path class="d-line" d="M258 71h.1M286 71h.1M314 71h.1"/>
    <path class="d-dash" d="M112 90l-8 62M288 92l-6 62"/>
    <circle class="d-line" cx="104" cy="216" r="62"/>
    <path class="d-fill" d="M92 162h28v44l-28 60z"/>
    <path class="d-hotline" d="M120 206l-28 60"/>
    <circle class="d-line" cx="280" cy="216" r="62"/>
    <path class="d-fill" d="M256 180h22a36 36 0 0 1 0 72h-22z"/>
    <path class="d-hotline" d="M278 180a36 36 0 0 1 0 72"/>
    ${mark(1, 136, 250)}${mark(2, 330, 216)}`,
  guitar: `
    <path class="d-body" d="M64 6c-10 44 14 62 2 100-14 42-52 66-46 124 4 34 20 52 44 62h232c24-10 40-28 44-62 6-58-32-82-46-124-12-38 12-56 2-100z"/>
    <circle class="d-line" cx="180" cy="92" r="54"/><circle class="d-line" cx="180" cy="92" r="46"/>
    <path class="d-line" d="M224 124c30 6 38 40 22 66-10 14-28 8-30-10-2-20-14-30-12-42"/>
    <rect class="d-fill" x="102" y="220" width="156" height="30" rx="8"/>
    <g class="d-strings"><path stroke-width="6" d="M150 6v224"/><path stroke-width="5" d="M162 6v225"/><path stroke-width="4" d="M174 6v226"/><path stroke-width="3" d="M186 6v227"/><path stroke-width="2" d="M198 6v228"/><path stroke-width="1.2" d="M210 6v229"/></g>
    <path class="d-hotline" d="M140 228l80 12"/><path class="d-hotline" stroke-width="6" d="M150 6v80"/>
    ${mark(1, 124, 44)}${mark(2, 250, 270)}`,
  driver: `
    <path class="d-body" d="M268 98l52-94h14l-46 112z"/>
    <path class="d-body" d="M34 172c2-60 70-98 150-96 74 2 126 34 124 78-2 52-76 84-152 82-70-2-124-20-122-64z"/>
    <path class="d-hotshape" d="M58 170c4-40 62-64 126-62 58 2 98 22 98 50-2 34-58 56-120 54-56-2-106-14-104-42z"/>
    <path class="d-line" d="M104 146h132M96 162h148M100 178h136M116 194h100"/>
    <path class="d-line" d="M130 284l110 0M130 284l108-18"/><path class="d-hotdash" d="M130 284l104-34M130 284l98-50"/>
    ${mark(1, 60, 168)}${mark(2, 262, 246)}`,
  reel: `
    <path class="d-line" d="M120 22h134c6 0 6 14 0 14H120c-6 0-6-14 0-14z"/>
    <path class="d-body" d="M176 36c2 40 6 56 0 82h34c0-30-8-50-6-82z"/>
    <path class="d-body" d="M42 108h16v92H42zM58 116h64v76H58zM122 104h20v100h-20z"/>
    <path class="d-line" d="M66 116v76M75 116v76M84 116v76M93 116v76M102 116v76M111 116v76"/>
    <path class="d-body" d="M142 118c50-8 96 0 96 38 0 40-50 48-96 38z"/>
    <circle class="d-fill" cx="196" cy="156" r="14"/>
    <path class="d-hotline" stroke-width="8" d="M196 156l76 62"/><rect class="d-hot" x="260" y="206" width="54" height="26" rx="13"/>
    <path class="d-hotdash" d="M196 156l-58 84"/><rect class="d-hotdash" x="86" y="232" width="54" height="26" rx="13"/>
    <path class="d-line" d="M254 252c-28 20-66 24-98 12M168 256l-13 7 9 12"/>
    ${mark(1, 214, 290)}${mark(2, 330, 192)}`,
  pen: `
    <path class="d-rule" d="M12 112h336M12 182h336M12 252h336"/>
    <path class="d-ink" d="M24 104c10-30 18-30 18-10s10 16 16-2 14-10 10 4 14 10 22-8 16-8 12 4 12 12 22-6 14-18 18-4 8 18 20 4 16-20 20-4 10 14 22 4 18-16 20-2 12 12 24 2"/>
    <path class="d-ink" d="M24 174c12-28 20-24 18-6s14 14 20-4 16-10 12 4 14 8 22-10 14-4 10 6 14 10 24-4"/>
    <path class="d-smear" d="M20 168c40-8 80 8 136-2M26 178c44-6 90 8 128 0M40 160c30-4 62 6 100 0"/>
    <path class="d-body" d="M176 176l-4-24 92-128 22 16-90 128z"/><path class="d-line" d="M172 152l24 16"/>
    <path class="d-hotdash" d="M50 186c-14 34 8 76 60 78 44 2 74-26 66-60-6-24-24-28-44-24-30 6-68-14-82 6z"/>
    ${mark(1, 112, 226)}${mark(2, 214, 190)}`,
};

export const drawing = (slug, { title = '', mini = false } = {}) => `<svg class="drawing${mini ? ' mini' : ''}" viewBox="0 0 360 304" ${title ? `role="img" aria-label="${title}"` : 'aria-hidden="true"'}>${DRAWINGS[slug]}</svg>`;
export const drawingSlugs = Object.keys(DRAWINGS);
