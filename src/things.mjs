// 이 서비스가 다루는 물건. question은 GenRank.com에 있는 질문의 slug와 문장이다.
export const THINGS = [
  {
    slug: 'mouse', name: '마우스', others: '키보드', object: '마우스를', question: 'keyboards-mice-gaming-ko',
    questionText: '게임용으로 좋은 키보드와 마우스는?',
    why: '옆 버튼이 거의 다 왼쪽 면에 있어요. 오른손은 엄지로 누르지만 왼손은 새끼손가락이 닿아요.',
    points: ['옆 버튼이 왼쪽 면에만 있어요', '오른쪽이 낮게 기울어 왼손은 손목이 꺾여요'],
    store: ['왼손으로 쥐고 엄지가 닿는 쪽에 버튼이 있는지 보세요.', '설정에서 왼쪽·오른쪽 버튼을 바꿀 수 있는지 물어보세요.'],
    labels: { version: '왼손용이 따로 있어요', both: '양손으로 써요', partial: '몸통은 양손용이에요', right: '오른손용이에요', other: '마우스가 아니에요' },
  },
  {
    slug: 'knife', name: '주방칼', object: '주방칼을', question: 'home-cookware-best-kitchen-knife',
    questionText: '잘 드는 주방칼 브랜드 추천해 줘',
    why: '한쪽만 간 칼은 왼손으로 썰면 날이 재료 안쪽으로 파고들어요. 손잡이도 오른손바닥에 맞춰 깎은 것이 있어요.',
    points: ['날을 오른쪽 면만 갈았어요', '손잡이 단면이 오른손 쪽으로 불룩해요'],
    store: ['칼끝을 정면에서 보고 양쪽이 똑같이 갈렸는지 확인하세요.', '손잡이를 왼손으로 쥐고 모서리가 손가락에 걸리는지 보세요.'],
    labels: { version: '왼손용이 따로 있어요', both: '양쪽 날이에요', right: '오른손용이에요' },
  },
  {
    slug: 'guitar', name: '통기타', object: '통기타를', question: 'music-best-general-4',
    questionText: '입문용 통기타 추천해 줘',
    why: '줄 순서와 브리지 각도가 반대라서 그냥 뒤집어 치면 음이 맞지 않아요. 왼손용은 따로 만들어요.',
    points: ['굵은 줄이 위로 오도록 순서가 정해져 있어요', '브리지가 비스듬해서 줄만 바꾸면 음이 어긋나요'],
    store: ['왼손용은 주문해야 하는 가게가 많아요. 가기 전에 재고를 물어보세요.', '줄을 거꾸로 매는 것과 왼손용 모델은 달라요.'],
    labels: { version: '왼손용이 따로 있어요', both: '양손으로 써요', right: '오른손용만 나와요' },
  },
  {
    slug: 'driver', name: '골프 드라이버', others: '다른 물건', object: '드라이버를', question: 'sports-golf-best-general-2',
    questionText: '비거리 잘 나오는 드라이버 추천해 줘',
    why: '치는 면이 한쪽에만 있어서 왼손으로는 아예 칠 수 없어요. 왼손용이 있어도 고를 수 있는 각도가 적어요.',
    points: ['치는 면이 한쪽뿐이에요', '왼손용은 로프트 각도가 몇 개 빠져요'],
    store: ['왼손용은 어떤 로프트까지 나오는지 물어보세요.', '왼손용 시타채가 매장에 있는지 먼저 확인하세요.'],
    labels: { version: '왼손용이 따로 있어요', both: '양손으로 써요', right: '오른손용만 나와요', other: '드라이버가 아니에요' },
  },
  {
    slug: 'reel', name: '스피닝 릴', object: '릴을', question: 'sports-fishing-best-general',
    questionText: '스피닝 릴 추천해 줘',
    why: '손잡이를 돌리는 쪽이 정해져 있어요. 다행히 스피닝 릴은 손잡이를 반대로 옮겨 달 수 있는 것이 많아요.',
    points: ['손잡이를 빼서 반대쪽에 끼워요', '옮겨 달 수 없는 릴도 있어요'],
    store: ['손잡이를 반대쪽에 옮겨 끼워 봐도 되는지 물어보세요.', '옮긴 뒤 헐겁지 않은지 몇 바퀴 돌려 보세요.'],
    labels: { version: '왼손용이 따로 있어요', switch: '손잡이를 옮기면 돼요', both: '양손으로 써요', right: '한쪽으로만 돌려요' },
  },
  {
    slug: 'pen', name: '펜', object: '펜을', question: 'pens-everyday-writing-ko',
    questionText: '일상 필기에 가장 좋은 펜은?',
    why: '왼손은 방금 쓴 글자 위로 지나가요. 잉크가 늦게 마르면 글씨가 번지고 손날이 까매져요.',
    points: ['손날이 방금 쓴 글자를 문질러요', '젤 잉크는 마르는 데 시간이 걸려요'],
    store: ['시필지에 한 줄 쓰고 바로 손날로 문질러 보세요.', '심을 바꿀 수 있으면 빨리 마르는 심이 있는지 물어보세요.'],
    labels: { version: '왼손용이 따로 있어요', both: '빨리 말라요', right: '번지기 쉬워요' },
  },
];

export const thingBySlug = (slug) => THINGS.find((t) => t.slug === slug);
