/* 错题以难度和题库下标标识。所有排期按本地日历计算，跨月、跨年不依赖 24 小时的毫秒数。 */
const Review = (() => {
  const intervals = [1, 3, 7];
  const capacity = DATA.reduce((n, level) => n + level.p.length, 0);
  const key = w => (w.lv ? DATA[0].p.length : 0) + w.idx;
  const blank = (d = "") => ({ d, shown: [], skip: false, n: 0 });
  const lines = q => q.qa?.length ? q.qa : [q.q];
  function daily(profile, d = todayStr()) {
    if (profile.review?.d !== d) profile.review = blank(d);
    return profile.review;
  }
  function due(w) {
    if (w.stage === 3) return "";
    const next = shiftDay(w.last || w.d, intervals[w.stage || 0]);
    return w.seen && w.seen >= next ? shiftDay(w.seen, 1) : next;
  }
  function priority(p, lv, day) {
    const log = daily(p,day);
    if (log.skip || log.shown.length >= 10) return [];
    return p.wrong.filter(w => w.lv === lv && w.stage !== 3 && due(w) <= day && !log.shown.includes(key(w)))
      .sort((a,b) => due(a).localeCompare(due(b)) || a.idx-b.idx)
      .slice(0,10-log.shown.length);
  }
  function seen(w, day) {
    if (w.stage !== 3) w.seen = day;
  }
  function fail(w, day, err) {
    w.stage = 0;
    delete w.last;
    if (w.seen !== day) delete w.seen;
    w.d = day;
    w.reason = "落子错误";
    w.err = err;
  }
  function pass(w, day) {
    if (w.stage === 3 || due(w) > day) return false;
    w.stage = (w.stage || 0) + 1;
    w.last = day;
    delete w.seen;
    return true;
  }
  // 旋转、镜像都以完整 19 路为基准，黑白、手序和多解分支顺序不变。
  function transform([r,c,...tail], t) {
    if (t & 4) [r,c] = [c,r];
    return [t & 1 ? 18-r : r, t & 2 ? 18-c : c, ...tail];
  }
  function original(r,c,t) {
    if (t & 1) r = 18-r;
    if (t & 2) c = 18-c;
    return t & 4 ? [c,r] : [r,c];
  }
  function rotate(q,t) {
    if (!t) return q;
    const map = seq => seq.map(p => transform(p,t));
    return {...q,s:map(q.s),q:map(q.q),qa:q.qa?.map(map)};
  }
  function orientation(q) {
    const sig = stones => stones.map(([r,c,v])=>v*400+r*19+c).sort((a,b)=>a-b).join();
    const base = sig(q.s), start = Math.floor(Math.random()*7);
    for (let i=0;i<7;i++) {
      const t = (start+i)%7+1;
      if (sig(q.s.map(p=>transform(p,t))) !== base) return t;
    }
    return 0;
  }
  // 复盘只列当前自动白应下能从头走到底的分支，保留原始下标供历史错点定位。
  function playable(q) {
    const all=lines(q), unique=new Set(), choices=[];
    for (let i=0;i<all.length;i++) {
      const seq=all[i], signature=seq.join();
      if (unique.has(signature)) continue;
      unique.add(signature);
      let current=all;
      for (let st=0;st<seq.length;st+=2) {
        const result=branchStep(current,st,...seq[st],q);
        if (!result.hit || result.white?.join()!==seq[st+1]?.join()) break;
        if (result.done) {
          if (result.step===seq.length) choices.push(i);
          break;
        }
        current=result.alive;
      }
    }
    return choices;
  }
  function errorAt(q,branch,step,r,c,t=0) {
    return [Math.max(0,lines(q).indexOf(branch)),step,...original(r,c,t)];
  }
  function validLog(log) {
    return log && Object.keys(log).length===4 && (log.d==="" || validBackupDate(log.d)) &&
      Array.isArray(log.shown) && log.shown.length<=10 && log.shown.every(n=>backupInt(n) && n<capacity) &&
      new Set(log.shown).size===log.shown.length && typeof log.skip==="boolean" && backupInt(log.n);
  }
  function validItem(w) {
    if (!w || Object.keys(w).some(k=>!["lv","idx","no","reason","d","round","guan","ti","stage","last","seen","err"].includes(k))) return false;
    if (!validBackupDate(w.d) || ![0,1,2,3].includes(w.stage ?? 0)) return false;
    if (w.stage ? !validBackupDate(w.last) || w.last < shiftDay(w.d,[0,1,4,11][w.stage]) : w.last!==undefined) return false;
    if (w.seen!==undefined && (!validBackupDate(w.seen) || w.seen<w.d || w.stage===3)) return false;
    if (w.err===undefined) return true;
    if (!Array.isArray(w.err) || w.err.length!==4 || !w.err.every(backupInt)) return false;
    const [i,st,r,c] = w.err, q = DATA[w.lv]?.p[w.idx];
    return !!q && st%2===0 && r<19 && c<19 && !!lines(q)[i]?.[st];
  }
  // 兼容原有进度码的前五项。新字段仅在有进度或错点时写入。
  function pack(w,date) {
    const row = [w.lv,w.idx,RCODE[w.reason] || 1,dayOffset(w.d,date),w.round || 1];
    if (w.stage || w.seen || w.err) row.push(w.stage||0, w.last ? dayOffset(w.last,date) : -1,
      w.seen ? dayOffset(w.seen,date) : -1, ...(w.err || []));
    return row;
  }
  function unpack(a,date) {
    const [lv,idx,reason,offset,round,stage,last,seen] = a;
    const w = {lv,idx,reason:RNAME[reason] || "落子错误",d:shiftDay(date,-offset),round:round||1,
      guan:Math.floor(idx/N_TI)+1,ti:idx%N_TI+1,no:DATA[lv].p[idx].no};
    if (a.length>5) {
      w.stage=stage;
      if (last!==-1) w.last=shiftDay(date,-last);
      if (seen!==-1) w.seen=shiftDay(date,-seen);
      if (a.length>8) w.err=a.slice(8);
    }
    return w;
  }
  function validRows(rows,date) {
    const ids = new Set();
    return Array.isArray(rows) && rows.length<=capacity && rows.every(a=>{
      if (!Array.isArray(a) || ![4,5,8,12].includes(a.length) || !a.slice(0,5).every(backupInt) ||
          a[0]>1 || a[1]>=bankLenOf(a[0]) || a[3]>365250 ||
          (a.length>5 && !a.slice(6,8).every(n=>Number.isInteger(n) && n>=-1 && n<=365250))) return false;
      const w=unpack(a,date), id=key(w);
      if (ids.has(id)) return false;
      ids.add(id);
      return validItem(w);
    });
  }
  return { capacity,key,blank,daily,due,priority,seen,fail,pass,rotate,orientation,playable,errorAt,validLog,validItem,pack,unpack,validRows };
})();
