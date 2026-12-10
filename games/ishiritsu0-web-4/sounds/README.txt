自分で録った音に差し替えるには
================================
1. 音声ファイル(wav / mp3 / ogg)をこのフォルダ(sounds)に入れる。
2. manifest.json の [ ] の中に、ファイル名を書く。例:
     "slime_press": ["press1.wav", "press2.wav"],
   2つ以上書くと、毎回ランダムに選ばれます。書いていない音は、合成音がそのまま鳴ります。

音の名前
  slime_press   そっと押したとき
  slime_slap    叩いたとき
  slime_release 指をはなしたとき
  slime_grab    つまんだとき
  slime_snap    のばして、はなしたとき
  slime_smear   指でなぞっているとき
  slime_stretch のばしている間ずっと鳴る音(ループします)
  bubble_pop    プチプチが割れたとき
  bubble_soft   割れずにはなしたとき
  bubble_sheet  新しいシートに替えたとき
  memory_squeeze 低反発を握ったとき
  popit_poko    ポップイットを押して裏返したとき
  popit_unpoko  もう一度押してもどしたとき
  popit_whoosh  盤が裏返るとき

注意: index.html をダブルクリックで開く(file://)と、ブラウザの安全のしくみで
自分の音が読めないことがあります。そのときは、このフォルダの1つ上で
  python3 -m http.server 8000
を動かして、ブラウザで http://localhost:8000/ を開いてください。
