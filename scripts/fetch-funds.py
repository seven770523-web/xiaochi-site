"""從鉅亨買基金的公開基金頁資料抓最新淨值，不需要登入。

用法：python -I scripts/fetch-funds.py <輸出的 funds.json 路徑>
基金清單（群組、代碼、名稱、幣別）以網站現有的 funds.json 為準。
抓不到的基金保留原本資料並列出；抓到少於一半就失敗，不寫檔。
"""
import json
import pathlib
import sys
import time
import urllib.request

sys.stdout.reconfigure(encoding='utf-8')
API = 'https://www.anuefund.com/anuefundApi/FundDetail/FundInfo?fundDetailEnum=Performance&FundID='
REPO = pathlib.Path(__file__).resolve().parent.parent


def fetch(code):
    for attempt in range(3):
        try:
            req = urllib.request.Request(API + code, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=30) as r:
                d = json.load(r)['data']
            h = d['hearder']  # 網站的欄位名稱就是這樣拼
            if d['fundID'] != code:
                raise ValueError('回傳的基金代碼不符')
            ytd = next(p['perVal'] for p in d['performanceMonth'] if p['code'] == 'PERF_YTTDJ')
            return {'nav': float(h['nav'].replace(',', '')), 'date': h['navDate'][:10],
                    'change_pct': float(h['upDownRate']), 'ytd_pct': float(ytd)}, h
        except Exception as e:  # 連線或欄位問題都重試，最後回報原因
            err = e
            time.sleep(2 * (attempt + 1))
    raise err


def main(out):
    old = json.loads((REPO / 'funds.json').read_text(encoding='utf-8-sig'))['rows']
    rows, failed = [], []
    for r in old:
        try:
            new, h = fetch(r['code'])
            if new['date'] < r['date']:
                raise ValueError(f"日期 {new['date']} 比現有的 {r['date']} 舊")
            rows.append({**r, **new})
            perf = (h['performanceDates'].get('perF_YTTDJ_EDate') or '').replace('/', '-')
            if perf != new['date']:
                print(f"  注意：{r['code']} 今年以來績效只算到 {perf}，淨值是 {new['date']}")
            print(f"{r['code']} {new['date']} 淨值 {new['nav']} 日 {new['change_pct']}% 今年 {new['ytd_pct']}% {h['ccy']} {r['name']}")
        except Exception as e:
            rows.append(r)
            failed.append(r['code'])
            print(f"{r['code']} 讀取失敗，保留 {r['date']} 的資料：{e!r}")
        time.sleep(0.4)
    print(f'成功 {len(old) - len(failed)} / {len(old)} 檔；失敗：{"、".join(failed) or "無"}')
    if len(failed) * 2 > len(old):
        sys.exit('讀到的基金少於一半，不寫檔。')
    body = ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows)
    meta = json.dumps([{'label': '來源', 'value': '鉅亨買基金 (anuefund.com) 公開基金頁'},
                       {'label': '擷取方式', 'value': '每日自動讀取公開資料'}], ensure_ascii=False)
    pathlib.Path(out).write_text('{"rows":[\n' + body + '\n],"meta":' + meta + '}\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    main(sys.argv[1])
