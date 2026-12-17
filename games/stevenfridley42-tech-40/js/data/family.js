// ============================================================
// 家族：結婚・子ども・後継者（段階3）
// ============================================================
NA.FAMILY = {
  SPOUSE_TRAITS: {
    supportive: { name: '支えてくれる', desc: 'ストレスの回復 +2。あなたの忙しさにも理解がある。', recover: 2 },
    social: { name: '社交的', desc: '富裕層・文化界の評判がじわじわ上がる。パーティーで頼りになる。', elite: 0.12 },
    frugal: { name: '倹約家', desc: '家族の生活費が2割安くなる。', frugal: 0.8 },
    dreamer: { name: '夢見がち', desc: '暮らしが豪華なほど機嫌がいい（住まいのグレードで幸福度が上下）。', dreamer: true },
  },
  WEDDINGS: [
    { id: 'small', name: '身内だけの式', price: 1000000, desc: '家族と親友だけ。あたたかい一日。', bond: 6 },
    { id: 'normal', name: 'ホテルでの披露宴', price: 5000000, desc: '取引先も招く。業界内の評判 +2', bond: 8, rep: { industry: 2 } },
    { id: 'grand', name: '盛大な披露宴', price: 50000000, desc: '政財界の名士がずらり。世間の目と評判が上がる', bond: 10, rep: { industry: 4, elite: 5, politics: 2 }, attention: 8 },
  ],
  EDU: {
    public: { name: '公立', cost: 20000, grow: 0.06, desc: 'のびのび。お金はかからない。' },
    private: { name: '私立・塾', cost: 120000, grow: 0.1, desc: '能力値が伸びやすい。' },
    elite: { name: '名門・家庭教師', cost: 450000, grow: 0.15, desc: 'よく伸びるが、親子の時間が減ると心が離れやすい。', bondPenalty: 0.4 },
  },
  CHILD_TRAITS: {
    steady: { name: '堅実', desc: '地に足がついている。後継者として安定感がある。', heir: 8 },
    ambitious: { name: '野心家', desc: '会社を大きくしたい。経営の才があるが、親とぶつかることも。', heir: 14 },
    kind: { name: '心やさしい', desc: '人に好かれる。部下からの信頼が厚い。', heir: 6 },
    artist: { name: '芸術肌', desc: '自分の道を歩みたい。会社に入る気はあまりない。', heir: -6 },
    prodigal: { name: '道楽者', desc: 'お金に苦労したことがない。遊びが派手で、週刊誌の常連。', heir: -20 },
  },
  DATE_COST: 50000,
  SEEK_COST: 300000,
  BIRTH_CHANCE: 0.035,
  MAX_CHILDREN: 4,
  CHILD_LIVING: 40000,
  GIFT_TAX: 0.2,
};
