/* 过关斩将 · 铜胎珐琅勋章 */
var medalArt = (() => {
  let sequence = 0;

  const frames = {
    level: {
      edge: 'M50 5C58 5 64 8 69 15C80 13 88 20 88 31C100 38 100 52 91 60C95 72 88 84 76 85C70 95 59 97 50 92C41 97 30 95 24 85C12 84 5 72 9 60C0 52 0 38 12 31C12 20 20 13 31 15C36 8 42 5 50 5Z',
      face: 'M50 17A33 33 0 1 1 50 83A33 33 0 1 1 50 17Z',
      detail: 'M50 23A27 27 0 1 1 50 77A27 27 0 1 1 50 23Z',
    },
    dan: {
      edge: 'M50 3 66 13 80 14 86 27 96 36 96 62 86 73 80 85 66 86 50 96 34 86 20 85 14 73 4 62 4 36 14 27 20 14 34 13Z',
      face: 'M50 15 63 22 74 24 77 32 85 41 85 58 77 67 74 76 63 78 50 85 37 78 26 76 23 67 15 58 15 41 23 32 26 24 37 22Z',
      detail: 'M50 21 61 27 70 29 73 36 80 43 80 56 73 63 70 71 61 73 50 79 39 73 30 71 27 63 20 56 20 43 27 36 30 29 39 27Z',
    },
    strength: {
      edge: 'M50 3 62 12 77 10 82 24 93 32 91 44 98 55 90 66 88 80 73 82 63 92 50 89 37 92 27 82 12 80 10 66 2 55 9 44 7 32 18 24 23 10 38 12Z',
      face: 'M50 16A33 33 0 1 1 50 82A33 33 0 1 1 50 16Z',
      detail: 'M50 21A28 28 0 1 1 50 77A28 28 0 1 1 50 21Z',
    },
    days: {
      edge: 'M50 5C57 5 60 10 63 14C74 10 81 16 82 27C91 26 97 32 96 41L96 59C97 68 91 74 82 73C81 84 74 88 63 85C60 90 56 94 50 94C44 94 40 90 37 85C26 88 19 84 18 73C9 74 3 68 4 59L4 41C3 32 9 26 18 27C19 16 26 10 37 14C40 10 43 5 50 5Z',
      face: 'M50 16C57 16 61 21 64 24C71 21 75 26 76 33C84 33 86 38 86 45L86 56C86 63 84 67 76 68C75 75 71 79 64 76C60 81 55 83 50 83C45 83 40 81 36 76C29 79 25 75 24 68C16 67 14 63 14 56L14 45C14 38 16 33 24 33C25 26 29 21 36 24C39 21 43 16 50 16Z',
      detail: 'M50 22C58 22 62 28 64 30C70 27 72 34 72 38C78 37 81 41 81 45V56C81 60 78 64 72 63C72 68 70 74 64 71C60 76 55 78 50 78C45 78 40 76 36 71C30 74 28 68 28 63C22 64 19 60 19 56V45C19 41 22 37 28 38C28 34 30 27 36 30C39 28 42 22 50 22Z',
    },
    growth: {
      edge: 'M50 6C62 13 71 17 84 18L88 29 96 40 91 55C92 75 74 88 50 95C26 88 8 75 9 55L4 40 12 29 16 18C29 17 38 13 50 6Z',
      face: 'M50 17C61 23 68 26 77 27L80 35 86 43 81 56C80 71 68 80 50 86C32 80 20 71 19 56L14 43 20 35 23 27C32 26 39 23 50 17Z',
      detail: 'M50 23C59 28 66 30 73 31L76 39 80 44 76 55C75 66 65 76 50 80C35 76 25 66 24 55L20 44 24 39 27 31C34 30 41 28 50 23Z',
    },
  };

  // 依次为金属边、高光、侧壁、珐琅亮面、珐琅暗面、浮雕、浮雕投影。
  const bronze = ['#bd7952', '#fff0c5', '#623226', '#ae533c', '#622a23', '#ffe6a8', '#42211d'];
  const roseGold = ['#ce8b65', '#fff5d5', '#6c322b', '#a84247', '#5b263a', '#ffe9bc', '#43192b'];
  const gold = ['#d39e47', '#fff5c2', '#77411e', '#b65c2c', '#682d20', '#fff2bb', '#54291a'];
  const silver = ['#a6b9c0', '#f7ffff', '#45596d', '#437e97', '#1e405e', '#e6ffff', '#263c55'];
  const jade = ['#b9a35f', '#fff1b6', '#514827', '#428375', '#1b4c52', '#fff1ad', '#224040'];
  const enamel = ['#caa04d', '#fff5c9', '#513827', '#526786', '#27364f', '#ffedaa', '#252b41'];
  const amber = ['#e1ad4c', '#fff7ca', '#79401d', '#b96b28', '#763715', '#fff2b4', '#4c2b17'];
  const lapis = ['#bfa169', '#fff0c7', '#554668', '#646ba5', '#303959', '#fff0bb', '#302948'];
  const bamboo = ['#baad72', '#fff4c8', '#506041', '#5b824c', '#2e4e3b', '#fff1be', '#283e2e'];
  const pewter = ['#a8a8a5', '#edede9', '#787a78', '#d5d5d0', '#a5a7a3', '#f3f3ec', '#737775'];

  // 级位和段位共用手绘篆刻笔画。里程碑数字也用路径绘制，避免依赖设备字体。
  const ranks = [
    'M-13 0Q-2 -1 13 -1',
    'M-9 -8 9 -9M-14 8Q0 7 14 8',
    'M-10 -11 10 -12M-8 0 8 -1M-14 11 14 10',
    'M-13 -11H13L11 11H-11ZM-4 -9Q-3 -1 -9 3M4 -9V1Q6 4 11 2',
    'M-11 -12 11 -13M-10 -3H9L7 10M-14 11 14 10M-1 -11 -5 10',
    'M-2 -14 2 -10M-13 -5 13 -6M-5 3 -13 12M5 3 13 12',
    'M-14 -3 14 -8M-1 -13V7Q-1 11 3 11H9Q13 11 13 5',
    'M-4 -10Q-6 4 -13 11M4 -11Q6 4 13 11',
    'M-12 -5 7 -7Q4 0 4 7Q4 11 8 11H11Q14 11 14 6M-3 -14Q-4 4 -13 11',
  ];
  const digits = [
    'M5 0Q1 0 1 5V9Q1 14 5 14T9 9V5Q9 0 5 0Z',
    'M2 3 6 0V14M2 14H10',
    'M1 4Q1 0 5 0T9 4Q9 7 4 10L1 14H10',
    'M1 2Q3 0 5 0Q9 0 9 3Q9 6 5 7Q10 7 10 11Q10 14 5 14Q2 14 1 12',
    'M7 14V0L0 10H10',
    'M9 0H2L1 7Q3 6 5 6Q10 6 10 10T5 14Q2 14 1 12',
    'M9 1Q7 -1 4 1Q1 3 1 8V10Q1 14 5 14T9 10Q9 6 5 6Q3 6 1 8',
    'M1 0H10L4 14',
  ];

  const badges = new Map([
    ['perfect', ['strength', 'star']],
    ['streak30', ['strength', 'flame', '30']],
    ['streak50', ['strength', 'flame', '50']],
    ['streak100', ['strength', 'flame', '100']],
    ['clean10', ['strength', 'stones', '10']],
    ['days7', ['days', 'sunrise', '7']],
    ['days30', ['days', 'sunrise', '30']],
    ['days100', ['days', 'sunrise', '100']],
    ['days365', ['days', 'sunrise', '365']],
    ['fix10', ['growth', 'sprout', '10']],
    ['fix50', ['growth', 'sprout', '50']],
    ['fix100', ['growth', 'sprout', '100']],
    ['comeback', ['growth', 'return']],
  ]);

  function paint(id, unlocked) {
    const rank = /^([kd])([1-9])$/.exec(id);
    const order = rank ? Number(rank[2]) : 0;
    let badge = badges.get(id);
    if (rank && rank[1] === 'k') badge = ['level', 'rank'];
    if (rank && rank[1] === 'd' && order <= 6) badge = ['dan', 'rank'];
    if (!badge) return '';

    const [group, icon, amount] = badge;
    const { edge, face, detail } = frames[group];
    const palettes = {
      level: order < 4 ? bronze : order < 7 ? roseGold : gold,
      dan: order < 3 ? silver : order < 5 ? jade : enamel,
      strength: id === 'streak100' || id === 'perfect' ? gold : amber,
      days: lapis,
      growth: bamboo,
    };
    const [metal, shine, side, light, dark, raised, etched] = unlocked ? palettes[group] : pewter;
    // SVG 的片段标识在同页共享，避免弹窗和勋章墙引用到彼此的渐变。
    const uid = `medal-${++sequence}`;
    const tint = part => `url(#${uid}-${part})`;
    const ring = tint('rim');
    const relief = tint('relief');
    const stud = `<path d="M50 7 54 11 50 15 46 11ZM46 88 50 84 54 88 50 92Z" fill="${relief}" stroke="${side}" stroke-width=".8"/>`;

    const carved = (path, width = 3.3) => `
      <path d="${path}" transform="translate(0 .9)" fill="none" stroke="${etched}" stroke-width="${width + .7}"/>
      <path d="${path}" fill="none" stroke="${relief}" stroke-width="${width}"/>`;
    const stamp = (path, outline = 1.1) => `
      <path d="${path}" transform="translate(0 1.2)" fill="${etched}"/>
      <path d="${path}" fill="${relief}" stroke="${etched}" stroke-width="${outline}"/>`;
    const symbols = {
      rank: () => `<g transform="translate(50 50)">${carved(ranks[order - 1], 4.2)}</g>
        <path d="M36 32Q50 26 64 32M36 68Q50 74 64 68" fill="none" stroke="${raised}" stroke-width="1.2" opacity=".68"/>
        <path d="M27 49 30 46 33 49 30 52ZM67 49 70 46 73 49 70 52Z" fill="${relief}"/>`,
      star: () => `${stamp('M50 26 55 41 69 36 60 49 69 62 55 58 50 73 45 58 31 62 40 49 31 36 45 41Z')}
        <path d="M50 26V73M31 36 69 62M31 62 69 36" fill="none" stroke="${etched}" stroke-width="1.3" opacity=".54"/>
        <circle cx="50" cy="49" r="6.4" fill="${tint('face')}" stroke="${shine}" stroke-width="1.4"/>`,
      flame: () => stamp('M50 24C53 34 64 38 63 47C62 59 38 59 37 47C36 41 41 37 44 35C43 40 46 43 48 43C51 38 47 33 50 24ZM50 44C49 47 45 49 46 52C47 55 53 55 54 52C55 49 51 48 50 44Z'),
      stones: () => `${stamp('M53 40A8.6 8.6 0 1 1 35.8 40A8.6 8.6 0 1 1 53 40Z')}
        <circle cx="56" cy="46" r="8.6" fill="${tint('face')}" stroke="${shine}" stroke-width="1.6"/>
        <path d="m53 46 2 2 4-4" fill="none" stroke="${raised}" stroke-width="1.8"/>`,
      sunrise: () => `${stamp('M40 43A10 10 0 0 1 60 43Q50 39 40 43Z')}
        ${carved('M50 27V29M36 33 38 35M64 33 62 35M31 50Q38 45 45 49Q50 52 55 49Q62 45 69 50', 2.2)}`,
      sprout: () => `${stamp('M50 47Q37 45 36 34Q47 33 50 44Q53 31 65 32Q63 43 50 47Z')}
        ${carved('M50 52V44M35 54Q41 50 45 52M55 52Q59 50 65 54', 2.1)}`,
      return: () => `${carved('M42 34C52 30 64 35 66 46C68 57 60 66 50 66C42 66 35 60 34 53M41 28 38 38 48 39', 3.5)}
        ${stamp('M50 42 52 47 57 49 52 51 50 56 48 51 43 49 48 47Z')}`,
    };
    const number = amount ? `<g transform="translate(${50 - (amount.length * 13 - 3) / 2} 60)">${
      Array.from(amount, (value, index) => `<g transform="translate(${index * 13} 0)">${carved(digits[Number(value)], 2.5)}</g>`).join('')
    }</g>` : '';

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="${uid}-rim" x1="14%" y1="3%" x2="87%" y2="100%">
          <stop stop-color="${metal}"/><stop offset=".23" stop-color="${shine}"/><stop offset=".50" stop-color="${metal}"/><stop offset=".72" stop-color="${shine}"/><stop offset="1" stop-color="${side}"/>
        </linearGradient>
        <radialGradient id="${uid}-face" cx="37%" cy="25%" r="79%">
          <stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/>
        </radialGradient>
        <linearGradient id="${uid}-relief" x1="0%" y1="0%" x2="40%" y2="100%">
          <stop stop-color="${shine}"/><stop offset=".42" stop-color="${raised}"/><stop offset="1" stop-color="${raised}"/>
        </linearGradient>
      </defs>
      <path d="${edge}" transform="translate(0 2.9)" fill="${side}" stroke="${side}" stroke-width=".7"/>
      <path d="${edge}" fill="${ring}" stroke="${side}" stroke-width="1.2"/>
      <path d="${edge}" transform="translate(3 3) scale(.94)" fill="none" stroke="${shine}" stroke-width=".9" opacity=".87"/>
      <path d="${face}" fill="${tint('face')}" stroke="${side}" stroke-width="2.4"/>
      <path d="${face}" fill="none" stroke="${raised}" stroke-width=".8" opacity=".84"/>
      <path d="${detail}" fill="none" stroke="${raised}" stroke-width=".75" opacity=".5"/>
      <path d="M11 49 14 46 17 49 14 52ZM83 49 86 46 89 49 86 52Z" fill="${relief}" stroke="${side}" stroke-width=".6"/>
      ${stud}
      <g stroke-linecap="round" stroke-linejoin="round">${symbols[icon]()}${number}</g>
    </svg>`;
  }

  return paint;
})();
