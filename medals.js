/* 勋章按孩子保存。earned 的插入顺序就是获得顺序，空日期标记旧进度补发。 */
const Medals = (() => {
  const groups = ["闯关", "实力", "坚持", "成长"];
  const list = [];
  const add = (id, name, group, rule, metric, goal) => list.push({ id, name, group, rule, metric, goal });
  // 进度码按此顺序保存编号，已发布的编号保持稳定。
  const names = [
    ["初露锋芒","渐入佳境","小有所成","驾轻就熟","融会贯通","炉火纯青","出类拔萃","登堂入室","级位圆满"],
    ["破竹之势","落子有声","棋高一着","妙手连珠","登峰造极","段位圆满"]
  ];
  const key = (g, r) => (g ? "d" : "k") + r;
  names.forEach((arr,g) => arr.forEach((name,i) =>
    add(key(g,i+1), name, 0, (g ? "段位" : "级位") + "第 " + (i+1) + " 轮通关")));
  add("perfect","十全十美",1,"一关 10 题全对");
  [30,50,100].forEach((n,i) => add("streak"+n, ["连战连捷","势如破竹","百发百中"][i],1,"连续答对 "+n+" 题","streak",n));
  add("clean10","稳如磐石",1,"连续 10 关一次通过","clean",10);
  [7,30,100,365].forEach((n,i) => add("days"+n,["七日之约","日积月累","百日磨剑","持之以恒"][i],2,"累计练习 "+n+" 天","days",n));
  [10,50,100].forEach((n,i) => add("fix"+n,["知错能改","查漏补缺","百炼成钢"][i],3,"累计掌握 "+n+" 道不同错题","fixed",n));
  add("comeback","迎难而上",3,"未过关后重做本关，全对通过");
  const byId = Object.fromEntries(list.map(m => [m.id, m]));
  const own = (obj,id) => Object.prototype.hasOwnProperty.call(obj,id);
  const blank = () => ({earned:{},streak:0,clean:0,days:0,last:"",fixed:[],
    retry:[false,false],partial:[false,false],skipRound:[false,false]});
  const dateOK = d => typeof d === "string" && (d === "" ||
    (/^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10) === d));
  function valid(m) {
    const record = o => o && typeof o === "object" && !Array.isArray(o);
    return record(m) && Object.keys(m).length === Object.keys(blank()).length && record(m.earned) &&
      Object.entries(m.earned).every(([id,d]) => own(byId,id) && dateOK(d)) &&
      ["streak","clean","days"].every(k => Number.isSafeInteger(m[k]) && m[k] >= 0 && m[k] <= 2147483647) &&
      dateOK(m.last) && Array.isArray(m.fixed) && m.fixed.length <= 100 &&
      new Set(m.fixed).size === m.fixed.length && m.fixed.every(n => Number.isInteger(n) && n >= 0 && n < DATA[0].n+DATA[1].n) &&
      ["retry","partial","skipRound"].every(k => Array.isArray(m[k]) && m[k].length === 2 && m[k].every(v => typeof v === "boolean"));
  }
  function migrate(p) {
    const m = blank();
    // 旧版允许手动定位。轮次进度要有足够的实际过关数支持，不能直接按 bestRound 发奖。
    let required = 0;
    const completed = p.lv.map((l,g) => {
      // 正常开始会累加 plays，只有全部通关后才能重刷。手动定位可能仍为 0。
      const max = names[g].length;
      const cleared = l.done === DATA[g].n || (l.plays > 1 && l.bestRound === max);
      const n = !l.plays ? 0 : cleared ? max : Math.min(max, Math.max(0,l.round-1));
      required += 5*n*(n+1);
      m.partial[g] = l.guanDone > 0;
      m.retry[g] = l.wrong >= 2;
      m.skipRound[g] = l.done > 0 && (!l.plays || p.stat.guans < 5*(l.round-1)*l.round + Math.floor(l.done/10));
      return n;
    });
    if (p.stat.guans >= required) completed.forEach((n,g) => {
      for (let r=1; r<=n; r++) m.earned[key(g,r)] = "";
    });
    const dates = Object.keys(p.hist).filter(d => d && dateOK(d) && p.hist[d]?.n > 0);
    if (p.today.n > 0 && p.today.d && dateOK(p.today.d) && !dates.includes(p.today.d)) dates.push(p.today.d);
    dates.sort();
    m.days = dates.length;
    m.last = dates[m.days-1] || "";
    for (const a of list) if (a.metric === "days" && m.days >= a.goal) m.earned[a.id] = dates[a.goal-1];
    return m;
  }
  function pack(m) {
    return [Object.entries(m.earned).map(([id,d]) => [list.indexOf(byId[id]),d]),m.streak,m.clean,m.days,m.last,m.fixed,
      m.retry,m.partial,m.skipRound];
  }
  function unpack(a) {
    if (!Array.isArray(a) || a.length !== 9 || !Array.isArray(a[0]) || a[0].length > list.length) return null;
    const [entries,streak,clean,days,last,fixed,retry,partial,skipRound] = a;
    const earned = {};
    for (const pair of entries) {
      if (!Array.isArray(pair) || pair.length !== 2 || !Number.isInteger(pair[0])) return null;
      const id = list[pair[0]]?.id;
      if (!id || own(earned,id)) return null;
      earned[id] = pair[1];
    }
    const m = {earned,streak,clean,days,last,fixed,retry,partial,skipRound};
    return valid(m) ? m : null;
  }
  function resetPosition(m,g,done) {
    m.streak = m.clean = 0;
    m.retry[g] = false;
    m.partial[g] = done%10 !== 0;
    m.skipRound[g] = done > 0;
  }
  const count = (m,metric) => metric === "fixed" ? m.fixed.length : m[metric];
  function record(m,date,{g,ok,result,wrong,review,mastered}) {
    const added = [];
    function grant(id) {
      if (own(m.earned,id)) return;
      m.earned[id] = date;
      added.push(id);
    }
    if (date > m.last) { m.days++; m.last = date; }
    if (review) {
      const n = (review.lv ? DATA[0].n : 0) + review.idx;
      if (mastered && m.fixed.length < 100 && !m.fixed.includes(n)) m.fixed.push(n);
    } else {
      m.streak = ok ? m.streak+1 : 0;
      if (wrong >= 2) { m.retry[g] = true; m.clean = 0; }
      if (result) {
        if (result.kind !== "fail") {
          if (!m.partial[g] && !result.wrong) {
            grant("perfect");
            if (m.retry[g]) grant("comeback");
          }
          m.clean = m.retry[g] || m.partial[g] ? 0 : m.clean+1;
          m.retry[g] = false;
          if (result.doneRound) {
            if (!m.skipRound[g]) grant(key(g,result.doneRound));
            m.skipRound[g] = false;
          }
        }
        m.partial[g] = false;
      }
    }
    for (const a of list) if (a.metric && count(m,a.metric) >= a.goal) grant(a.id);
    return added;
  }
  const remainingText = {
    streak: n => `再连续答对 ${n} 题`,
    clean: n => `接下来 ${n} 关都要一次通过`,
    days: n => `再练习 ${n} 天`,
    fixed: n => `再掌握 ${n} 道不同的错题`
  };

  function nextMedal({medals: m, lv}, selected) {
    let next;
    function offer(id, ratio, hint) {
      if (!own(m.earned,id) && (!next || ratio > next.ratio)) {
        next = {medal: byId[id], ratio, hint};
      }
    }

    offer("perfect",0,"闯关时每题都要一次走对");
    const levels = [selected, 1-selected];
    for (const g of levels) {
      const l = lv[g], label = LEVELS[g].nm;
      const target = Math.min(l.round * ROUND_UNIT, DATA[g].p.length);
      if (l.done >= target) continue;

      const correct = !m.partial[g] && l.wrong === 0 ? l.guanDone : 0;
      const left = N_TI - correct;
      const finishGuan = `${label}本关再答对 ${left} 题`;
      // 迎难而上还要求这关先失败过一次。
      if (m.retry[g]) offer("comeback",(N_TI + correct)/(2*N_TI),
        correct ? finishGuan : `${label}重做本关，答对全部 ${N_TI} 题`);
      if (correct) offer("perfect",correct/N_TI,finishGuan);

      if (!m.skipRound[g]) {
        const total = Math.ceil(target/N_TI);
        const passed = Math.floor((l.done-l.guanDone)/N_TI);
        offer(key(g,l.round),passed/total,`本轮再通过 ${total-passed} 关`);
      }
    }

    for (const medal of list) {
      if (!medal.metric) continue;
      const current = count(m,medal.metric), left = medal.goal-current;
      offer(medal.id,Math.min(1,current/medal.goal),
        left > 0 ? remainingText[medal.metric](left) : "再练一题即可获得");
    }
    // 跳过的轮次或已经结束的轮次也能补做，从该轮第 1 关开始。
    for (const g of levels) names[g].forEach((_,i) => {
      const round = i+1;
      const total = Math.ceil(Math.min(round * ROUND_UNIT, DATA[g].p.length)/N_TI);
      offer(key(g,round),0,`从本轮第 1 关开始，完成全部 ${total} 关`);
    });
    offer("comeback",0,`没过关后，重做这关并答对全部 ${N_TI} 题`);
    return next;
  }

  function renderNext(profile, selected) {
    const earned = Object.keys(profile.medals.earned).length;
    document.getElementById("wallProgress").innerHTML =
      `<progress value="${earned}" max="${list.length}" aria-label="勋章收集进度"></progress>`;
    const box = document.getElementById("wallNext");
    const next = nextMedal(profile,selected);
    if (!next) {
      box.innerHTML = '<p class="wall-complete">全部勋章已集齐！</p>';
      return;
    }
    const {medal, hint} = next;
    box.innerHTML = `<button type="button" class="wall-next-card" data-medal="${medal.id}" aria-haspopup="dialog">
      ${medalArt(medal.id,true)}
      <span class="wall-next-text">
        <strong>即将获得 · ${medal.name}</strong>
        <span>${medal.rule}</span>
        <small>${hint}</small>
      </span>
    </button>`;
  }

  return { groups,list,byId,own,blank,valid,migrate,pack,unpack,resetPosition,record,count,renderNext };
})();
