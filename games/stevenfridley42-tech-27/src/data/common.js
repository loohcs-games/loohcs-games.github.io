// 全時代共通の枠組み（時代に属する言葉は書かない）
(() => {
  G.ABIL = { comp: '作曲', play: '演奏', expr: '表現力', crea: '創造力', soc: '社交性', promo: '宣伝力' };
  G.ABIL_NOTE = { comp: '曲の完成度が上がる', play: '演奏の出来が上がる', expr: '感情が伝わる曲になる', crea: '独創的な曲になりやすい', soc: '人と親しくなりやすい', promo: '曲や名前が広まりやすい' };
  G.RATE = { pop: '人気', art: '芸術性', orig: '独創性', tech: '技術性', emo: '感情表現' };
  G.RATE_COL = { pop: '#e2664b', art: '#8a6bc4', orig: '#3f9c8a', tech: '#4f7fc0', emo: '#d48a2c' };
  G.THEMES = { love: '恋愛', nature: '自然', war: '戦争', friend: '友情', night: '夜', journey: '旅立ち' };
  G.FAME = [
    { at: 0, name: '無名の音楽家' }, { at: 120, name: '地域で知られる音楽家' }, { at: 900, name: '国内で有名な音楽家' },
    { at: 6000, name: '世界的な音楽家' }, { at: 30000, name: '伝説の音楽家' }];
  G.SLOTS = ['朝', '昼', '夜'];
  G.AFF = [[0, '顔見知り'], [5, '知り合い'], [12, '友人'], [25, '親友']];
  G.PHASES = ['構想', '旋律', '仕上げ'];
  G.ERAS = G.ERAS || {};
})();
