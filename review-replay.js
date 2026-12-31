const ReviewReplay = (() => {
  let dialog;

  function makeDialog() {
    const el = document.createElement("dialog");
    el.id = "reviewReplay";
    el.setAttribute("aria-labelledby", "reviewReplayTitle");
    el.innerHTML = `
      <header class="replay-head">
        <div>
          <h2 id="reviewReplayTitle">错题复盘</h2>
          <p class="replay-question"></p>
        </div>
        <form method="dialog"><button class="chip replay-close" type="submit" autofocus>关闭</button></form>
      </header>
      <div class="replay-content">
        <div class="replay-position">
          <p class="replay-goal"></p>
          <svg class="replay-board" role="img" aria-label="复盘棋盘"></svg>
        </div>
        <div class="replay-details">
          <p class="replay-meta"></p>
          <p class="replay-status" role="status" aria-atomic="true"></p>
          <p class="replay-note"></p>
          <button type="button" class="btn replay-reveal">查看正解</button>
          <div class="replay-answer" hidden>
            <select class="replay-branch" aria-label="正解分支"></select>
            <button type="button" class="btn ghost replay-full">完整手顺</button>
            <div class="replay-steps" role="group" aria-label="逐手查看">
              <button type="button" class="btn ghost replay-prev">上一手</button>
              <button type="button" class="btn ghost replay-next">下一手</button>
            </div>
          </div>
        </div>
      </div>`;
    document.body.append(el);
    return el;
  }

  const validPoint = ([r, c]) => Number.isInteger(r) && Number.isInteger(c) && inBoard(r, c);

  function savedError(err, lines) {
    if (!Array.isArray(err) || err.length !== 4) return null;
    const [branch, step, r, c] = err;
    if (!Number.isInteger(branch) || branch < 0 || !Number.isInteger(step) || step < 0 ||
        step % 2 || step >= (lines[branch]?.length || 0) || !validPoint([r, c])) return null;
    return { branch, step, point: [r, c] };
  }

  function position(setup, line, count) {
    const board = Array.from({ length: NB }, () => Array(NB).fill(0));
    setup.forEach(([r, c, color]) => { board[r][c] = color; });
    let captures = 0;
    for (let i = 0; i < count; i++) {
      const [r, c] = line[i], color = 1 + i % 2;
      board[r][c] = color;
      captures = captureAfter(board, r, c, color);
    }
    return { board, captures };
  }

  function crop(points, axis) {
    if (!points.length) return [0, NB - 1];
    const values = points.map(p => p[axis]);
    const lo = Math.max(0, Math.min(...values) - 1);
    const hi = Math.min(NB - 1, Math.max(...values) + 1);
    const span = Math.max(13, hi - lo + 1);
    const first = Math.max(0, Math.min(NB - span, Math.round((lo + hi) / 2) - Math.floor(span / 2)));
    return [first, first + span - 1];
  }

  function paint(svg, board, area, error, marks) {
    const [r0, r1] = crop(area, 0), [c0, c1] = crop(area, 1);
    const cell = 30, pad = 24;
    const x = c => pad + (c - c0) * cell, y = r => pad + (r - r0) * cell;
    const w = x(c1) + pad, h = y(r1) + pad;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    let drawing = `<defs>
        <linearGradient id="replayWood" x2=".93" y2="1"><stop stop-color="#ffdb9b"/><stop offset="1" stop-color="#f6bf6a"/></linearGradient>
        <pattern id="replayGrain" width="13" height="100" patternUnits="userSpaceOnUse">
          <path d="M2 0V100M6 0Q7 50 6 100M11 0V100" stroke="#be7626" stroke-opacity=".12" fill="none"/>
        </pattern>
        <radialGradient id="replayBlack" cx=".34" cy=".21" r=".85"><stop stop-color="#686870"/><stop offset=".55" stop-color="#252329"/><stop offset="1" stop-color="#090913"/></radialGradient>
        <radialGradient id="replayWhite" cx=".33" cy=".2" r=".85"><stop stop-color="#fff"/><stop offset=".72" stop-color="#faf7f0"/><stop offset="1" stop-color="#c9c2af"/></radialGradient>
      </defs><rect width="${w}" height="${h}" fill="url(#replayWood)"/><rect width="${w}" height="${h}" fill="url(#replayGrain)"/>`;
    for (let c = c0; c <= c1; c++) {
      drawing += `<line x1="${x(c)}" x2="${x(c)}" y1="${pad}" y2="${y(r1)}" stroke="#7a5a2a"/>`;
    }
    for (let r = r0; r <= r1; r++) {
      drawing += `<line x1="${pad}" x2="${x(c1)}" y1="${y(r)}" y2="${y(r)}" stroke="#7a5a2a"/>`;
    }
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const color = board[r][c];
      if (color) {
        drawing += `<circle cx="${x(c)}" cy="${y(r) + 2}" r="13.8" fill="#6a421d" opacity=".35"/>
          <circle cx="${x(c)}" cy="${y(r)}" r="13.8" fill="url(#${color === 1 ? "replayBlack" : "replayWhite"})"/>`;
      } else if ([3, 9, 15].includes(r) && [3, 9, 15].includes(c)) {
        drawing += `<circle cx="${x(c)}" cy="${y(r)}" r="2.2" fill="#7a5a2a"/>`;
      }
    }
    if (error) {
      const [r, c] = error, px = x(c), py = y(r), d = 7;
      const cross = `M${px - d} ${py - d}l${2 * d} ${2 * d}m0 ${-2 * d}l${-2 * d} ${2 * d}`;
      drawing += `<g class="replay-error-mark"><circle cx="${px}" cy="${py}" r="13" fill="#fff3df" stroke="#9b2639" stroke-width="2.5"/>
        <path d="${cross}" fill="none" stroke="#9b2639" stroke-width="3.5" stroke-linecap="round"/></g>`;
    }
    for (const { point: [r, c], hands } of marks) {
      const cols = Math.ceil(Math.sqrt(hands.length)), rowCount = Math.ceil(hands.length / cols);
      const size = hands.length === 1 ? 22 : cell / cols;
      hands.forEach((hand, i) => {
        const row = Math.floor(i / cols), inRow = Math.min(cols, hands.length - row * cols);
        const px = x(c) + (i % cols - (inRow - 1) / 2) * size;
        const py = y(r) + (row - (rowCount - 1) / 2) * size;
        const black = hand % 2 === 1;
        const fg = black ? "#fffdf8" : "#172235", bg = black ? "#172235" : "#fffdf8";
        drawing += `<circle cx="${px}" cy="${py}" r="${size * .48}" fill="${bg}" stroke="${fg}" stroke-width="1"/>
          <text x="${px}" y="${py + size * .16}" fill="${fg}" text-anchor="middle" font-size="${size * .54}" font-weight="900">${hand}</text>`;
      });
    }
    svg.innerHTML = drawing;
  }

  function fullMarks(line) {
    // 劫争中会反复在同一个交叉点落子，各手编号并排保留。
    const marks = new Map();
    line.forEach((point, i) => {
      const key = point[0] * NB + point[1];
      if (!marks.has(key)) marks.set(key, { point, hands: [] });
      marks.get(key).hands.push(i + 1);
    });
    return marks.values();
  }

  function open(item, onReveal) {
    const problem = DATA[item.lv]?.p[item.idx];
    if (!problem) return false;
    dialog ||= makeDialog();
    const opener = document.activeElement;
    const summary = opener?.closest("details")?.querySelector("summary");
    dialog.onclose = () => {
      // 看正解后错题可能换组，原来的复盘按钮会从列表中移除。
      if (!opener?.isConnected) summary?.focus({ preventScroll: true });
    };
    const find = name => dialog.querySelector(`.replay-${name}`);
    const svg = find("board"), status = find("status"), note = find("note");
    const reveal = find("reveal"), answer = find("answer"), select = find("branch");
    const prev = find("prev"), next = find("next"), full = find("full");
    const setup = problem.s || [];
    const lines = problem.qa?.length ? problem.qa : [problem.q || []];
    const error = savedError(item.err, lines);
    const concealedArea = setup.concat(error ? lines[error.branch].slice(0, error.step) : []);
    if (error) concealedArea.push(error.point);
    const mastered = item.stage === 3;
    const choices = Review.playable(problem);
    const hasAnswer = choices.length>0;
    let branch = error?.branch ?? lines.findIndex(line => line.length);
    let count = error?.step ?? 0, whole = false, revealed = false;
    const line = () => lines[branch] || [];

    find("question").textContent = `${LEVELS[item.lv].nm} · 第 ${item.no || problem.no || item.idx + 1} 题`;
    find("goal").textContent = problem.t || "黑先";
    find("meta").textContent = [item.reason, item.d].filter(Boolean).join(" · ");
    find("meta").hidden = !item.reason && !item.d;
    reveal.hidden = !hasAnswer;
    answer.hidden = true;
    select.replaceChildren();
    note.textContent = mastered ? "已掌握。复盘不改变掌握状态。" :
      "看过正解后，今天重做这题答对也不会推进复习进度。";

    function show() {
      const { board, captures } = position(setup, line(), whole ? 0 : count);
      if (!revealed) {
        paint(svg, board, concealedArea, error?.point, []);
        status.textContent = error ? `黑棋第 ${count / 2 + 1} 手 · 红叉标出最近记录的错点` :
          item.reason === "超时" || item.reason === "主动跳过" ? "这题没有记录错点，棋盘显示原题。" :
            "这条记录没有保存错点，棋盘显示原题。";
        return;
      }
      const marks = whole ? fullMarks(line()) : count ? [{ point: line()[count - 1], hands: [count] }] : [];
      paint(svg, board, setup.concat(lines.flat()), null, marks);
      status.textContent = whole ? `完整手顺 · 按棋盘上的 1 至 ${line().length} 读棋` : count ?
        `第 ${count}/${line().length} 手 · ${count % 2 ? "黑" : "白"}${captures ? `提 ${captures} 子` : "棋落子"}` : "原题 · 黑先";
      prev.disabled = whole || count === 0;
      next.disabled = whole || count === line().length;
      full.textContent = whole ? "返回逐手查看" : "完整手顺";
      full.setAttribute("aria-pressed", String(whole));
    }

    reveal.onclick = () => {
      if (revealed || !hasAnswer) return;
      if (onReveal?.() === false) return;
      revealed = true;
      select.replaceChildren(...choices.map((i,k) => new Option(`解法 ${k+1} · ${lines[i].length} 手`, i)));
      if (!choices.includes(branch)) {
        const prefix = line().slice(0,count).join();
        const match = choices.find(i => lines[i].slice(0,count).join()===prefix);
        branch = match ?? choices[0];
        if (match===undefined) count=0;
      }
      select.hidden = select.options.length < 2;
      select.value = String(branch);
      count = Math.min(count + 1, line().length);
      reveal.hidden = true;
      answer.hidden = false;
      if (!mastered) note.textContent = "今天看过正解，重做答对也不会推进复习进度。";
      show();
      (next.disabled ? prev : next).focus({ preventScroll: true });
    };
    select.onchange = () => { branch = Number(select.value); count = 1; show(); };
    prev.onclick = () => { count--; show(); };
    next.onclick = () => { count++; show(); };
    full.onclick = () => { whole = !whole; show(); };

    show();
    dialog.scrollTop = 0;
    if (!dialog.open) dialog.showModal();
    return true;
  }

  return { open };
})();
