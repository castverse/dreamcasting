// 배우 보물지도 자리 계산. 가운데 배우에서 가까운 순서로 한 바퀴씩(1바퀴 8칸, 2바퀴 16칸) 채우고,
// 바깥 바퀴 안에서는 이미 놓인 배우 중 함께한 작품이 많은 사람 곁에 앉힘. 순수 계산만 하고 서버를 부르지 않음
export type Graph = { n: number; adj: { j: number; s: number }[][] };

/** e는 [a, b, 점수x1000, a, b, 점수x1000, ...] (a, b는 0부터 시작하는 번호) */
export function graph(n: number, e: number[]): Graph {
  const adj: { j: number; s: number }[][] = Array.from({ length: n }, () => []);
  for (let i = 0; i + 2 < e.length; i += 3) {
    const s = e[i + 2] / 1000;
    adj[e[i]].push({ j: e[i + 1], s });
    adj[e[i + 1]].push({ j: e[i], s });
  }
  for (const l of adj) l.sort((x, y) => y.s - x.s || x.j - y.j);
  return { n, adj };
}

/** 바퀴 r의 칸을 왼쪽 위에서 시계 방향으로. amap_view(SQL)의 _amap_i와 같은 순서여야 함 */
export function ringCells(r: number): [number, number][] {
  const c: [number, number][] = [];
  for (let x = -r; x < r; x++) c.push([x, -r]);
  for (let y = -r; y < r; y++) c.push([r, y]);
  for (let x = r; x > -r; x--) c.push([x, r]);
  for (let y = r; y > -r; y--) c.push([-r, y]);
  return c;
}

/** 가까운 순서(최단 거리). 이어지지 않은 배우는 빠짐 */
export function nearest(g: Graph, c: number): number[] {
  const d = new Float64Array(g.n).fill(Infinity), done = new Uint8Array(g.n), out: number[] = [];
  const hk: number[] = [0], hv: number[] = [c];
  d[c] = 0;
  const push = (k: number, v: number) => {
    let i = hk.length;
    hk.push(k); hv.push(v);
    while (i) {
      const p = (i - 1) >> 1;
      if (hk[p] <= k) break;
      hk[i] = hk[p]; hv[i] = hv[p]; i = p;
    }
    hk[i] = k; hv[i] = v;
  };
  const pop = () => {
    const v = hv[0], k = hk.pop()!, w = hv.pop()!, n = hk.length;
    if (n) {
      let i = 0;
      for (;;) {
        let m = 2 * i + 1;
        if (m >= n) break;
        if (m + 1 < n && hk[m + 1] < hk[m]) m++;
        if (hk[m] >= k) break;
        hk[i] = hk[m]; hv[i] = hv[m]; i = m;
      }
      hk[i] = k; hv[i] = w;
    }
    return v;
  };
  while (hk.length) {
    const u = pop();
    if (done[u]) continue;
    done[u] = 1;
    if (u !== c) out.push(u);
    for (const { j, s } of g.adj[u]) {
      const nd = d[u] + 1 / (s + .02);
      if (nd < d[j]) { d[j] = nd; push(nd, j); }
    }
  }
  return out;
}

/** 최소 비용 짝짓기(헝가리안). 줄 수 <= 칸 수. 돌려주는 값은 줄마다 고른 칸 */
export function assign(cost: Float64Array[], m: number): number[] {
  const n = cost.length, u = new Float64Array(n + 1), v = new Float64Array(m + 1), p = new Int32Array(m + 1), way = new Int32Array(m + 1);
  for (let i = 1; i <= n; i++) {
    p[0] = i;
    let j0 = 0;
    const mn = new Float64Array(m + 1).fill(Infinity), used = new Uint8Array(m + 1);
    do {
      used[j0] = 1;
      const i0 = p[j0], row = cost[i0 - 1];
      let dl = Infinity, j1 = 0;
      for (let j = 1; j <= m; j++) {
        if (used[j]) continue;
        const cur = row[j - 1] - u[i0] - v[j];
        if (cur < mn[j]) { mn[j] = cur; way[j] = j0; }
        if (mn[j] < dl) { dl = mn[j]; j1 = j; }
      }
      for (let j = 0; j <= m; j++) if (used[j]) { u[p[j]] += dl; v[j] -= dl; } else mn[j] -= dl;
      j0 = j1;
    } while (p[j0]);
    do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
  }
  const out = new Array<number>(n).fill(-1);
  for (let j = 1; j <= m; j++) if (p[j]) out[p[j] - 1] = j - 1;
  return out;
}

const PW = Float64Array.from({ length: 200 }, (_, i) => Math.pow(i, .7));
/** 칸 순서대로 배우 번호(빈칸은 -1). 0번이 가운데 */
export function layout(g: Graph, c: number): number[] {
  const order = nearest(g, c), out = [c], X = new Int16Array(g.n), Y = new Int16Array(g.n), placed = new Uint8Array(g.n);
  let k = 0;
  for (let r = 1; k < order.length; r++) {
    const cells = ringCells(r), grp = order.slice(k, k + cells.length), ring = new Array<number>(cells.length).fill(-1);
    k += cells.length;
    if (r === 1) {
      // 첫 바퀴는 서로 함께한 사람끼리 옆에 앉게 차례만 정함
      const tie = (a: number, b: number) => g.adj[a].find((x) => x.j === b)?.s ?? 0, rest = grp.slice(1), seq = [grp[0]];
      while (rest.length) {
        let b = 0;
        for (let i = 1; i < rest.length; i++) if (tie(seq[seq.length - 1], rest[i]) > tie(seq[seq.length - 1], rest[b])) b = i;
        seq.push(rest.splice(b, 1)[0]);
      }
      // 가장 가까운 배우가 가운데 배우 바로 위에 오게 한 칸 밀어 놓음
      seq.forEach((a, i) => { ring[(i + 1) % 8] = a; });
    } else {
      // 가까운 다섯 바퀴는 최선의 짝짓기, 그 바깥은 이어진 힘이 센 배우부터 남은 칸 중 가장 나은 곳에(계산 시간)
      const lim = r <= 5 ? 8 : 4, cost = grp.map((a) => {
        const row = new Float64Array(cells.length), T: { j: number; s: number }[] = [];
        for (const x of g.adj[a]) if (placed[x.j] && T.push(x) >= lim) break;
        let w = 0;
        for (const t of T) {
          const q = t.s * t.s;
          w += q;
          for (let i = 0; i < cells.length; i++) row[i] += q * PW[Math.max(Math.abs(cells[i][0] - X[t.j]), Math.abs(cells[i][1] - Y[t.j]))];
        }
        if (w) for (let i = 0; i < row.length; i++) row[i] /= w;
        return row;
      });
      if (r <= 5) assign(cost, cells.length).forEach((j, i) => { ring[j] = grp[i]; });
      else grp.forEach((a, i) => {
        let b = -1;
        for (let j = 0; j < cells.length; j++) if (ring[j] < 0 && (b < 0 || cost[i][j] < cost[i][b])) b = j;
        ring[b] = a;
      });
    }
    ring.forEach((a, i) => { if (a >= 0) { X[a] = cells[i][0]; Y[a] = cells[i][1]; placed[a] = 1; } });
    out.push(...ring);
  }
  while (out[out.length - 1] < 0) out.pop();
  return out;
}
