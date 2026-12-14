// ===== 職業（第11段階）：名声で段階が上がり、各段階で大学・宮廷・教会・街の道から選ぶ。哲学者ルートのみ =====
const JOB_TIERS = [
  { n: '駆け出し', fame: 15 }, { n: '一人前', fame: 50 }, { n: '名のある学者', fame: 110 }, { n: '重鎮', fame: 200 }, { n: '頂点', fame: 320 },
];
const JOB_PATHS = { univ: ['大学', '#3a6ab0'], court: ['宮廷', '#a8302a'], church: ['教会', '#6a4a9a'], city: ['街', '#3a8a4a'] };
const JOB_AT = { univ: ['univ'], court: ['palace', 'court', 'castle'], church: ['church', 'order', 'library'], city: null };
// pay：月給（フローリン）／need：月ごとの務めの回数／req：必要な能力／perk：務めを果たした月の効果
const JOBS = {
  bacc: { t: 0, path: 'univ', name: '学芸学部の講師（バカラリウス）', pay: 6, need: 2, duty: '講義をする', req: {}, perkT: '弁論が伸びる', perk: () => stat('rhet', .4) },
  tutor: { t: 0, path: 'court', name: '貴族の子弟の家庭教師', pay: 9, need: 1, duty: '若さまに教える', req: { rhet: 30 }, perkT: '務めは月1回で済む・お屋敷の人脈', perk: () => { G.p.fame += .5; } },
  copyist: { t: 0, path: 'church', name: '写本室の助手', pay: 4, need: 2, duty: '写本をする', req: {}, perkT: '博識が伸び、嫌疑が下がる', perk: () => { stat('auth', .4); G.p.susp -= 1; } },
  notary: { t: 0, path: 'city', name: '公証人の書記', pay: 7, need: 2, duty: '証書をつくる', req: { logic: 30 }, perkT: '論理が伸びる', perk: () => stat('logic', .4) },
  master: { t: 1, path: 'univ', name: '学芸学部の教師（マギステル）', pay: 14, need: 2, duty: '講義と討論', req: { logic: 35 }, perkT: '毎月 名声+1・町の理性度+1', perk: () => { G.p.fame += 1; addReason(G.p.job.city, 1); } },
  astro: { t: 1, path: 'court', name: '宮廷の占星術師', pay: 18, need: 1, duty: '星を占う', req: { obs: 40 }, perkT: '観察が伸びる／教会との関係-1', perk: () => { stat('obs', .5); G.p.church -= 1; } },
  schoolm: { t: 1, path: 'church', name: '大聖堂付属学校の教師', pay: 11, need: 2, duty: '少年たちに教える', req: { faith: 35 }, perkT: '嫌疑-2・教会との関係+1', perk: () => { G.p.susp -= 2; G.p.church += 1; } },
  physician: { t: 1, path: 'city', name: '都市の侍医', pay: 16, need: 2, duty: '往診する', req: { obs: 40 }, perkT: '健康+3（医術の心得）', perk: () => { G.p.health = Math.min(100, G.p.health + 3); } },
  regent: { t: 2, path: 'univ', name: '神学部の正教授（レゲンス）', pay: 26, need: 2, duty: '講義と討論', req: { logic: 50 }, perkT: '毎月 名声+2・町の理性度+1', perk: () => { G.p.fame += 2; addReason(G.p.job.city, 1); } },
  royaldoc: { t: 2, path: 'court', name: '王の侍医', pay: 32, need: 1, duty: '王を診る', req: { obs: 55 }, perkT: '王の庇護で嫌疑-3', perk: () => { G.p.susp -= 3; } },
  scholast: { t: 2, path: 'church', name: '大聖堂の学頭', pay: 22, need: 2, duty: '学校を監督する', req: { faith: 45 }, perkT: '教会との関係+2・嫌疑-3', perk: () => { G.p.church += 2; G.p.susp -= 3; } },
  jurist: { t: 2, path: 'city', name: '都市の法律顧問', pay: 28, need: 2, duty: '法を鑑定する', req: { rhet: 50 }, perkT: '弁論・論理が伸びる', perk: () => { stat('rhet', .3); stat('logic', .3); } },
  dean: { t: 3, path: 'univ', name: '神学部の学部長', pay: 40, need: 2, duty: '学部会を開く', req: { logic: 60 }, perkT: '毎月 名声+3・博識が伸びる', perk: () => { G.p.fame += 3; stat('auth', .4); } },
  counsel: { t: 3, path: 'court', name: '王の顧問', pay: 48, need: 1, duty: '御前会議に出る', req: { rhet: 60 }, perkT: '嫌疑-4／教会との関係-1', perk: () => { G.p.susp -= 4; G.p.church -= 1; } },
  abbot: { t: 3, path: 'church', name: '修道院長', pay: 34, need: 2, duty: '修道院を治める', req: { faith: 55 }, perkT: '教会との関係+3・嫌疑-4', perk: () => { G.p.church += 3; G.p.susp -= 4; } },
  envoy: { t: 3, path: 'city', name: '自由都市の使節', pay: 44, need: 1, duty: '交渉にあたる', req: { rhet: 55 }, anywhere: true, perkT: '務めはどの町でもできる（旅の多い職）', perk: () => { G.p.fame += 1; } },
  rector: { t: 4, path: 'univ', name: '大学総長（レクトル）', pay: 65, need: 3, duty: '大学を治める', req: { logic: 70 }, perkT: '毎月 名声+4・大学の町すべての理性度+1', perk: () => { G.p.fame += 4; Object.keys(CITIES).filter(id => CITIES[id].academy).forEach(id => addReason(id, 1)); } },
  chancellor: { t: 4, path: 'court', name: '宮廷の大法官', pay: 85, need: 2, duty: '国政をとる', req: { rhet: 70 }, perkT: '嫌疑-6／教会との関係-2', perk: () => { G.p.susp -= 6; G.p.church -= 2; } },
  provost: { t: 4, path: 'church', name: '大聖堂参事会長', pay: 55, need: 2, duty: '参事会を率いる', req: { faith: 65 }, perkT: '教会との関係+4・嫌疑-6', perk: () => { G.p.church += 4; G.p.susp -= 6; } },
  burgher: { t: 4, path: 'city', name: '都市の書記長', pay: 70, need: 2, duty: '市政をとりしきる', req: { logic: 65, rhet: 55 }, perkT: '町の理性度+2・所持金に利子', perk: () => { addReason(G.p.job.city, 2); G.p.money += Math.round(G.p.money * .02); } },
};
const careerOn = () => G && G.p && G.p.route !== 'church';
const jobTier = () => { let t = -1; JOB_TIERS.forEach((T, i) => { if (G.p.fame >= T.fame) t = i; }); return t; };
const jobCities = J => vis().filter(id => !JOB_AT[J.path] || CITIES[id].buildings.some(b => JOB_AT[J.path].includes(b.type)));
const reqOk = J => Object.entries(J.req).every(([k, v]) => G.p.stats[k] >= v);
const reqTxt = J => Object.entries(J.req).map(([k, v]) => `<span class="${G.p.stats[k] >= v ? '' : 'red'}">${STAT_JP[k]}${v}</span>`).join('・');
const payOf = j => Math.round(JOBS[j.id].pay * (j.payMul || 1) * ((G.p.traits || []).includes('merchant') ? 1.2 : 1));
const canDuty = () => { const j = G.p.job; return j && G.p.inTown && (JOBS[j.id].anywhere || G.p.city === j.city); };

// ---------- 務めの出来事（道ごと） ----------
// 選択肢：[ラベル, 効果, 結果の文]。効果 { m:お金, f:名声, s:嫌疑, c:教会, h:健康, st:{能力}, r:町の理性度, p:成功率, fail:{失敗時} }
const DUTY_EV = {
  univ: [
    { t: '講義の最中、学生が手を挙げた。「先生、世界は永遠だという哲学者の説は誤りなのですか？」', c: [['理性の筋道で正面から論じる', { f: 2, s: 2, st: { logic: .4 }, r: 1 }, '教室が熱を帯びた。ただ、誰かが審問官に告げ口するかもしれない。'], ['教父の言葉を引いて慎重に答える', { st: { auth: .4 }, c: 1 }, '無難な答えに、学生は少し物足りなそうだ。'], ['「それは講義のあとで」と個別に答える', { st: { rhet: .3 }, f: 1 }, '熱心な学生が一人、あなたを慕うようになった。']] },
    { t: '学生たちが聴講料を滞納している。', c: [['きっちり取り立てる', { m: 5, f: -1 }, '払ってはもらえたが、評判は少し落ちた。'], ['貧しい学生は免除する', { m: -2, f: 2 }, '「あの先生は情け深い」と噂が広まった。'], ['写本の手伝いで払わせる', { st: { auth: .3 } }, '手伝いのおかげで、写本が一冊仕上がった。']] },
    { t: '試験で、有力な貴族の息子が落第しそうだ。父親の使いが袋を置いていった。', c: [['公正に落とす', { f: 2, st: { logic: .3 } }, '筋を通した。大学の仲間は一目置いた。'], ['袋を受け取り、手心を加える', { m: 15, f: -2, s: 1 }, '懐は温まったが、陰口がささやかれている。'], ['補習をして、自力で合格させる', { st: { rhet: .4 }, h: -3 }, '夜遅くまで教えた。若者はなんとか合格した。']] },
    { t: 'ライバルの教師が、あなたの学生を引き抜こうとしている。', c: [['公開討論を申し込む', { p: .55, f: 4, st: { rhet: .5 }, fail: { f: -3 } }, '討論に勝ち、学生たちは戻ってきた！'], ['講義をもっと面白くする', { st: { rhet: .4 } }, '例え話を増やした講義は評判になった。'], ['放っておく', { f: -1 }, '何人かの学生が去っていった。']] },
    { t: '学寮で学生同士の乱闘が起きた。町の衛兵が乗りこんでくる。', c: [['学生の特権を盾に衛兵を追い返す', { p: .6, f: 2, fail: { s: 2, h: -4 } }, '大学の自治を守った。学生たちは喝采した。'], ['首謀者を差し出す', { c: 1, f: -1 }, '町とは揉めずに済んだが、学生は不満げだ。']] },
  ],
  court: [
    { t: '主君が尋ねた。「次の戦は吉か凶か、申してみよ」――星も脈も、良い兆しを示していない。', c: [['正直に凶と告げる', { p: .6, f: 3, fail: { m: -10, f: -2 } }, '主君はしばし黙り……「よく申した」と出陣を延ばした。'], ['吉と言い換える', { m: 8, s: 1 }, '主君は上機嫌だ。だが、外れたら……。'], ['「星は人の意志を縛りませぬ」と論じる', { st: { logic: .4 }, c: -1 }, '主君は感心したが、司祭は眉をひそめた。']] },
    { t: '廷臣の一人が、ひそかに耳打ちしてきた。「大法官を追い落とす話に、乗らぬか」', c: [['乗る', { p: .5, m: 25, f: 3, fail: { s: 6, f: -6, h: -5 } }, '陰謀は成功し、あなたの懐にも分け前が入った。'], ['断る', {}, '「……聞かなかったことにしよう」'], ['主君に告げ口する', { f: 2, h: -2 }, '主君の信頼は増したが、闇討ちには気をつけねば。']] },
    { t: '宴の席で、奥方が「学者どの、何か一つ詩を」と所望した。', c: [['ラテン語の即興詩を詠む', { p: .5 + 0, f: 3, st: { rhet: .4 }, fail: { f: -2 } }, '拍手喝采。奥方は金の指輪をくださった。'], ['古代の詩人の一節を朗唱する', { st: { auth: .3 }, f: 1 }, '無難にこなした。'], ['学者は詩人ではないと辞退する', { f: -1 }, '少し座が白けた。']] },
    { t: '若さまが勉強を嫌がって逃げ出した。', c: [['鞭で厳しく', { st: { faith: .2 }, f: -1 }, '若さまは泣きながら机に戻った。'], ['鷹狩りに付き合いながら教える', { h: -2, st: { obs: .4 }, f: 1 }, '野山で植物や鳥の名を教えた。若さまは目を輝かせた。'], ['ご褒美の菓子で釣る', { m: -3 }, 'その場は収まったが、くせになりそうだ。']] },
  ],
  church: [
    { t: '若い修道士が、夜中に禁書目録に載った本を読んでいた。', c: [['見なかったことにする', { s: 1, r: 1 }, '若者は感謝の目であなたを見た。'], ['叱って院長に報告する', { c: 2, s: -2 }, '規律は守られた。若者は二度とあなたと目を合わせない。'], ['一緒に読み、どこが問題か教える', { st: { auth: .5 }, s: 3 }, '危ない橋だが、若者はよく学んだ。']] },
    { t: '古い写本に、写し誤りらしい箇所を見つけた。何百年も、誤ったまま写されてきたらしい。', c: [['原典にあたって正す', { st: { auth: .5 }, h: -2 }, '何日もかけて、正しい読みを突き止めた。'], ['誤りに注を付けておく', { st: { logic: .3 } }, '後の読者のための注を書いた。'], ['伝統どおり写す', { c: 1 }, '波風は立たなかった。']] },
    { t: '巡礼が「この聖遺物は本物か」と尋ねてきた。どう見ても豚の骨だ。', c: [['正直に言う', { st: { obs: .3 }, c: -2, f: 1 }, '巡礼は肩を落とした。司祭はあなたをにらんだ。'], ['「信仰こそが尊いのです」とかわす', { st: { faith: .4 } }, '巡礼は満足して帰っていった。'], ['寄進を勧める', { m: 6, c: 1 }, '修道院の金庫が少し潤った。']] },
    { t: '修道院の畑が不作だ。院長が「学者の知恵を」と頼んできた。', c: [['輪作を提案する', { st: { obs: .5 }, f: 1 }, '翌年、収穫は持ち直した。'], ['祈りの行列を勧める', { st: { faith: .4 }, c: 1 }, '皆の心は一つになった。'], ['自分の給金から食糧を買う', { m: -8, c: 2 }, '修道士たちは深く感謝した。']] },
  ],
  city: [
    { t: '商人どうしの争いの鑑定を頼まれた。片方が袋を差し出してくる。', c: [['公正に裁く', { f: 2, st: { logic: .3 } }, '負けた側も、理屈には納得した。'], ['袋を受け取る', { m: 18, s: 1, f: -2 }, '懐は温まったが、町の噂は早い。'], ['和解を勧める', { st: { rhet: .4 }, f: 1 }, '両者は握手して帰っていった。']] },
    { t: '町に熱病が出たという噂が広がっている。', c: [['病人の家を回って調べる', { p: .7, f: 3, st: { obs: .5 }, fail: { h: -10 } }, '病の出どころが井戸だと突き止めた！'], ['市門を閉ざすよう進言する', { f: 1, m: -3 }, '商人たちには恨まれたが、病は広がらなかった。'], ['祈祷を勧める', { st: { faith: .3 } }, '大聖堂で祈りが捧げられた。']] },
    { t: '市参事会が、ユダヤ人の金貸しを追放する決議を出そうとしている。', c: [['法と理にもとると反対する', { p: .5, f: 2, r: 2, fail: { s: 2, f: -2 } }, '決議は見送られた。'], ['黙っている', { f: -1 }, '後味の悪さが残った。'], ['賛成する', { m: 5, c: 1 }, '参事会員たちは満足げだ。']] },
    { t: '市の記録庫で、古い特許状の写しが見つかった。都市の自由を保証する、とある。', c: [['本物か調べる', { st: { auth: .5 } }, '本物だった。参事会は大喜びだ。'], ['都合よく「解釈」してやる', { m: 10, s: 1 }, '参事会は気前よく礼をはずんだ。']] },
  ],
};
function applyEff(e, city) {
  const p = G.p, out = [];
  if (e.m) { p.money = Math.max(0, p.money + e.m); out.push(`${e.m > 0 ? '+' : ''}${e.m}F`); }
  if (e.f) { p.fame = Math.max(0, p.fame + e.f); out.push(`名声${e.f > 0 ? '+' : ''}${e.f}`); }
  if (e.s) { p.susp = clamp(p.susp + e.s, 0, 100); out.push(`嫌疑${e.s > 0 ? '+' : ''}${e.s}`); }
  if (e.c) { p.church += e.c; out.push(`教会${e.c > 0 ? '+' : ''}${e.c}`); }
  if (e.h) { p.health = clamp(p.health + e.h, 0, 100); out.push(`健康${e.h > 0 ? '+' : ''}${e.h}`); }
  if (e.r) { addReason(city, e.r); out.push(`理性度+${e.r}`); }
  for (const k in (e.st || {})) { stat(k, e.st[k]); out.push(`${STAT_JP[k]}+${e.st[k]}`); }
  return out.join('・');
}
function dutyEvent() {
  const j = G.p.job, J = JOBS[j.id], pool = DUTY_EV[J.path];
  j.evSeen = j.evSeen || []; let avail = pool.map((_, i) => i).filter(i => !j.evSeen.includes(i)); if (!avail.length) { j.evSeen = []; avail = pool.map((_, i) => i); }
  const i = pick(avail), E = pool[i]; j.evSeen.push(i);
  showModal({ title: `務め ― ${J.duty}`, scene: J.path === 'univ' ? 'lecture' : J.path === 'church' ? 'scriptorium' : undefined, text: E.t,
    choices: E.c.map(([label, e, msg]) => ({ label: label + (e.p ? `（成功${Math.round(e.p * 100)}%）` : ''), fn: () => { const ok = !e.p || chance(e.p), eff = ok ? e : e.fail || {}; const r = applyEff(eff, j.city); Q.push({ title: ok ? '務めを果たした' : 'しくじった', text: `${ok ? msg : 'うまくいかなかった……'}\n\n${r || '（とくに変化なし）'}` }); } })) });
}
function doDuty() {
  const p = G.p, j = p.job, J = JOBS[j.id];
  if (!canDuty()) return toast(`務めは${cName(j.city)}でしかできない。`);
  if (j.done >= J.need + 1) return toast('今月の務めはもう十分だ。');
  act(5, () => { j.done++; j.total = (j.total || 0) + 1; if (j.done > J.need) p.fame += 1; dutyEvent(); });
}

// ---------- 志願 ----------
function applyJob(id) {
  const p = G.p, J = JOBS[id];
  if (p.jobCd && p.jobCd[id] > timeKey()) return toast('断られたばかりだ。しばらく日を置こう。');
  const key = Object.keys(J.req)[0] || 'auth', prA = clamp(.35 + p.stats[key] / 130 + (p.fame - JOB_TIERS[J.t].fame) / 300, .2, .9);
  const friends = NPCS.filter(d => active(d.id) && N(d.id).city === p.city && N(d.id).aff >= 50);
  const fr = friends.sort((a, b) => N(b.id).aff - N(a.id).aff)[0];
  const fail = () => { p.jobCd = p.jobCd || {}; p.jobCd[id] = timeKey() + 6; Q.push({ title: '不採用', text: `「${J.name}」の職は、ほかの者に決まった。\nしばらくしてから、また志願しよう。` }); };
  const hire = (mul, how) => { const old = p.job; p.job = { id, city: p.city, done: 0, miss: 0, months: 0, payMul: mul, deputy: false }; log(`${cName(p.city)}で「${J.name}」に就いた。`); Q.push({ title: '採用！', scene: J.path === 'univ' ? 'lecture' : undefined, text: `${how}\n\n「${J.name}」に就いた（${cName(p.city)}）。${old ? `\n（前の職「${JOBS[old.id].name}」は辞めた）` : ''}\n\n月給：${payOf(p.job)}フローリン\n務め：${J.duty}を月${J.need}回（${J.anywhere ? 'どの町でも' : cName(p.city) + 'で'}）\n効果：${J.perkT}\n\n務めを怠ると減給、2か月続けて怠ると解任される。遠くへ旅するときは、代理を立てることもできる。` }); };
  showModal({ title: `志願 ― ${J.name}`, text: `${cName(p.city)}の${JOB_PATHS[J.path][0]}で「${J.name}」の席が空いている。\n選考の場で、どう売りこむ？`, choices: [
    { label: `学識と実績を示す（${Math.round(prA * 100)}%）`, cls: 'green', fn: () => act(5, () => chance(prA) ? hire(1, '選考委員たちは、あなたの答えに深くうなずいた。') : fail()) },
    { label: fr ? `${D(fr.id).name}に推薦を頼む（90%）` : '推薦を頼む（この町に親しい人物がいない）', disabled: !fr, fn: () => act(5, () => { if (chance(.9)) { N(fr.id).aff -= 5; hire(1, `${D(fr.id).name}の推薦状が決め手になった。（${D(fr.id).name}への借りができた：友好度-5）`); } else fail(); }) },
    { label: '給料を2割下げてでも、と頼みこむ（95%）', fn: () => act(5, () => chance(.95) ? hire(.8, '「その条件なら」と、すぐに話がまとまった。') : fail()) },
    { label: 'やめておく', cls: 'gray' },
  ] });
}
function quitJob() { const p = G.p, J = JOBS[p.job.id]; showModal({ title: '職を辞する', text: `「${J.name}」を辞めますか？`, choices: [{ label: '辞める', cls: 'red', fn: () => { log(`「${J.name}」を辞した。`); p.job = null; toast('職を辞した。'); } }, { label: 'やめておく', cls: 'gray' }] }); }

// ---------- 月ごとの精算 ----------
function careerMonth() {
  const p = G.p; if (!careerOn()) return;
  const t = jobTier(); p.jobTierSeen = p.jobTierSeen === undefined ? -1 : p.jobTierSeen;
  if (t > p.jobTierSeen) { p.jobTierSeen = t; Q.push({ title: `新しい職に就けるようになった（${JOB_TIERS[t].n}）`, scene: 'lecture', text: `名声が${JOB_TIERS[t].fame}を超え、「${JOB_TIERS[t].n}」の職に志願できるようになった。\n\n${Object.values(JOBS).filter(J => J.t === t).map(J => `・${JOB_PATHS[J.path][0]}：${J.name}（月給${J.pay}F）`).join('\n')}\n\n左の「職」（Uキー）から見られる。` }); }
  const j = p.job; if (!j) return;
  const J = JOBS[j.id], pay = payOf(j);
  let got, msg;
  if (j.deputy) { got = Math.round(pay / 2); msg = `代理に半分を払い、${got}Fを受け取った。`; j.miss = 0; }
  else if (j.done >= J.need) { got = pay; J.perk(); msg = `務めを果たし、月給${got}Fを受け取った。（${J.perkT}）`; j.miss = 0; }
  else if (j.done > 0) { got = Math.round(pay * j.done / J.need * .7); msg = `務めが足りず、減給された。${got}F。`; j.miss = 0; }
  else { got = 0; j.miss++; msg = '務めを怠り、給料は出なかった。'; }
  p.money += got; j.months++; j.done = 0; p.susp = clamp(p.susp, 0, 100);
  log(`【${J.name}】${msg}`);
  if (!j.deputy && j.miss === 1) Q.push({ title: '務めを怠った', text: `「${J.name}」の務めを一度も果たさなかった。給料は出ない。\n来月も怠れば解任される。（${J.anywhere ? 'どの町でもよい' : cName(j.city) + 'へ戻るか'}、代理を立てよう）` });
  if (j.miss >= 2) { p.fame = Math.max(0, p.fame - 5); log(`「${J.name}」を解任された。`); Q.push({ title: '解任', text: `二か月続けて務めを怠ったため、「${J.name}」を解かれた。（名声-5）` }); p.job = null; }
}
(() => { const _mt = monthTick; monthTick = function () { if (G && G.p) careerMonth(); return _mt(); }; })();

// ---------- 画面 ----------
function careerHTML() {
  const p = G.p, j = p.job, t = jobTier();
  let cur = '<div class="jcur none">いまは職に就いていない。名声に応じて、下の職に志願できる。</div>';
  if (j) {
    const J = JOBS[j.id], dots = [...Array(J.need)].map((_, i) => `<i class="${i < j.done ? 'ok' : ''}"></i>`).join('');
    cur = `<div class="jcur" style="--pc:${JOB_PATHS[J.path][1]}"><div class="jch"><span class="jpath">${JOB_PATHS[J.path][0]}</span><b>${J.name}</b><small>${cName(j.city)}・${j.months}か月目</small></div>
      <div class="jrow"><span>月給 <b>${payOf(j)}F</b>${j.payMul < 1 ? '（2割減）' : ''}</span><span>今月の務め <span class="jdots">${dots}</span> ${j.done}/${J.need}（「${J.duty}」）</span></div>
      <div class="jrow"><span>効果：${J.perkT}</span>${j.miss ? '<span class="red">先月、務めを怠った（今月も怠ると解任）</span>' : ''}</div>
      <div class="jbtn">${j.deputy ? '<span class="dim">代理が務めている（給料は半分・効果なし）</span>' : canDuty() ? `<button class="btn green" data-j="duty" ${j.done >= J.need + 1 ? 'disabled' : ''}>${J.duty}${j.done >= J.need ? '（もう一度：名声+1）' : ''}</button>` : `<button class="btn" data-j="go">${cName(j.city)}へ戻る</button>`}
      <button class="btn" data-j="dep">${j.deputy ? '代理をやめて自分で務める' : '代理を立てる（給料の半分）'}</button><button class="btn gray" data-j="quit">辞める</button></div></div>`;
  }
  const tiers = JOB_TIERS.map((T, ti) => {
    const open = ti <= t, jobs = Object.entries(JOBS).filter(([, J]) => J.t === ti);
    return `<div class="jtier ${open ? '' : 'lock'}"><div class="jth"><b>段階${ti + 1}　${T.n}</b><small>名声${T.fame}以上${open ? '' : `（いま${Math.round(p.fame)}）`}</small></div><div class="jlist">${jobs.map(([id, J]) => {
      const cs = jobCities(J), hereOk = p.inTown && cs.includes(p.city), ok = open && reqOk(J), mine = j && j.id === id;
      const near = cs.slice().sort((a, b) => estWeeks(a) - estWeeks(b))[0];
      return `<div class="jjob ${mine ? 'mine' : ''}" style="--pc:${JOB_PATHS[J.path][1]}"><span class="jpath">${JOB_PATHS[J.path][0]}</span><b>${J.name}</b><div>月給 ${J.pay}F・務め 月${J.need}回</div><div class="dim">${J.perkT}</div><div>${Object.keys(J.req).length ? '条件：' + reqTxt(J) : '条件なし'}</div><div class="dim jcs">${J.path === 'city' ? 'どの町にもある' : cs.map(cName).join('・')}</div>
        ${mine ? '<div class="jmine">いまの職</div>' : !open ? '' : !reqOk(J) ? '<div class="red">能力が足りない</div>' : hereOk ? `<button class="btn sm green" data-ap="${id}">この町で志願する</button>` : `<button class="btn sm" data-goto="${near}">${cName(near)}へ向かう</button>`}</div>`;
    }).join('')}</div></div>`;
  }).join('');
  return `<div class="jwrap">${cur}<div class="jintro">名声が上がると、より高い職に志願できる。どの道を選ぶかで、給料・務め・効果が違う。</div>${tiers}</div>`;
}
(() => {
  const _rp = renderPanel;
  renderPanel = function () {
    if (UI.panel === 'career' && !UI.building) {
      const el = $('#panel'); el.classList.remove('hidden');
      el.innerHTML = `<div class="winwrap"><div class="win career"><div class="whead">${ICO('univ')}<span>職</span><button class="x" onclick="closePanel()">×</button></div><div class="wbody">${careerHTML()}</div></div></div>`;
      el.querySelectorAll('[data-ap]').forEach(b => b.onclick = () => applyJob(b.dataset.ap));
      el.querySelectorAll('[data-goto]').forEach(b => b.onclick = () => { UI.panel = null; render(); travelTo(b.dataset.goto); });
      const on = (k, fn) => { const b = el.querySelector(`[data-j="${k}"]`); if (b) b.onclick = fn; };
      on('duty', doDuty); on('quit', quitJob); on('go', () => { UI.panel = null; render(); travelTo(G.p.job.city); });
      on('dep', () => { G.p.job.deputy = !G.p.job.deputy; toast(G.p.job.deputy ? '代理を立てた。旅のあいだも職は守られる（給料は半分）。' : '自分で務めることにした。'); render(); });
      return;
    }
    _rp();
  };
  const _hud = renderHUD;
  renderHUD = function () {
    _hud();
    if (!careerOn()) return;
    const col = document.querySelector('#hud .leftcol'); if (!col || col.querySelector('[data-act="panel:career"]')) return;
    const j = G.p.job, pend = j && !j.deputy && j.done < JOBS[j.id].need, avail = !j && jobTier() >= 0;
    const b = document.createElement('button'); b.className = 'lc' + (UI.panel === 'career' ? ' on' : ''); b.dataset.act = 'panel:career';
    b.innerHTML = `${ICO('univ')}<span>職</span><kbd>U</kbd>${pend || avail ? '<i class="qdot"></i>' : ''}`; col.appendChild(b);
  };
  const _hk = onHotkey;
  onHotkey = function (k) { if (k === 'u' && careerOn() && !G.over && $('#modal').classList.contains('hidden') && $('#title').classList.contains('hidden') && !(typeof MG !== 'undefined' && MG.on)) return togglePanel('career'); return _hk(k); };
})();
