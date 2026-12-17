// ============================================================
// 財団・社交クラブ・名誉（段階3）
// ============================================================
NA.FOUNDATION = {
  MIN: 30000000,
  GRANT_RATE: 0.05,   // 年
  THEMES: {
    edu: { name: '教育・奨学', desc: '奨学生が育ち、優秀な人材が会社に来やすくなる。「育てた人材」のレガシー。', rep: { common: 0.6, elite: 0.3 } },
    med: { name: '医学研究', desc: '富裕層と政界の評判。研究が実ると大きな名誉になることがある。', rep: { elite: 0.5, politics: 0.4 } },
    culture: { name: '文化・芸術', desc: '富裕層・文化界の評判が大きく上がる。コレクションとも相性がいい。', rep: { elite: 1.0 } },
    env: { name: '環境・自然', desc: '庶民の評判と、全事業の知名度が少しずつ上がる。', rep: { common: 0.6, elite: 0.2 }, aware: 0.08 },
    local: { name: '地域振興', desc: '灯浦の庶民の評判が大きく上がる。地元への寄付としても数えられる。', rep: { common: 1.0 }, local: true },
    science: { name: '科学技術', desc: '業界内の評判。ゲーム・ITのヒット率が上がる。研究が実ることもある。', rep: { industry: 0.6, elite: 0.2 } },
  },
};

NA.CLUBS = [
  { id: 'rotary', name: '灯浦ロータリー会', icon: '輪', fee: 0, monthly: 50000, work: 0.1, asset: 0,
    req: s => NA.engine.companyValue(s) >= 1e8, reqText: '会社の価値1億円以上',
    rep: { common: 0.15, industry: 0.1 }, meet: ['landlord', 'friend', 'journalist'],
    desc: '地元の商店主や中小企業の社長が集う奉仕クラブ。庶民と業界内の評判がじわじわ上がる。' },
  { id: 'golf', name: '灯浦カントリー倶楽部', icon: '芝', fee: 30000000, monthly: 100000, work: 0.15, asset: 0.8,
    req: s => NA.engine.companyValue(s) >= 5e8, reqText: '会社の価値5億円以上',
    rep: { industry: 0.25 }, health: 0.03, meet: ['banker', 'investor', 'landlord'],
    desc: '会員権は資産として残る（やめると8割戻る）。商談はグリーンの上で決まる。健康にも少し良い。' },
  { id: 'art', name: '白鷺美術会', icon: '鷺', fee: 5000000, monthly: 100000, work: 0.08, asset: 0,
    req: s => (s.collection || []).filter(x => x.cat === 'art' || x.cat === 'antique').length >= 2, reqText: '美術品か骨董を2点以上持っている',
    rep: { elite: 0.3 }, eye: 0.04, meet: ['actress', 'professor'],
    desc: '収集家と学芸員の会。富裕層・文化界の評判と、目利きが伸びる。掘り出し物の噂が入る。' },
  { id: 'yacht', name: '灯浦ヨットクラブ', icon: '帆', fee: 20000000, monthly: 200000, work: 0.08, asset: 0.5,
    req: s => s.personal.villas.includes('villa_sea'), reqText: '海辺の別荘を持っている',
    rep: { elite: 0.15 }, recover: 2, happy: 2, meet: ['investor', 'actress'],
    desc: '週末は海の上。ストレスの回復と幸福度が上がる。' },
  { id: 'salon', name: '月光倶楽部', icon: '月', fee: 100000000, monthly: 500000, work: 0.1, asset: 0.5,
    req: s => NA.engine.personalAssets(s).total >= 1e9 && s.rep.elite >= 30, reqText: '個人資産10億円以上・富裕層の評判30以上',
    rep: { elite: 0.4 }, happy: 2, meet: ['investor', 'actress', 'elder'],
    desc: '紹介制の会員制サロン。富裕層・文化界の評判が大きく上がる。' },
  { id: 'kinkai', name: '錦会（財界クラブ）', icon: '錦', fee: 50000000, monthly: 300000, work: 0.25, asset: 0,
    req: s => (NA.engine.companyValue(s) >= 1e10 && s.rep.industry >= 45) || !!s.flags.kinkaiInvite, reqText: '会社の価値100億円以上・業界内の評判45以上（または紹介）',
    rep: { industry: 0.3, politics: 0.3 }, meet: ['politician', 'elder', 'banker'],
    desc: '灯浦の財界の中枢。業界内と政界の評判が上がる。会長になれば「財界の重鎮」。' },
];

// 名誉の一覧（名誉の画面に並ぶ）。pts はレガシーの点数
NA.HONOR_DEFS = [
  { type: 'rich', name: '長者番付入り', pts: 40, hint: '資産100億円' },
  { type: 'rich2', name: '長者番付・上位', pts: 60, hint: '資産1000億円' },
  { type: 'keieisha', name: '今年の経営者', pts: 40, hint: '会社の価値10億円以上・業界内の評判が高い' },
  { type: 'cover', name: '経済誌の表紙', pts: 40, hint: '取材を受けて、表紙の撮影も受ける' },
  { type: 'konju', name: '紺綬褒章', pts: 30, hint: '寄付の累計1000万円' },
  { type: 'ranju', name: '藍綬褒章', pts: 70, hint: '55歳以上・創業20年・業界内の評判40以上' },
  { type: 'kyokujitsu', name: '旭日小綬章', pts: 120, hint: '65歳以上・会社の価値100億円・政界の評判30以上・不祥事なし' },
  { type: 'citizen', name: '灯浦市名誉市民', pts: 90, hint: '50歳以上・庶民の評判60・地元への寄付1億円' },
  { type: 'statue', name: '公園の銅像', pts: 100, hint: '60歳以上・庶民の評判70・地元への寄付10億円' },
  { type: 'doctor', name: '名誉博士', pts: 50, hint: '母校への寄付10億円、または大学教授の縁と寄付3億円' },
  { type: 'champion', name: 'リーグ優勝', pts: 50, hint: 'スポーツチームで優勝' },
  { type: 'g1', name: 'G1制覇', pts: 50, hint: '持ち馬が12月の大レースで勝つ' },
  { type: 'collector', name: '名コレクター', pts: 30, hint: '同じ種類のコレクションを5点、まとまった価値で' },
  { type: 'museum', name: '美術館への寄贈', pts: 60, hint: '1億円以上の品を美術館に寄贈' },
  { type: 'research', name: '研究の実り', pts: 60, hint: '医学研究・科学技術の財団を続ける' },
  { type: 'foundation10', name: '財団設立10周年', pts: 60, hint: '財団を10年続ける' },
  { type: 'chair', name: '財界の重鎮', pts: 50, hint: '錦会に5年いて会長に選ばれる' },
];
