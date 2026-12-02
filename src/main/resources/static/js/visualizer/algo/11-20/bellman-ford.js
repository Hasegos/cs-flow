/**
 * 벨만-포드 — 2.5D 시각화
 *
 * 정점 다섯 개를 등각 블록으로 놓고 라운드마다 거리가 줄어드는 정점을 밝힌다.
 * 네 라운드 뒤 확인 라운드에서 거리가 더 줄지 않으면 확정이고, 음수 사이클이면 계속 줄어든다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NAMES = ['S', 'A', 'B', 'C', 'D'];

    var POS = [
        [-250, 0],
        [-95, -110],
        [-95, 110],
        [95, -90],
        [250, 90]
    ];

    var EDGES = [
        [3, 4, 2],
        [2, 3, 4],
        [1, 2, -3],
        [0, 1, 4],
        [0, 2, 5],
        [1, 3, 8],
        [2, 4, 7]
    ];

    var CYC = EDGES.concat([[2, 1, 1]]);
    var INF = 1000000000;
    var HW = 32, HH = 20, BODY = 14;
    var VERDICT = { cx: 0, cy: 215, hw: 100, hh: 22, body: 14 };
    var BELOW = [false, false, true, false, true];
    var R = run(EDGES, 5);
    var NG = run(CYC, 5);

    var GOALS = [
        '완화(relax)가 거리를 줄이는 방식',
        '한 번에 안 끝나서 라운드를 반복하는 이유',
        '음수 가중치 간선이 있어도 최단 거리가 나오는 것',
        '한 번 더 확인해 음수 사이클을 알아내는 법'
    ];

    var STEPS = [
        {
            key: 'init', name: '시작', kind: '원리', goal: 0,
            title: '출발 정점의 거리만 0 입니다',
            body: '벨만-포드는 모든 간선을 한 번씩 <code>완화(relax)</code> 하는 라운드를 V-1번 반복합니다. 간선 u → v 의 완화는 '
                + '<code>d[u] + 가중치</code> 가 <code>d[v]</code> 보다 작으면 d[v] 를 그 값으로 줄이는 일입니다. 정점이 '
                + '5개라 라운드는 4번이고, 5번째로 한 번 더 확인합니다.',
            st: { d: [0, INF, INF, INF, INF], prev: [0, INF, INF, INF, INF], upd: [] },
            edges: EDGES, hot: [0],
            hud: [
                ['라운드', '0 / 4', ''],
                ['d (S A B C D)', '0 ∞ ∞ ∞ ∞', ''],
                ['줄어든 간선', '0 개', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '간선은 목록 순서대로 확인합니다. 앞에서 줄어든 값은 같은 라운드의 뒤쪽 간선에서 바로 쓰입니다.'
            },
            wide: true
        },
        {
            key: 'round1', name: '라운드 1', kind: '원리', goal: 0,
            title: '첫 라운드 — S 에서 뻗어 나갑니다',
            body: '간선을 목록 순서(C → D, B → C, A → B, S → A, S → B, A → C, B → D)대로 한 번씩 완화했습니다. '
                + relaxText(R[0]) + '. 앞쪽 간선은 출발 쪽이 아직 ∞ 라 건너뛰었습니다.',
            st: R[0], edges: EDGES, hot: hotOf(R[0]),
            hud: [
                ['라운드', '1 / 4', 'good'],
                ['d (S A B C D)', dText(R[0].d), 'good'],
                ['줄어든 간선', R[0].upd.length + ' 개', 'good']
            ],
            deltas: deltaOf(R[0])
        },
        {
            key: 'round2', name: '라운드 2', kind: '원리', goal: 1,
            title: '음수 간선이 B 를 끌어내립니다',
            body: '이번에는 ' + relaxText(R[1]) + '. 음수 가중치 A → B(-3) 덕에 B 가 5 에서 1 로 크게 줄었습니다. '
                + '그런데 B → C 는 목록에서 A → B 보다 앞이라 아직 옛 값 5 로 C 를 9 까지만 줄였습니다.',
            st: R[1], edges: EDGES, hot: hotOf(R[1]),
            hud: [
                ['라운드', '2 / 4', 'good'],
                ['d (S A B C D)', dText(R[1].d), 'good'],
                ['줄어든 간선', R[1].upd.length + ' 개', 'good']
            ],
            deltas: deltaOf(R[1])
        },
        {
            key: 'round3', name: '라운드 3', kind: '원리', goal: 1,
            title: '줄어든 B 가 C 에 닿습니다',
            body: '이번에야 B 의 새 값 1 이 B → C 로 전해져 C 가 9 에서 5 로 줄었습니다. '
                + '간선 순서가 불리해서 한 라운드에는 앞 정점의 변화가 한 걸음씩만 퍼집니다.',
            st: R[2], edges: EDGES, hot: hotOf(R[2]),
            hud: [
                ['라운드', '3 / 4', 'good'],
                ['d (S A B C D)', dText(R[2].d), 'good'],
                ['줄어든 간선', R[2].upd.length + ' 개', 'good']
            ],
            deltas: deltaOf(R[2])
        },
        {
            key: 'round4', name: '라운드 4', kind: '원리', goal: 2,
            title: '마지막 라운드 — D 가 7 로 정해집니다',
            body: '새 값 5 가 C → D 로 전해져 D 가 8 에서 7 로 줄었습니다. 최단 거리는 <code>' + dText(R[3].d)
                + '</code> 입니다. 음수 간선이 있어도 정답이 나옵니다. 음수 사이클만 없다면 최단 경로는 간선이 많아야 V-1개이므로 V-1번이면 '
                    + '충분합니다.',
            st: R[3], edges: EDGES, hot: hotOf(R[3]),
            hud: [
                ['라운드', '4 / 4', 'good'],
                ['d (S A B C D)', dText(R[3].d), 'good'],
                ['줄어든 간선', R[3].upd.length + ' 개', 'good']
            ],
            deltas: deltaOf(R[3]),
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '다익스트라는 거리를 한 번 확정하면 고치지 않아서 이런 음수 간선 그래프에서 틀릴 수 있습니다.'
            }
        },
        {
            key: 'check', name: '확인 라운드', kind: '원리', goal: 3,
            title: '한 번 더 돌려도 줄어드는 간선이 없습니다',
            body: '다섯 번째 확인 라운드에서 모든 간선을 한 번 더 완화해 봅니다. 줄어드는 간선이 하나도 없으므로 '
                + '출발 정점에서 닿을 수 있는 음수 사이클이 없고 거리는 확정입니다.',
            st: R[4], edges: EDGES, hot: [], verdict: 'ok',
            hud: [
                ['라운드', '확인', 'good'],
                ['d (S A B C D)', dText(R[4].d), 'good'],
                ['줄어든 간선', '0 개', 'good']
            ],
            deltas: [
                ['+', '줄어드는 간선 없음 → 최단 거리 확정']
            ]
        },
        {
            key: 'negcycle', name: '음수 사이클', kind: '함정', goal: 3,
            title: '음수 사이클이 있으면 확인 라운드에서도 줄어듭니다',
            body: 'B → A(1) 간선을 더하면 A → B → A 한 바퀴의 합이 -3 + 1 = <code>-2</code> 로 음수입니다. '
                + '돌 때마다 거리가 2 씩 줄어 최단 거리가 정해지지 않습니다. 같은 방식으로 4번 돌린 뒤에도 확인 라운드에서 '
                + '<code>' + eText(CYC[NG[4].upd[0]]) + '</code> 가 d[' + NAMES[
                    CYC[NG[4].upd[0]][1]
                ] + '] 를 또 줄입니다.',
            st: { d: NG[3].d, prev: NG[3].d, upd: [] },
            edges: CYC, hot: [1, 2], cycle: true, verdict: 'bad',
            hud: [
                ['라운드', '4 + 확인', 'bad'],
                ['d (S A B C D)', dText(NG[3].d), 'bad'],
                ['확인 라운드', '또 줄어듦', 'bad']
            ],
            deltas: [
                ['-', 'A → B → A 한 바퀴 합: -2'],
                ['-', '확인 라운드에서도 거리가 줄어듦'],
                ['+', '알고리즘이 음수 사이클을 알린다']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: 'V-1번 뒤에도 완화가 일어나면 최단 거리는 정의되지 않습니다. 그 신호가 곧 음수 사이클 탐지입니다.'
            },
            wide: true
        }
    ];

    var FOCUS = '-300 -190 600 520';

    STEPS.forEach(function (st) {
        st.focus = FOCUS;
    });

    /**
     * 간선 목록을 라운드마다 한 번씩 완화한 결과를 만든다.
     *
     * @param edges 간선 [출발, 도착, 가중치] 목록
     * @param rounds 돌릴 라운드 수
     * @returns 라운드마다 { d 거리, prev 직전 거리, upd 줄어든 간선 번호 }
     */
    function run(edges, rounds) {
        var d = [0, INF, INF, INF, INF];
        var out = [];
        for (var r = 0; r < rounds; r++) {
            var prev = d.slice(), upd = [];
            edges.forEach(function (e, i) {
                if (d[e[0]] < INF && d[e[0]] + e[2] < d[e[1]]) {
                    d[e[1]] = d[e[0]] + e[2];
                    upd.push(i);
                }
            });
            out.push({ d: d.slice(), prev: prev, upd: upd });
        }
        return out;
    }

    /**
     * 거리를 글자로 바꾼다. 닿지 못한 정점은 ∞ 다.
     *
     * @param x 거리
     * @returns 글자
     */
    function fmt(x) {
        return x >= INF ? '∞' : String(x);
    }

    /**
     * 거리 배열을 S A B C D 순서의 한 줄 글자로 바꾼다.
     *
     * @param d 거리 배열
     * @returns 글자
     */
    function dText(d) {
        return d.map(fmt).join(' ');
    }

    /**
     * 간선을 "S → A" 꼴 글자로 바꾼다.
     *
     * @param e 간선
     * @returns 글자
     */
    function eText(e) {
        return NAMES[e[0]] + ' → ' + NAMES[e[1]];
    }

    /**
     * 한 라운드에서 줄어든 간선들을 "S → A: d[A] ∞ → 4" 꼴로 늘어놓는다.
     *
     * @param r 라운드 결과
     * @returns 글자
     */
    function relaxText(r) {
        return r.upd.map(function (i) {
            var e = EDGES[i];
            return eText(e) + ' 로 d[' + NAMES[e[1]] + '] ' + fmt(r.prev[e[1]]) + ' → ' + r.d[e[1]];
        }).join(', ');
    }

    /**
     * 한 라운드의 거리 변화를 변화 목록(deltas)으로 바꾼다.
     *
     * @param r 라운드 결과
     * @returns [[부호, 글]] 목록
     */
    function deltaOf(r) {
        var out = [];
        for (var i = 0; i < 5; i++) {
            if (r.d[i] !== r.prev[i]) out.push([
                '~', NAMES[i] + ': ' + fmt(r.prev[i]) + ' → ' + r.d[i]
            ]);
        }
        return out;
    }

    /**
     * 거리가 바뀐 정점 번호들.
     *
     * @param r 라운드 결과
     * @returns 정점 번호 목록
     */
    function hotOf(r) {
        return [0, 1, 2, 3, 4].filter(function (i) {
            return r.d[i] !== r.prev[i];
        });
    }

    /**
     * 두 정점 사이 화살표의 끝점과 가중치 글자 자리를 구한다. 반대 방향 간선이 있으면 옆으로 비킨다.
     *
     * @param a 출발 정점 번호
     * @param b 도착 정점 번호
     * @param off 선을 옆으로 비킬 거리
     * @returns { x1, y1, x2, y2, tx, ty }
     */
    function ends(a, b, off) {
        var ay = POS[a][1] + BODY / 2, by = POS[b][1] + BODY / 2;
        var dx = POS[b][0] - POS[a][0], dy = by - ay;
        var len = Math.sqrt(dx * dx + dy * dy);
        var ux = dx / len, uy = dy / len;
        var nx = -uy * off, ny = ux * off;
        var s = 1 / (Math.abs(ux) / HW + Math.abs(uy) / (HH + BODY / 2)) + 5;
        return {
            x1: POS[a][0] + nx + ux * s, y1: ay + ny + uy * s,
            x2: POS[b][0] + nx - ux * (s + 3), y2: by + ny - uy * (s + 3),
            tx: (POS[a][0] + POS[b][0]) / 2 - uy * (off + 22),
            ty: (ay + by) / 2 + ux * (off + 22)
        };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '벨만-포드',
        pad: 16,
        aspect: 1.15,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '거리가 정해진 정점' },
            { tone: 'ok', text: '이번 라운드에 거리가 줄어든 정점 · 간선' },
            { tone: 'bad', text: '음수 가중치 · 음수 사이클' }
        ],

        /**
         * 정점 S A B C D 와 가중치 간선을 그린다. 이번 라운드에 줄어든 간선은 초록으로 이어지고
         * 거리가 바뀐 정점이 밝아진다. 아래 확인 블록은 확인 라운드의 결과를 알린다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var st = step.st;
            var ring = t < 0.6 ? k.ez(k.seg(t, 0, 0.6)) : null;
            step.edges.forEach(function (e, i) {
                var rev = step.edges.some(function (o) {
                    return o[0] === e[1] && o[1] === e[0];
                });
                var en = ends(e[0], e[1], rev ? 14 : 0);
                var relaxed = st.upd.indexOf(i) >= 0;
                var cyc = step.cycle && ((e[0] === 1 && e[1] === 2) || (e[0] === 2 && e[1] === 1));
                var tone = cyc ? 'bad' : (relaxed ? 'ok' : 'calm');
                k.link(svg, {
                    x1: en.x1, y1: en.y1, x2: en.x2, y2: en.y2, tone: tone,
                    w: relaxed || cyc ? 3 : 1.8, op: relaxed || cyc ? 0.95 : 0.6, head: 8,
                    t: relaxed ? ring : null, ringR: 5
                });
                k.text(svg, {
                    x: en.tx, y: en.ty, text: String(e[2]), size: 9, bold: true,
                    tone: e[2] < 0 ? 'bad' : undefined, dim: !relaxed && !cyc
                });
            });

            for (var v = 0; v < 5; v++) {
                var p = POS[v];
                var hot = step.hot.indexOf(v) >= 0;
                var reached = st.d[v] < INF;
                k.box(svg, {
                    cx: p[0], cy: p[1], hw: HW, hh: HH, body: BODY,
                    tone: hot && step.key !== 'init' ? (step.cycle ? 'bad' : 'ok') : 'accent',
                    state: hot ? 'now' : (reached ? 'done' : 'idle')
                });
                k.text(svg, {
                    x: p[0], y: p[1] + 1, text: NAMES[v], size: 10.5, bold: true, dim: !reached
                });
                var ly = BELOW[v] ? p[1] + HH + BODY + 24 : p[1] - HH - 26;
                var moved = st.d[v] !== st.prev[v];
                if (moved) {
                    var fade = k.ez(k.seg(t, 0.4, 0.75));
                    if (fade < 1) k.text(svg, {
                        x: p[0], y: ly, text: fmt(st.prev[v]), size: 10, op: 1 - fade, dim: true
                    });
                    k.text(svg, {
                        x: p[0], y: ly, text: fmt(st.d[v]), size: 10.5, bold: true, tone: 'ok',
                        op: fade
                    });
                } else {
                    k.text(svg, {
                        x: p[0], y: ly, text: fmt(st.d[v]), size: 10, bold: true,
                        tone: step.cycle && hot ? 'bad' : undefined, dim: !reached
                    });
                }
                if (moved && t >= 0.5) k.fx(svg, {
                    cx: p[0], cy: p[1] + 6, r: 34, kind: 'pop', tone: 'ok'
                });
            }

            var vt = step.verdict === 'bad' ? 'bad' : 'ok';
            k.box(svg, {
                cx: VERDICT.cx, cy: VERDICT.cy, hw: VERDICT.hw, hh: VERDICT.hh, body: VERDICT.body,
                tone: vt, state: step.verdict ? 'now' : 'idle'
            });
            k.text(svg, {
                x: VERDICT.cx, y: VERDICT.cy + 1, text: '확인 라운드', size: 10, bold: true,
                dim: !step.verdict
            });
            if (step.verdict) {
                k.text(svg, {
                    x: VERDICT.cx, y: VERDICT.cy + VERDICT.hh + VERDICT.body + 30,
                    text: step.verdict === 'ok' ? '줄어드는 간선 없음 → 확정' : '아직도 줄어듦 → 음수 사이클',
                    size: 10, bold: true, tone: vt, plate: true, wrap: 420
                });
            }
        }
    });
})();