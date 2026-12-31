// 공개 인스타그램 계정의 최근 글 주소와 글 내용을 읽음(로그인 없이, 천천히). 할 일에 맞는 글을 고르는 데만 씀
// 쓰기: node tools/ig_posts.js <며칠 안> <계정> [계정...]  캐스트버스 계정으로 로그인한 브라우저에서는 쓰지 말 것. 로그인 창이 뜨면 거기서 멈춤
const { chromium } = require('playwright'); const [days, ...H] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ locale: 'ko-KR' })).newPage(), since = Date.now() - (+days || 3) * 864e5;
  const og = () => p.evaluate(() => document.querySelector('meta[property="og:description"]')?.content || '');
  for (const h of H) {
    try {
      await p.goto(`https://www.instagram.com/${h}/`, { waitUntil: 'domcontentloaded', timeout: 25000 });
      await p.waitForSelector('a[href*="/p/"],a[href*="/reel/"]', { timeout: 9000 }).catch(() => {});
      if (/accounts\/login/.test(p.url())) { console.log(h, '로그인 필요, 멈춤'); break; }
      const L = await p.evaluate(() => [...document.querySelectorAll('a[href*="/p/"],a[href*="/reel/"]')].map(a => [a.getAttribute('href'), a.querySelector('img')?.alt || '']));
      const R = L.map(([u, a]) => [u, a, Date.parse((a.match(/ on (\w+ \d+, \d{4})/) || [])[1] || '')]).filter(x => !x[2] || x[2] >= since).slice(0, 3);
      console.log(`\n== ${h}: 보인 글 ${L.length}, ${days}일 안 ${R.length}`, L[0] ? L[0][1].slice(0, 80) : '');
      for (const [u, , t] of R) { await p.waitForTimeout(3000); await p.goto('https://www.instagram.com' + u, { waitUntil: 'domcontentloaded', timeout: 25000 }); console.log(`https://www.instagram.com/${u.match(/(p|reel)\/[\w-]+/)[0]}/`, (await og()).replace(/\s+/g, ' ').slice(0, 330)); }
    } catch (e) { console.log(h, e.message.slice(0, 120)); }
    await p.waitForTimeout(6000);
  }
  await b.close();
})();
