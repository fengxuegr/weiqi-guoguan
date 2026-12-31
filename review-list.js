const ReviewList = (() => {
  const limit = 8;
  const sections = {
    ready: { label: "今日待练", batch: "开始复习", empty: "今天没有待练的错题。" },
    later: { label: "未到期", batch: "提前练习", empty: "这里还没有未到期的题。" },
    mastered: { label: "已掌握", batch: "重练已掌握", empty: "独立做对 3 次后，题目会来到这里。" }
  };
  let selected = "";
  let expanded = false;

  function element(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function date(label, value) {
    const part = element("span", "review-date", label + " ");
    const day = element("time", "", value);
    day.dateTime = value;
    part.append(day);
    return part;
  }

  function row({ item, stage, due }, day, opts) {
    const card = element("div", "wrow");
    const title = `${LEVELS[item.lv]?.nm || "围棋"} · 第${item.round}轮第${item.guan}关 · 第${item.ti}题`;
    const heading = element("div", "review-heading");
    const progress = element("span", "review-progress", `${stage}/3`);
    progress.dataset.stage = stage;
    progress.setAttribute("role", "img");
    progress.setAttribute("aria-label", `复习进度 ${stage}/3`);
    heading.append(element("strong", "review-title", title), progress);

    const details = element("div", "review-details");
    if (item.reason) details.append(element("span", "review-reason", item.reason));
    if (stage === 3) {
      if (item.last) details.append(date("最近答对", item.last));
    } else if (!due || due === day) {
      details.append(date("今天复习", day));
    } else {
      details.append(date(due < day ? "应复习" : "下次复习", due));
    }
    if (item.d && stage === 3) details.append(date("最近出错", item.d));

    const actions = element("div", "review-actions");
    const practice = element("button", "review-action review-practice", "重练");
    practice.type = "button";
    practice.setAttribute("aria-label", `重练 ${title}`);
    practice.onclick = () => opts.start([item]);
    const replay = element("button", "review-action", "复盘");
    replay.type = "button";
    replay.setAttribute("aria-label", `复盘 ${title}`);
    replay.onclick = () => opts.replay(item);
    actions.append(practice, replay);

    card.append(heading, details, actions);
    card.onclick = event => {
      if (!event.target.closest("button")) opts.start([item]);
    };
    return card;
  }

  function mount(body) {
    body.classList.add("review-list-body");
    body.innerHTML = `
      <p class="hint">分别隔 1、3、7 天独立做对，计入已掌握。走错从头算，看答案当天不推进。</p>
      <div class="review-sections" role="group" aria-label="错题复习状态"></div>
      <div class="review-toolbar">
        <button type="button" id="reviewBatch" class="btn"></button>
        <button type="button" id="wrongMore" aria-controls="wrongList" aria-expanded="false"></button>
      </div>
      <div id="wrongList" class="wrongList"></div>`;
    const buttons = body.querySelector(".review-sections");
    for (const [key, section] of Object.entries(sections)) {
      const button = element("button", "review-section");
      button.type = "button";
      button.dataset.section = key;
      button.setAttribute("aria-controls", "wrongList");
      button.append(element("span", "", section.label), element("b", "review-count"));
      buttons.append(button);
    }
  }

  function render(items, day, opts) {
    const body = document.querySelector("#wrongDetails > .foldbody");
    if (!body.classList.contains("review-list-body")) mount(body);
    const groups = { ready: [], later: [], mastered: [] };
    for (const item of items) {
      const stage = item.stage || 0;
      const due = stage === 3 ? "" : Review.due(item);
      const group = stage === 3 ? "mastered" : !due || due <= day ? "ready" : "later";
      groups[group].push({ item, stage, due });
    }
    for (const group of [groups.ready,groups.later]) group.sort((a,b)=>a.due.localeCompare(b.due));
    groups.mastered.sort((a,b)=>(b.item.last||"").localeCompare(a.item.last||""));
    if (opts.reset || !selected) {
      selected = Object.keys(sections).find(key => groups[key].length) || "ready";
      expanded = false;
    }

    const buttons = body.querySelectorAll(".review-section");
    const toolbar = body.querySelector(".review-toolbar");
    const batch = body.querySelector("#reviewBatch");
    const more = body.querySelector("#wrongMore");
    const list = body.querySelector("#wrongList");

    function showGroup() {
      const section = sections[selected];
      const group = groups[selected];
      buttons.forEach(button => {
        const key = button.dataset.section;
        button.setAttribute("aria-pressed", String(key === selected));
        button.lastElementChild.textContent = groups[key].length;
      });
      toolbar.classList.toggle("hide", !group.length);
      batch.textContent = `${section.batch} · ${group.length} 道`;
      batch.onclick = () => opts.start(group.map(entry => entry.item));
      more.classList.toggle("hide", group.length <= limit);
      more.setAttribute("aria-expanded", String(expanded && group.length > limit));
      more.textContent = expanded ? `只看前 ${limit} 道` : `查看全部 ${group.length} 道`;
      const visible = expanded ? group : group.slice(0, limit);
      const rows = visible.length ? visible.map(entry => row(entry, day, opts)) : [element("p", "review-empty", section.empty)];
      list.replaceChildren(...rows);
    }

    buttons.forEach(button => {
      button.onclick = () => {
        const key = button.dataset.section;
        if (selected === key) return;
        selected = key;
        expanded = false;
        showGroup();
      };
    });
    more.onclick = () => {
      expanded = !expanded;
      showGroup();
    };
    showGroup();
  }

  return { render };
})();
