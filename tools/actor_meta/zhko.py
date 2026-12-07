# 중국어 한자 이름을 중국어 발음의 한글 표기로 (외래어 표기법 중국어 표기 기준)
# 12/7 David: 중화권 배우는 "刘昊然 (류하오란)"처럼 한자 먼저, 괄호에 중국어 발음 한글
# 사용: from zhko import zhko; zhko('刘昊然') -> '류하오란'
from pypinyin import lazy_pinyin, Style

L = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
V = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'
T = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'
INIT = {'b': 'ㅂ', 'p': 'ㅍ', 'm': 'ㅁ', 'f': 'ㅍ', 'd': 'ㄷ', 't': 'ㅌ', 'n': 'ㄴ', 'l': 'ㄹ', 'g': 'ㄱ', 'k': 'ㅋ', 'h': 'ㅎ',
        'j': 'ㅈ', 'q': 'ㅊ', 'x': 'ㅅ', 'zh': 'ㅈ', 'ch': 'ㅊ', 'sh': 'ㅅ', 'r': 'ㄹ', 'z': 'ㅉ', 'c': 'ㅊ', 's': 'ㅆ'}
# 운모: 첫 음절의 (모음, 받침) + 뒤 음절들
FIN = {'a': [('ㅏ', '')], 'o': [('ㅗ', '')], 'e': [('ㅓ', '')], 'ai': [('ㅏ', ''), ('ㅣ', '')], 'ei': [('ㅔ', ''), ('ㅣ', '')],
       'ao': [('ㅏ', ''), ('ㅗ', '')], 'ou': [('ㅓ', ''), ('ㅜ', '')], 'an': [('ㅏ', 'ㄴ')], 'en': [('ㅓ', 'ㄴ')], 'ang': [('ㅏ', 'ㅇ')],
       'eng': [('ㅓ', 'ㅇ')], 'er': [('ㅓ', 'ㄹ')], 'i': [('ㅣ', '')], 'ia': [('ㅑ', '')], 'ie': [('ㅖ', '')], 'iao': [('ㅑ', ''), ('ㅗ', '')],
       'iu': [('ㅠ', '')], 'ian': [('ㅖ', 'ㄴ')], 'in': [('ㅣ', 'ㄴ')], 'iang': [('ㅑ', 'ㅇ')], 'ing': [('ㅣ', 'ㅇ')], 'iong': [('ㅠ', 'ㅇ')],
       'u': [('ㅜ', '')], 'ua': [('ㅘ', '')], 'uo': [('ㅝ', '')], 'uai': [('ㅘ', ''), ('ㅣ', '')], 'ui': [('ㅜ', ''), ('ㅣ', '')],
       'uan': [('ㅘ', 'ㄴ')], 'un': [('ㅜ', 'ㄴ')], 'uang': [('ㅘ', 'ㅇ')], 'ong': [('ㅜ', 'ㅇ')], 'v': [('ㅟ', '')], 've': [('ㅞ', '')],
       'van': [('ㅟ', ''), ('ㅏ', 'ㄴ')], 'vn': [('ㅟ', 'ㄴ')], 'ueng': [('ㅝ', 'ㅇ')]}
ALONE = {'yi': 'i', 'ya': 'ia', 'ye': 'ie', 'yao': 'iao', 'you': 'iu', 'yan': 'ian', 'yin': 'in', 'yang': 'iang', 'ying': 'ing', 'yong': 'iong',
         'yu': 'v', 'yue': 've', 'yuan': 'van', 'yun': 'vn', 'wu': 'u', 'wa': 'ua', 'wo': 'uo', 'wai': 'uai', 'wei': 'ui', 'wan': 'uan', 'wen': 'un',
         'wang': 'uang', 'weng': 'ueng', 'yo': 'iu'}
ALONE_OVR = {'ian': [('ㅖ', 'ㄴ')], 'ui': [('ㅞ', ''), ('ㅣ', '')], 'un': [('ㅝ', 'ㄴ')], 'ong': [('ㅜ', 'ㅇ')], 'ueng': [('ㅝ', 'ㅇ')]}
JQ = {'ㅑ': 'ㅏ', 'ㅕ': 'ㅓ', 'ㅖ': 'ㅔ', 'ㅛ': 'ㅗ', 'ㅠ': 'ㅜ'}


def syl(l, v, t=''):
    return chr(0xAC00 + (L.index(l) * 21 + V.index(v)) * 28 + T.index(t or ' '))


def one(py):
    py = py.lower().replace('ü', 'v')
    if py in ALONE:
        f = ALONE[py]
        parts = ALONE_OVR.get(f) if py in ('wei', 'wen') else FIN[f]
        if py == 'wei': parts = [('ㅞ', ''), ('ㅣ', '')]
        if py == 'wen': parts = [('ㅝ', 'ㄴ')]
        if py == 'weng': parts = [('ㅝ', 'ㅇ')]
        if py == 'yan': parts = [('ㅖ', 'ㄴ')]
        return ''.join(syl('ㅇ', v, t) for v, t in parts)
    ini = py[:2] if py[:2] in ('zh', 'ch', 'sh') else py[:1]
    if ini not in INIT: ini = ''
    fin = py[len(ini):]
    if ini in ('j', 'q', 'x') and fin.startswith('u'): fin = 'v' + fin[1:]
    if fin == 'i' and ini in ('z', 'c', 's', 'zh', 'ch', 'sh', 'r'):
        return syl(INIT[ini], 'ㅡ')
    if fin not in FIN:
        return py
    parts = list(FIN[fin])
    if not ini:
        return ''.join(syl('ㅇ', v, t) for v, t in parts)
    v0, t0 = parts[0]
    if ini in ('j', 'q') and v0 in JQ: v0 = JQ[v0]
    if fin == 'ui': parts = [('ㅜ', ''), ('ㅣ', '')]
    out = syl(INIT[ini], v0, t0)
    return out + ''.join(syl('ㅇ', v, t) for v, t in parts[1:])


# 성씨로 쓸 때 읽기가 다른 글자(첫 글자에만 적용)
SURN = {'翟': 'zhai', '曾': 'zeng', '单': 'shan', '仇': 'qiu', '解': 'xie', '区': 'ou', '查': 'zha', '朴': 'piao', '盖': 'ge', '乐': 'yue',
        '尉': 'yu', '覃': 'qin', '缪': 'miao', '召': 'shao', '万': 'wan', '黑': 'he', '秘': 'bi', '折': 'she', '员': 'yun', '种': 'chong', '长': 'chang'}


def zhko(han):
    ps = lazy_pinyin(han, style=Style.NORMAL, v_to_u=False)
    if ps and han[:1] in SURN: ps[0] = SURN[han[:1]]
    return ''.join(one(p) for p in ps)


if __name__ == '__main__':
    for n in ['刘昊然', '卢昱晓', '肖战', '张凌赫', '易烊千玺', '赵今麦', '虞书欣', '翟潇闻', '丁禹兮', '许凯', '王鹤棣', '曾舜晞', '黄景瑜', '倪妮', '白鹿', '吴磊', '徐若晗', '陈哲远', '张子枫', '孟子义', '杨颖', '董思成', '侯明昊', '夏之光', '李昀锐', '承磊', '方逸倫', '井柏然']:
        print(n, zhko(n))
