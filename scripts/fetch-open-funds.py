"""從政府資料開放平臺抓基金淨值（政府資料開放授權條款－第1版，公開使用時必須標示來源）。

用法：python -I scripts/fetch-open-funds.py <輸出的 funds.json 路徑>

境外基金：https://data.gov.tw/dataset/11641 （集保結算所彙整，最近幾日淨值）
國內基金：https://data.gov.tw/dataset/11109 （每日淨值）
基金清單在 scripts/funds-list.json：境外用基金代碼＋ISIN，國內用受益憑證代號＋官方名稱比對，
兩個都相符才採用，避免抓錯級別。
今年以來績效只算不配息的累積型（清單標 accumulating），用 scripts/ytd-base.json 的去年底淨值；
配息型要加計全年配息才正確，開放資料不足，一律留空。讀不到的沿用上一次的官方資料並列出；讀到少於一半就失敗，不寫檔。
"""
import csv
import datetime
import io
import json
import pathlib
import sys
import time
import urllib.request

sys.stdout.reconfigure(encoding='utf-8')
TDCC = 'https://opendata.tdcc.com.tw/getOD.ashx?id=3-4'
SITCA = 'https://www.sitca.org.tw/MemberK0000/F/03/nav.csv'
CCY = {'美元': 'USD', '歐元': 'EUR', '台幣': 'TWD'}
HERE = pathlib.Path(__file__).resolve().parent


def rows_of(url):
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=120) as r:
                raw = r.read()
            try:
                text = raw.decode('utf-8-sig')
            except UnicodeDecodeError:
                text = raw.decode('cp950')
            return list(csv.DictReader(io.StringIO(text)))
        except Exception as e:
            err = e
            time.sleep(3 * (attempt + 1))
    raise err


def iso(d):
    d = d.strip()
    return f'{d[:4]}-{d[4:6]}-{d[6:8]}'


def offshore(fund, data):
    """取最新淨值，日漲跌用前一筆淨值自己算（未計入配息）。"""
    hit = sorted((r['日期'], float(r['基金淨值(金額)'])) for r in data
                 if r['基金代碼'].strip() == fund['code'] and r['ISINCODE'].strip() == fund['isin']
                 and r['計價幣別'].strip() == CCY[fund['currency']] and r['基金淨值(金額)'].strip())
    by_date = dict(hit)
    days = sorted(by_date)
    if not days:
        raise ValueError('開放資料裡沒有這檔')
    nav = by_date[days[-1]]
    last_year = [d for d in days if d[:4] < days[-1][:4]]
    change = round((nav / by_date[days[-2]] - 1) * 100, 2) if len(days) > 1 else None
    return {'nav': nav, 'date': iso(days[-1]), 'change_pct': change,
            'year_end': by_date[last_year[-1]] if last_year else None}


def domestic(fund, data):
    hit = [r for r in data if r['受益憑證代號'].strip() == fund['code'] and r['基金名稱'].strip() == fund['official_name']
           and r['幣別'].strip() == CCY[fund['currency']]]
    if len(hit) != 1:
        raise ValueError(f'開放資料裡找到 {len(hit)} 筆')
    r = hit[0]
    return {'nav': float(r['基金淨值']), 'date': iso(r['日期']), 'change_pct': round(float(r['漲跌幅']), 2)}


def domestic_rows():
    """官方檔案更新途中會暫時只有幾十筆，等一下再讀。"""
    for wait in (0, 60, 120):
        time.sleep(wait)
        data = rows_of(SITCA)
        if len(data) > 1000:
            break
        print(f'國內資料只有 {len(data)} 筆，可能正在更新')
    return data


def last_weekday(year, domestic=False):
    """該年最後一個平日，用來判斷手上的舊淨值是不是真的年底淨值。"""
    d = datetime.date(int(year), 12, 31)
    if domestic and d.weekday() == 4:  # 隔年元旦是星期六，臺灣 12/31（五）補假，最後交易日是 12/30
        d -= datetime.timedelta(days=1)
    while d.weekday() > 4:
        d -= datetime.timedelta(days=1)
    return d.isoformat()


def main(out):
    funds = json.loads((HERE / 'funds-list.json').read_text(encoding='utf-8'))
    old = {r['code']: r for r in json.loads((HERE.parent / 'funds.json').read_text(encoding='utf-8-sig'))['rows']}
    base_file = HERE / 'ytd-base.json'
    base = json.loads(base_file.read_text(encoding='utf-8'))
    base_before = json.dumps(base)
    data = {}
    for key, read in (('tdcc', lambda: rows_of(TDCC)), ('sitca', domestic_rows)):
        try:
            data[key] = read()
        except Exception as e:
            data[key] = []
            print(f'{key} 讀取失敗：{e!r}')
    print(f"境外資料 {len(data['tdcc'])} 筆、國內資料 {len(data['sitca'])} 筆")
    rows, failed, no_base = [], [], []
    for f in funds:
        row = {k: f[k] for k in ('group', 'code', 'name', 'currency')}
        prev = old.get(f['code'])
        try:
            new = (offshore if f['source'] == 'tdcc' else domestic)(f, data[f['source']])
            if new['change_pct'] is None:
                raise ValueError('只有一天的淨值，算不出日漲跌')
            if prev and new['date'] < prev['date']:
                raise ValueError(f"日期 {new['date']} 比現有的 {prev['date']} 舊")
            year_end = new.pop('year_end', None)
            new['ytd_pct'] = None
            if f.get('accumulating'):
                last = str(int(new['date'][:4]) - 1)
                # 換年後第一次抓到新年度淨值：記下去年最後一筆當基準
                if f['code'] not in base.get(last, {}) and prev and prev['date'][:4] == last:
                    # 沒有去年最後一筆、手上的舊淨值又不是年底那天的，就不要記：記錯會讓整年的績效都錯
                    if year_end or prev['date'] >= last_weekday(last, f['source'] == 'sitca'):
                        base.setdefault(last, {})[f['code']] = year_end or prev['nav']
                b = base.get(last, {}).get(f['code'])
                if b:
                    new['ytd_pct'] = round((new['nav'] / b - 1) * 100, 2)
                else:
                    no_base.append(f"{f['code']} {f['name']}（{last} 年底）")
            rows.append({**row, **new})
            print(f"{new['date']} 淨值 {new['nav']} 日 {new['change_pct']}% 今年 {new['ytd_pct']}% {f['name']}")
        except Exception as e:
            failed.append(f['name'])
            print(f"讀不到：{f['name']}：{e}；{'沿用 ' + prev['date'] if prev else '沒有舊資料，略過'}")
            if prev:
                rows.append(prev)
    print(f"成功 {len(funds) - len(failed)} / {len(funds)} 檔；讀不到：{'、'.join(failed) or '無'}")
    if no_base:
        print('缺年底淨值，今年以來先留空，請查官方年底淨值補進 scripts/ytd-base.json：' + '、'.join(no_base))
    if len(failed) * 2 > len(funds):
        sys.exit('讀到的基金少於一半，不寫檔。')
    if json.dumps(base) != base_before:
        base_file.write_text(json.dumps(base, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
        print('已記錄新的年底基準淨值')
    meta = [{'label': '來源', 'value': '金融監督管理委員會證券期貨局「境外基金淨值」「證券投資信託基金每日淨值」，政府資料開放平臺 data.gov.tw/dataset/11641、11109'},
            {'label': '授權', 'value': '政府資料開放授權條款－第1版 https://data.gov.tw/license'},
            {'label': '日漲跌', 'value': '境外基金依前後兩筆淨值計算，未計入配息'},
            {'label': '今年以來', 'value': '依去年最後營業日淨值自行計算，只列不配息的累積型基金'}]
    body = ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows)
    pathlib.Path(out).write_text('{"rows":[\n' + body + '\n],"meta":' + json.dumps(meta, ensure_ascii=False) + '}\n',
                                 encoding='utf-8', newline='\n')


if __name__ == '__main__':
    main(sys.argv[1])
