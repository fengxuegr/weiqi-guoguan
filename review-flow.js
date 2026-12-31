/* 错题本与闯关前复习共用一套判题。队列只在当前页内存在，排期和今日名单按孩子保存。 */
function renderWrong(reset = false) {
  const p = prof(), items = p.wrong, day = todayStr();
  const pending = items.filter(w=>w.stage!==3), ready = pending.filter(w=>Review.due(w)<=day);
  $("homeWrong").textContent = ready.length || pending.length;
  $("homeWrongLabel").textContent = ready.length ? " 道今天练" : " 道待复习";
  $("wrongN").textContent = items.length;
  $("wrongDetails").classList.toggle("hide", !items.length);
  $("wrongEmpty").classList.toggle("hide", !!items.length);
  ReviewList.render(items,day,{
    reset,
    start: list => beginReviews(list,false),
    replay: item => ReviewReplay.open(item,()=>{
      if (prof()!==p || !p.wrong.includes(item) || item.stage===3) return;
      Review.seen(item,todayStr());
      save();
      renderWrong();
    })
  });
}
function beginReviews(items, priority) {
  if (!items.length || (!$("play").classList.contains("hide") && !wrongReview)) return;
  SFX.unlock();
  $("medalToast").replaceChildren();
  const batch = { items:items.slice(), index:0, priority, day:todayStr(), profileId:prof().id };
  practiceWrong(items[0],batch);
}
function startChallenge() {
  if (!slotState().active) startRun();
  enterPlay();
}
function reviewBeforeChallenge() {
  const p=prof(), L=slotState(), day=ensureToday();
  // 半题续做优先，不能通过插入复习泄露未完成题目的答案或重置倒计时。
  if (!L.left && !L.moves?.length && !(S.mode==="time" && p.today.sec>=dayQuotaSec())) {
    const items=Review.priority(p,S.sel,day);
    if (items.length) return beginReviews(items,true);
  }
  startChallenge();
}
function endPriority(skip) {
  if (!wrongReview?.batch.priority) return;
  if (skip) {
    Review.daily(prof()).skip=true;
    save();
  }
  hideAnswer();
  startChallenge();
}
function nextReview() {
  if (!wrongReview) return;
  const {batch}=wrongReview;
  if (batch.day!==todayStr() || batch.profileId!==prof().id) return goHome();
  if (++batch.index<batch.items.length) return practiceWrong(batch.items[batch.index],batch);
  if (batch.priority) endPriority(false);
  else goHome();
}
function wrongReviewTip() {
  const {item:w,independent} = wrongReview;
  if (peekAns) return w.stage===3 ? "按编号重走，走错会重新排期。" : "已看答案，今天练习不推进度。";
  if (w.seen===todayStr()) return "今天看过答案，重练不计分，进度不变。";
  if (!independent) return "本次只练习，不计分。可从头再走一次。";
  if (w.stage===3) return "已掌握 · 加练不计分，走错会重新排期。";
  const due=Review.due(w);
  if (todayStr()<due) return "提前练习不计分，"+due.slice(5)+" 再独立挑战。";
  return "整题一次走对，复习进度加一。不计分。";
}
function failReview(r,c) {
  const rev=wrongReview;
  if (rev.missed) return;
  rev.missed=true;
  rev.independent=false;
  Review.fail(rev.item,todayStr(),Review.errorAt(cur,alive[0],step,r,c,rev.orientation));
  $("clock").textContent="0 / 3";
  save();
}
function finishWrongReview() {
  const rev=wrongReview;
  if (!rev || rev.finished || rev.profileId!==prof().id || !prof().wrong.includes(rev.item)) return;
  rev.finished=true;
  $("ansBtn").classList.add("hide");
  const w=rev.item, p=prof(), day=ensureToday();
  Review.daily(p,day).n++;
  const advanced = rev.independent && rev.day===day && Review.pass(w,day);
  if (rev.independent && rev.day===day && w.seen!==day && w.d!==day) {
    awardMedals(p,day,{review:w,mastered:advanced && w.stage===3});
  }
  save();
  showMedalWin("medalToast");
  $("clock").textContent=(w.stage||0)+" / 3";
  let tip;
  if (w.stage===3) tip=advanced ? "三次到期复习全对！已归入「已掌握」。" : "加练完成，保留已掌握记录。";
  else if (rev.day!==day) tip="已跨天，请重新打开这道题再挑战。";
  else tip=(advanced ? "独立答对，进度 "+w.stage+"/3。" : "练习完成，进度不变。")+Review.due(w).slice(5)+" 再练。";
  fb(tip,"ok");
}
function practiceWrong(it,batch) {
  if (!batch) return beginReviews([it],false);
  const q=DATA[it.lv]?.p[it.idx];
  if (!q || batch.profileId!==prof().id || !prof().wrong.includes(it)) return;
  const day=ensureToday();
  if (batch.priority) {
    const log=Review.daily(prof(),day);
    if (day!==batch.day) return goHome();
    if (!log.shown.includes(Review.key(it))) {
      if (log.skip || log.shown.length>=10) return endPriority(false);
      log.shown.push(Review.key(it));
      save();
    }
  }
  hideAnswer();
  const t = it.stage && it.stage<3 && Review.due(it)<=day ? Review.orientation(q) : 0;
  cur=Review.rotate(q,t);
  practiceLine=null;
  practice=true;
  wrongReview={item:it,profileId:prof().id,independent:it.seen!==day,day,batch,orientation:t};
  placed=[]; step=0; answered=false; wrongMarks=[]; firstMove=true;
  stopCd(); stopDayTimer();
  alive=cur.qa?.length ? cur.qa.slice() : [cur.q || []];
  $("home").classList.add("hide");
  $("play").classList.remove("hide");
  $("play").classList.add("reviewing");
  $("whoPanel").classList.add("hide");
  $("whoBtn").setAttribute("aria-expanded","false");
  window.scrollTo(0,0);
  $("fb").classList.remove("hide");
  const label=batch.priority ? "优先复习" : "错题练习";
  const part=batch.items.length>1 ? " "+(batch.index+1)+"/"+batch.items.length : "";
  const detail=LEVELS[it.lv].nm+" · 第 "+(cur.no||it.idx+1)+" 号";
  $("phead").textContent=label+part+" · "+detail;
  $("playScore").classList.add("hide");
  $("playDots").classList.add("hide");
  showQuestionHeading(label+part,detail+" · 不计时");
  $("clock").className="done";
  $("clock").textContent=(it.stage||0)+" / 3";
  $("clock").title="已完成的到期复习次数";
  $("restartGuan").classList.add("hide");
  $("ansBtn").textContent="看答案";
  $("ansBtn").classList.remove("hide");
  $("reviewRetry").onclick=()=>practiceWrong(it,batch);
  $("skipReviews").classList.toggle("hide",!batch.priority);
  $("skipReviews").onclick=()=>endPriority(true);
  hideMask();
  draw();
  fb(wrongReviewTip(),"");
  showNext(batch.index+1<batch.items.length ? "下一题" : batch.priority ? "进入闯关" : "返回错题本",nextReview);
}
