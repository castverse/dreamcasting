"""배우 사진 컬러 우선(12/11 David, 마이그레이션 274)

사용:
  python3 tools/color_photo.py <anon 키> [토큰 또는 -] [최대 명수] [결과 json 파일]
토큰이 없으면 검사만 하고 결과를 출력합니다(바꾸지 않음).
열린 판 후보와 리그 시장 배우의 지금 사진(w185)을 받아 채도로 흑백을 가리고,
흑백이면 Edge Function pimg로 같은 배우의 다른 TMDB 사진을 보고 컬러가 있으면 photo_bw_put으로 바꿉니다.
TMDB에 컬러 사진이 없으면(12/11 David) pimg {commons}로 위키미디어 공용 자유 라이선스 사진 중 컬러를 찾아 출처와 함께 넣습니다.
그래도 없으면 흑백 그대로 둡니다. actor_meta.note에 '흑백 유지'가 있는 배우는 건드리지 않습니다.
"""
import base64, io, json, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

SB = "https://dnzcvbidppzaogtmwamc.supabase.co"
BW_SAT = 0.06   # 이보다 낮으면 흑백(얼굴 가운데 영역 평균 채도)
COLOR_SAT = 0.13  # 바꿀 사진은 이보다 높아야 컬러로 봄


def post(path, body, anon):
    rq = urllib.request.Request(SB + path, data=json.dumps(body).encode(), method="POST",
                                headers={"Content-Type": "application/json", "apikey": anon, "Authorization": "Bearer " + anon})
    with urllib.request.urlopen(rq, timeout=60) as r:
        return json.loads(r.read() or b"null")


def sat(url, raw=None):
    try:
        if raw is None:
            with urllib.request.urlopen(url, timeout=20) as r:
                raw = r.read()
        im = Image.open(io.BytesIO(raw)).convert("RGB")
    except Exception:
        return None
    w, h = im.size
    im = im.crop((int(w * .15), int(h * .08), int(w * .85), int(h * .7))).resize((64, 64))
    a = np.asarray(im).astype(np.float32) / 255
    mx, mn = a.max(axis=2), a.min(axis=2)
    s = np.where(mx > 0.04, (mx - mn) / np.maximum(mx, 1e-6), 0)
    return float(s.mean())


def main():
    anon = sys.argv[1]
    tok = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != "-" else None
    lim = int(sys.argv[3]) if len(sys.argv) > 3 else 400
    todo = post("/rest/v1/rpc/photo_bw_todo", {"lim": lim}, anon) or []
    with ThreadPoolExecutor(8) as ex:
        sats = list(ex.map(lambda x: sat(x["url"].replace("/t/p/w342/", "/t/p/w185/").replace("/t/p/w500/", "/t/p/w185/")), todo))
    rows, bw = [], []
    for x, s in zip(todo, sats):
        if s is None:
            continue
        r = {"name": x["name"], "tmdb_id": x["tmdb_id"], "url": x["url"], "sat": round(s, 4), "bw": s < BW_SAT, "alt": ""}
        rows.append(r)
        if r["bw"]:
            bw.append(r)
    # 흑백이면 다른 사진 중 컬러를 찾음(큰 사진 먼저)
    for i in range(0, len(bw), 20):
        part = bw[i:i + 20]
        alts = post("/functions/v1/pimg", {"ids": [r["tmdb_id"] for r in part]}, anon) or {}
        for r in part:
            cur = r["url"].rsplit("/", 1)[-1]
            for c in alts.get(str(r["tmdb_id"]), []):
                if not c.get("p") or c["p"].lstrip("/") == cur or int(c.get("w") or 0) < 300:
                    continue
                s2 = sat("https://image.tmdb.org/t/p/w185" + c["p"])
                if s2 is not None and s2 >= COLOR_SAT:
                    r["alt"] = c["p"]
                    break
    # TMDB에 컬러가 없으면 위키미디어 공용에서
    rest = [r for r in bw if not r["alt"]]
    for i in range(0, len(rest), 5):
        part = rest[i:i + 5]
        try:
            cs = post("/functions/v1/pimg", {"commons": [{"id": r["tmdb_id"], "ko": r["name"] if any("\uac00" <= ch <= "\ud7a3" for ch in r["name"]) else ""} for r in part]}, anon) or {}
        except Exception:
            cs = {}
        for r in part:
            for c in cs.get(str(r["tmdb_id"]), []):
                if not c.get("t"):
                    continue
                s2 = sat(None, base64.b64decode(c["t"]))
                if s2 is not None and s2 >= COLOR_SAT:
                    r["alt"] = c["u"].split("?")[0]
                    r["credit"] = {"by": c.get("by", ""), "lic": c.get("lic", ""), "page": c.get("page", "")}
                    break
    changed = [r for r in rows if r["bw"] and r["alt"]]
    keep = [r for r in rows if r["bw"] and not r["alt"]]
    n = 0
    if tok:
        for i in range(0, len(rows), 200):
            n += post("/rest/v1/rpc/photo_bw_put", {"tok": tok, "rows": rows[i:i + 200]}, anon) or 0
    if len(sys.argv) > 4:
        json.dump(rows, open(sys.argv[4], "w"), ensure_ascii=False)
    print(json.dumps({"checked": len(rows), "bw": len(bw), "to_color": len(changed), "kept_bw": len(keep), "applied": n,
                      "changed": [r["name"] for r in changed][:30], "kept": [r["name"] for r in keep][:30]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
