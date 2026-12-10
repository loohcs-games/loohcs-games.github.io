#!/usr/bin/env python3
"""
世界地図データ（data/worldmap.js）を作るツール。ふだんは使わなくてよい。

元データ：Natural Earth の ne_50m_admin_0_countries.geojson（パブリックドメイン）
  https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson

使い方（ターミナルで）：
  python3 tools/make_worldmap.py ダウンロードした.geojson data/worldmap.js

やっていること：
  1. 国ごとに、ゲームのどの地域に入るかを決める（下の REGION_OF / SPLIT）
  2. 中国・インド・ロシア・日本・マレーシアは、経度・緯度の線で切って複数の地域に分ける
  3. 太平洋が真ん中になるように並べ、ミラー図法で平面にする
  4. 点を間引いて軽くし、地域ごとの SVG の形（path）として書き出す
国の割りふりを変えたいときは REGION_OF を書きかえて、もう一度実行する。
"""
import json, math, sys

# ---- 国（ADM0_A3 の3文字）→ ゲームの地域 ----
REGION_OF = {}
def put(region, codes):
    for c in codes.split():
        REGION_OF[c] = region
put('hispania', 'ESP PRT AND')
put('gallia', 'FRA BEL LUX CHE MCO')
put('britannia', 'GBR IRL IMN GGY JEY')
put('germania', 'DEU POL NLD CZE AUT SVK LIE')
put('italia', 'ITA SMR VAT MLT')
put('greece', 'GRC BGR ROU SRB HUN HRV SVN BIH MNE ALB MKD KOS')
put('pontic', 'UKR MDA')
put('scandinavia', 'SWE NOR DNK FIN ISL FRO ALD')
put('rus', 'BLR LTU LVA EST')
put('anatolia', 'TUR CYP CYN GEO ARM')
put('levant', 'SYR LBN ISR PSX JOR')
put('mesopot', 'IRQ KWT')
put('arabia', 'SAU YEM OMN ARE QAT BHR')
put('egypt', 'EGY')
put('africa', 'TUN LBY')
put('maghreb', 'MAR SAH DZA')
put('nubia', 'SDN SDS ETH ERI DJI')
put('sahel', 'SEN GMB GNB GIN SLE LBR CIV GHA TGO BEN NGA NER MLI BFA MRT TCD CPV')
put('east_africa', 'KEN TZA UGA RWA BDI SOM SOL')
put('south_africa', 'CMR CAF COG COD GAB GNQ AGO ZMB MWI MOZ ZWE BWA NAM ZAF LSO SWZ MDG STP COM MUS SYC')
put('persia', 'IRN AZE')
put('khorasan', 'AFG TKM UZB TJK')
put('steppe_w', 'KAZ KGZ')
put('mongolia', 'MNG')
put('tibet', 'NPL BTN')
put('indus', 'PAK')
put('ganges', 'BGD KAS')
put('deccan', 'LKA MDV')
put('china_s', 'TWN HKG MAC')
put('korea', 'KOR PRK')
put('indochina', 'MMR THA LAO KHM VNM SGP')
put('nusantara', 'IDN PHL BRN TLS')
put('n_america', 'USA CAN GRL SPM BMU')
put('mesoamerica', 'MEX GTM BLZ HND SLV NIC CRI PAN CUB JAM HTI DOM PRI BHS TCA CYM VGB VIR AIA ATG KNA DMA '
                   'LCA VCT GRD BRB TTO ABW CUW SXM MAF BLM MSR')
put('andes', 'COL VEN GUY SUR ECU PER BOL BRA PRY URY ARG CHL FLK')
put('oceania', 'AUS NZL PNG SLB VUT NCL FJI')
DROP = set('ATA ATF HMD SGS IOT IOA'.split())   # 南極や遠い小島は描かない

# ---- 国を線で切って分ける（上から順に。最後の [] は「のこり全部」）----
# 条件の書き方： ('lon','<',60) = 経度60度より西 / ('lat','>',33) = 緯度33度より北
#               ('line', A, B, C) = 経度*A + 緯度*B > C となる側（ななめの線で切る）
# 経度は太平洋中心に並べかえたあとの値（西経26度より西は +360）
SPLIT = {
    'RUS': [('rus', [('lon', '<', 60)]), ('siberia', [])],
    'CHN': [('manchuria', [('lon', '>', 119.5), ('lat', '>', 38.8)]),
            ('tarim', [('line', -0.75, 1, -31.5), ('lat', '>', 35.6)]),      # 新疆：(90,36)-(98,42)の線より北西
            ('mongolia', [('lon', '<', 107), ('lat', '>', 39.3)]),            # 内モンゴル西部・河西
            ('mongolia', [('lon', '>', 107), ('line', -0.3, 1, 7.3)]),       # 内モンゴル東部
            ('tibet', [('lon', '<', 102.5), ('lat', '>', 27.9)]),             # チベット・青海・四川西部
            ('china_n', [('line', 0.08, 1, 42.0)]),                            # 秦嶺・淮河の線より北
            ('china_s', [])],
    'IND': [('ganges', [('line', 0.12, 1, 31.6)]), ('deccan', [])],     # ナルマダ川あたりより北
    'JPN': [('japan_e', [('line', 2.9, 1.6, 2.9 * 136.7 + 1.6 * 37.5)]), ('japan_w', [])],   # 能登〜伊勢湾の東
    'MYS': [('indochina', [('lon', '<', 105)]), ('nusantara', [])],
}

# ---- 地域の名前を置く場所（経度, 緯度）。国から遠くはなれた島の割りふりにも使う ----
SEED = {
    'hispania': (-4, 40), 'gallia': (2.5, 46.5), 'britannia': (-2, 53.5), 'germania': (14, 51.5),
    'italia': (12.5, 42.5), 'greece': (23, 43.5), 'pontic': (32, 48.5), 'scandinavia': (16, 63),
    'rus': (42, 57), 'anatolia': (34, 39), 'levant': (37.5, 33), 'mesopot': (44, 33), 'arabia': (46, 23),
    'egypt': (30, 26), 'africa': (15, 29), 'maghreb': (1, 30), 'nubia': (34, 12), 'sahel': (2, 13),
    'east_africa': (36, -3), 'south_africa': (23, -12), 'persia': (53, 32), 'khorasan': (64, 37),
    'steppe_w': (68, 48), 'tarim': (84, 40), 'mongolia': (104, 46), 'tibet': (89, 32), 'indus': (69, 29),
    'ganges': (81, 25), 'deccan': (77, 15), 'china_n': (113, 37), 'china_s': (110, 27), 'manchuria': (127, 46),
    'korea': (127.5, 37.5), 'japan_w': (133, 34), 'japan_e': (140, 38), 'indochina': (101, 17),
    'nusantara': (115, -1), 'n_america': (-100, 45), 'mesoamerica': (-95, 18), 'andes': (-60, -12),
    'siberia': (105, 64), 'oceania': (135, -25),
}

SEAM = -26          # この経度より西は右側（+360）に置く
W = 1600            # 地図の幅
LAT_TOP, LAT_BOT = 84, -57
TOL = 0.55          # 点を間引く細かさ（大きいほど軽く、角ばる）
MIN_AREA = 0.6      # これより小さい島は描かない（地図上の面積）


def shift(lon):
    return lon + 360 if lon < SEAM else lon

K = W / 360.0
R = K * 180 / math.pi
def miller(lat):
    lat = max(min(lat, 89), -89)
    return 1.25 * math.log(math.tan(math.pi / 4 + 0.4 * math.radians(lat)))
Y0 = miller(LAT_TOP)
H = int(round(R * (Y0 - miller(LAT_BOT))))
def proj(lon, lat):
    return ((lon - SEAM) * K, R * (Y0 - miller(lat)))


def ring_area(pts):
    a = 0
    for i in range(len(pts)):
        x1, y1 = pts[i - 1]; x2, y2 = pts[i]
        a += x1 * y2 - x2 * y1
    return abs(a) / 2

def ring_center(pts):
    return (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))

def side(p, cond):
    """条件を満たす側なら正の値"""
    if cond[0] == 'line':
        return cond[1] * p[0] + cond[2] * p[1] - cond[3]
    v = p[0] if cond[0] == 'lon' else p[1]
    return cond[2] - v if cond[1] == '<' else v - cond[2]

def clip(pts, cond, invert=False):
    """Sutherland–Hodgman：半平面で多角形を切る"""
    out = []
    f = (lambda p: -side(p, cond)) if invert else (lambda p: side(p, cond))
    for i in range(len(pts)):
        cur, prev = pts[i], pts[i - 1]
        fc, fp = f(cur), f(prev)
        if (fc > 0) != (fp > 0):
            t = fp / (fp - fc)
            out.append((prev[0] + t * (cur[0] - prev[0]), prev[1] + t * (cur[1] - prev[1])))
        if fc > 0:
            out.append(cur)
    return out

def split_ring(pts, rules):
    """rules を上から順にあてはめ、[(地域, 多角形), ...] を返す"""
    rest, out = [pts], []
    for region, conds in rules:
        if not conds:
            out += [(region, p) for p in rest]
            return out
        new_rest = []
        for p in rest:
            take = p
            for c in conds:
                take = clip(take, c) if len(take) >= 3 else []
            if len(take) >= 3:
                out.append((region, take))
            # のこり = p から「conds をすべて満たす部分」を引いたもの
            acc = p
            for c in conds:
                if len(acc) < 3:
                    break
                miss = clip(acc, c, invert=True)
                if len(miss) >= 3:
                    new_rest.append(miss)
                acc = clip(acc, c)
        rest = new_rest
    return out

def dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])

def nearest_seed(c, among=None):
    best, bd = None, 1e9
    for r, s in SEED.items():
        if among and r not in among:
            continue
        d = dist(c, (shift(s[0]), s[1]))
        if d < bd:
            best, bd = r, d
    return best, bd

def simplify(pts, tol):
    """Douglas–Peucker（閉じた輪）"""
    if len(pts) < 5:
        return pts
    def dp(a):
        if len(a) < 3:
            return a
        (x1, y1), (x2, y2) = a[0], a[-1]
        dx, dy = x2 - x1, y2 - y1
        L = math.hypot(dx, dy) or 1e-9
        idx, md = 0, -1
        for i in range(1, len(a) - 1):
            d = abs(dy * a[i][0] - dx * a[i][1] + x2 * y1 - y2 * x1) / L
            if d > md:
                idx, md = i, d
        if md > tol:
            return dp(a[:idx + 1])[:-1] + dp(a[idx:])
        return [a[0], a[-1]]
    far = max(range(len(pts)), key=lambda i: dist(pts[0], pts[i]))
    return dp(pts[:far + 1])[:-1] + dp(pts[far:] + [pts[0]])[:-1]


def simplify_open(pts, tol):
    """Douglas–Peucker（両はしを残す折れ線）"""
    if len(pts) < 3:
        return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dx, dy = x2 - x1, y2 - y1
    L = math.hypot(dx, dy)
    idx, md = 0, -1
    for i in range(1, len(pts) - 1):
        d = abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / L if L > 1e-9 else dist(pts[i], pts[0])
        if d > md:
            idx, md = i, d
    if md > tol:
        return simplify_open(pts[:idx + 1], tol)[:-1] + simplify_open(pts[idx:], tol)
    return [pts[0], pts[-1]]


def main(src, dst):
    data = json.load(open(src, encoding='utf-8'))
    paths = {r: [] for r in SEED}
    pieces_all = []
    unknown = []
    for f in data['features']:
        code = f['properties']['ADM0_A3']
        if code in DROP:
            continue
        g = f['geometry']
        polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
        # 外側の輪だけ使う（穴は描かない）。継ぎ目をまたぐ島（グリーンランドなど）が割れないよう、
        # 輪の真ん中がどちら側かで、輪ごとまとめて右（+360）か左に置く
        rings = []
        for poly in polys:
            r = [(x, y) for x, y in poly[0]]
            if ring_center(r)[0] < SEAM:
                r = [(x + 360, y) for x, y in r]
            rings.append(r)
        main_ring = max(rings, key=ring_area)
        mc = ring_center(main_ring)
        for r in rings:
            c = ring_center(r)
            if c[1] < -58:
                continue
            stray = dist(c, mc) > 30          # 本土から遠い島（フランス領ギアナ、アラスカなど）
            if code in SPLIT and not stray:
                pieces = split_ring(r, SPLIT[code])
            elif code in REGION_OF and not stray:
                pieces = [(REGION_OF[code], r)]
            else:
                # 本土から遠い島：まず同じ国の地域から近いものを選ぶ（千島列島→シベリア、アラスカ→北アメリカ）。
                # それでも遠すぎる島（フランス領ギアナなど）は、いちばん近い地域に入れる
                own = set(x[0] for x in SPLIT[code]) if code in SPLIT else ({REGION_OF[code]} if code in REGION_OF else None)
                reg, d = nearest_seed(c, own) if own else (None, 1e9)
                if d > 60:
                    if own and ring_area([proj(x, y) for x, y in r]) < 30:
                        continue      # 遠い小さな島（ハワイ、アリューシャン列島の西のはしなど）は描かない
                    reg, d = nearest_seed(c)
                    if d > 45:
                        continue
                if code not in REGION_OF and code not in SPLIT:
                    unknown.append(code)
                pieces = [(reg, r)]
            for reg, p in pieces:
                p = [(x, y) for x, y in p if LAT_BOT - 5 < y < LAT_TOP + 5]
                if len(p) < 3 or ring_area([proj(x, y) for x, y in p]) < MIN_AREA:
                    continue
                pieces_all.append((reg, code, p))

    # ---- 塗り（地域ごと）----
    for reg, code, p in pieces_all:
        s = simplify([proj(x, y) for x, y in p], TOL)
        if len(s) >= 3:
            paths[reg].append(s)

    # ---- 線：同じ辺を使っている地域・国を調べて、地域の境目・海岸・国境に分ける ----
    def key(pt):
        return (round(pt[0], 5), round(pt[1], 5))
    edges = {}
    for reg, code, p in pieces_all:
        for i in range(len(p)):
            a, b = key(p[i - 1]), key(p[i])
            if a == b:
                continue
            k = (a, b) if a < b else (b, a)
            edges.setdefault(k, []).append((reg, code))
    outline = {r: [] for r in SEED}     # 地域のふち（となりの地域との境目 ＋ 海岸）
    country = []                        # 同じ地域の中の国境（細い線）

    def inside(pt, poly):
        x, y = pt; c = False
        for i in range(len(poly)):
            (x1, y1), (x2, y2) = poly[i - 1], poly[i]
            if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
                c = not c
        return c
    by_country = {}
    for reg, code, p in pieces_all:
        by_country.setdefault(code, []).append((reg, p))
    def on_cut(code, a, b):
        for _, conds in SPLIT.get(code, []):
            for c in conds:
                if abs(side(a, c)) < 1e-6 and abs(side(b, c)) < 1e-6:
                    return c
        return None
    verts = {}
    for reg, code, p in pieces_all:
        verts.setdefault(code, set()).update(key(q) for q in p)
    def region_at(code, pt):
        for reg, p in by_country[code]:
            if inside(pt, p):
                return reg
        return None

    for k, users in edges.items():
        regs = set(u[0] for u in users)
        cut = on_cut(users[0][1], k[0], k[1]) if len(users) == 1 else None
        if cut:
            # 国を切った線の上の辺：とちゅうの点で区切り、それぞれ両がわの地域を調べる（同じ地域なら線を描かない）
            code = users[0][1]
            (x1, y1), (x2, y2) = k
            L = math.hypot(x2 - x1, y2 - y1) or 1e-9
            ts = [0.0, 1.0]
            for q in verts[code]:
                if abs(side(q, cut)) < 1e-6:
                    tq = ((q[0] - x1) * (x2 - x1) + (q[1] - y1) * (y2 - y1)) / (L * L)
                    if 1e-9 < tq < 1 - 1e-9:
                        ts.append(tq)
            ts.sort()
            nx, ny = -(y2 - y1) / L * 1e-4, (x2 - x1) / L * 1e-4
            for i in range(len(ts) - 1):
                a = (x1 + (x2 - x1) * ts[i], y1 + (y2 - y1) * ts[i])
                b = (x1 + (x2 - x1) * ts[i + 1], y1 + (y2 - y1) * ts[i + 1])
                mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
                ra = region_at(code, (mx + nx, my + ny))
                rb = region_at(code, (mx - nx, my - ny))
                if ra and rb and ra == rb:
                    continue
                sk = (key(a), key(b)) if key(a) < key(b) else (key(b), key(a))
                for r in set([ra, rb, users[0][0]]) - {None}:
                    outline[r].append(sk)
            continue
        if len(users) == 1 or len(regs) > 1:
            for r in regs:
                outline[r].append(k)
        elif len(set(u[1] for u in users)) > 1:
            country.append(k)

    def chains(segs):
        """線分をつないで折れ線にする"""
        adj = {}
        for a, b in segs:
            adj.setdefault(a, []).append(b); adj.setdefault(b, []).append(a)
        used, out = set(), []
        def walk(start, nxt):
            line = [start]
            prev, cur = start, nxt
            while True:
                used.add((prev, cur) if prev < cur else (cur, prev))
                line.append(cur)
                if len(adj[cur]) != 2 or cur == start:
                    break
                n = adj[cur][0] if adj[cur][0] != prev else adj[cur][1]
                if ((cur, n) if cur < n else (n, cur)) in used:
                    break
                prev, cur = cur, n
            return line
        for node in adj:
            if len(adj[node]) != 2:
                for n in adj[node]:
                    if ((node, n) if node < n else (n, node)) not in used:
                        out.append(walk(node, n))
        for node in adj:
            for n in adj[node]:
                if ((node, n) if node < n else (n, node)) not in used:
                    out.append(walk(node, n))
        return out

    def line_d(segs):
        d = []
        for ch in chains(segs):
            pts = [proj(x, y) for x, y in ch]
            closed = ch[0] == ch[-1]
            s = simplify(pts[:-1], TOL) + [pts[0]] if closed and len(pts) > 4 else simplify_open(pts, TOL)
            if len(s) >= 2:
                d.append('M' + 'L'.join('%.1f %.1f' % q for q in s))
        return ''.join(d)

    global W
    W = int(math.ceil(max(p[0] for rr in paths.values() for r in rr for p in r))) + 4   # グリーンランドの東のはしまで入る幅
    out = {}
    for reg, rings in paths.items():
        if not rings:
            print('地域に形がない:', reg, file=sys.stderr)
            continue
        xs = [p[0] for r in rings for p in r]; ys = [p[1] for r in rings for p in r]
        d = ''.join('M' + 'L'.join('%.1f %.1f' % p for p in r) + 'Z' for r in rings)
        lx, ly = proj(shift(SEED[reg][0]), SEED[reg][1])
        out[reg] = {'d': d, 'o': line_d(outline[reg]), 'label': [round(lx, 1), round(ly, 1)],
                    'box': [round(min(xs), 1), round(min(ys), 1), round(max(xs), 1), round(max(ys), 1)]}
    country_d = line_d(country)
    js = ['// ===== 世界地図の形（tools/make_worldmap.py で自動生成。手で書きかえない） =====',
          '// 元データ：Natural Earth（パブリックドメイン） ne_50m_admin_0_countries',
          '// 太平洋が真ん中のミラー図法。d=地域の塗り（その地域に入る国の形をまとめたもの）、',
          '// o=地域のふち（となりの地域との境目と海岸）、countryLines=同じ地域の中の国境。',
          'var RK = window.RK = window.RK || {};',
          'RK.DATA = RK.DATA || {};',
          'RK.DATA.worldMap = {',
          '  size: [%d, %d],' % (W, H),
          '  regions: {']
    keys = list(out.keys())
    for i, k in enumerate(keys):
        v = out[k]
        js.append("    %s: { label:%s, box:%s,\n      d:'%s',\n      o:'%s' }%s" % (k, json.dumps(v['label']), json.dumps(v['box']), v['d'], v['o'], ',' if i < len(keys) - 1 else ''))
    js += ['  },', "  countryLines: '%s'" % country_d, '};', '']
    open(dst, 'w', encoding='utf-8').write('\n'.join(js))
    pts = sum(len(r) for rr in paths.values() for r in rr)
    print('書き出し:', dst, '地域', len(out), '点', pts, '大きさ', W, 'x', H)
    if unknown:
        print('表にない国（近い地域に自動で入れた）:', ' '.join(sorted(set(unknown))))


if __name__ == '__main__':
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(1)
    main(sys.argv[1], sys.argv[2])
