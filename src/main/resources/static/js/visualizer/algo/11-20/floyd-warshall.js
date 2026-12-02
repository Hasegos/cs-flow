/**
 * 플로이드-워셜 — 2.5D 시각화
 *
 * 4×4 거리 행렬을 등각 블록 열여섯 칸으로 놓는다. 경유지를 A, B, C, D 순서로 하나씩 허용할 때마다
 * 그 행과 열을 거치는 것이 더 짧은 칸이 갱신되어 밝아진다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NAMES = ['A', 'B', 'C', 'D'];

    var EDGES = [
        [0, 1, 3],
        [0, 3, 7],
        [1, 0, 8],
        [1, 2, 2],
        [2, 0, 5],
        [2, 3, 1],
        [3, 0, 2]
    ];

    var INF = 1000000000;
    var PX = 78, PY = 66;
    var X0 = -117, Y0 = -99;
    var HW = 36, HH = 19, BODY = 16;
    var M0 = initial();
    var work = copy(M0);
    var SNAP = [];

    for (var kk = 0; kk < 4; kk++) {
        var before = copy(work);
        var upd = relax(work, kk);
        SNAP.push({ before: before, after: copy(work), upd: upd });
    }

    var GOALS = [
        '경유지를 하나씩 허용하며 모든 쌍을 한꺼번에 갱신하는 것',
        '한 칸이 "직접 가기" 와 "경유지를 거쳐 가기" 중 작은 값으로 정해지는 것',
        '경유지 k 를 가장 바깥 반복문에 두는 이유',
        '정점 쌍마다 최단 거리가 나오고 시간은 O(V³) 인 것'
    ];

    var STEPS = [
        {
            key: 'start', name: '시작', kind: '원리', goal: 0,
            title: '직접 이어진 거리만 들어 있습니다',
            body: '플로이드-워셜은 모든 정점 쌍 사이의 최단 거리를 한 번에 구합니다. 거리 행렬 <code>d[i][j]</code> 에서 시작해 경유지 k '
                + '를 A, B, C, D 순서로 하나씩 허용하며 "i 에서 j 로 바로 가는 것보다 k 를 거쳐 가는 것이 짧은가" 를 모든 칸에서 '
                + '확인합니다. 이어지지 않은 칸은 ∞, 자기 자신은 0 입니다.',
            mat: M0, before: M0, upd: [], k: -1,
            hud: [
                ['허용한 경유지', '없음', ''],
                ['갱신된 칸', '0 개', ''],
                ['∞ 로 남은 칸', infCount(M0) + ' 개', 'warn']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '행은 출발, 열은 도착입니다. 칸 하나가 정점 쌍 하나의 지금까지 최단 거리입니다.'
            },
            wide: true
        },
        {
            key: 'viaA', name: '경유지 A', kind: '원리', goal: 0,
            title: '경유지 A 를 허용합니다',
            body: 'A 행과 A 열의 값을 더해 모든 칸과 견줍니다. ' + SNAP[0].upd.length
                + '칸이 줄었습니다. 예를 들어 D → B 는 D → A(2) + A → B(3) = <code>5</code> 라 ∞ 에서 5 가 됩니다. '
                + 'A 가 출발이나 도착인 칸은 A 를 거칠 일이 없어 바뀌지 않습니다.',
            mat: SNAP[0].after, before: SNAP[0].before, upd: SNAP[0].upd, k: 0,
            hud: [
                ['허용한 경유지', 'A', 'good'],
                ['갱신된 칸', SNAP[0].upd.length + ' 개', 'good'],
                ['∞ 로 남은 칸', infCount(SNAP[0].after) + ' 개', 'warn']
            ],
            deltas: deltaOf(SNAP[0].upd)
        },
        {
            key: 'viaB', name: '경유지 B', kind: '원리', goal: 0,
            title: '경유지 B 를 더 허용합니다',
            body: '이제 A, B 를 거치는 경로까지 봅니다. A → B → C 는 3 + 2 = <code>5</code> 라 A → C 가 ∞ 에서 5 로 '
                + '줄었습니다. 앞 단계에서 갱신된 값이 이번 단계의 재료로 쓰입니다.',
            mat: SNAP[1].after, before: SNAP[1].before, upd: SNAP[1].upd, k: 1,
            hud: [
                ['허용한 경유지', 'A, B', 'good'],
                ['갱신된 칸', SNAP[1].upd.length + ' 개', 'good'],
                ['∞ 로 남은 칸', infCount(SNAP[1].after) + ' 개', 'warn']
            ],
            deltas: deltaOf(SNAP[1].upd)
        },
        {
            key: 'cell', name: '한 칸 계산', kind: '원리', goal: 1,
            title: '한 칸을 계산해 봅니다 — A → D',
            body: '경유지 C 를 허용하기 직전의 A → D 는 직접 간선 <code>7</code> 입니다. C 를 거치면 d[A][C] + d[C][D] = '
                + '5 + 1 = <code>6</code> 이고 6 &lt; 7 이므로 바꿀 후보입니다. 칸 하나는 기존 값과 경유한 합 중 작은 값으로 '
                + '정해집니다.',
            mat: SNAP[2].before, before: SNAP[2].before, upd: [], k: 2, cell: [0, 3, 0, 2, 2, 3],
            hud: [
                ['허용한 경유지', 'A, B', ''],
                ['d[A][D] 직접', '7', ''],
                ['C 를 거치면', '5 + 1 = 6', 'good']
            ],
            deltas: [
                ['+', 'd[A][C] + d[C][D] = 6'],
                ['~', '6 < 7 → 갱신 대상']
            ]
        },
        {
            key: 'viaC', name: '경유지 C', kind: '원리', goal: 1,
            title: '경유지 C — 돌아가던 길이 지름길로',
            body: 'A → D 가 7 에서 <code>6</code> 으로 줄어 A → B → C → D 경로가 되었습니다. B → D 도 15 에서 3 으로 '
                + '크게 줄었습니다. 경유지를 앞에서부터 하나씩 늘리기 때문에 각 칸에는 "허용된 경유지만 거쳐서" 가장 짧은 값이 남습니다.',
            mat: SNAP[2].after, before: SNAP[2].before, upd: SNAP[2].upd, k: 2,
            hud: [
                ['허용한 경유지', 'A, B, C', 'good'],
                ['갱신된 칸', SNAP[2].upd.length + ' 개', 'good'],
                ['∞ 로 남은 칸', infCount(SNAP[2].after) + ' 개', 'warn']
            ],
            deltas: deltaOf(SNAP[2].upd),
            callout: {
                kind: 'warn',
                title: '주의',
                body: '경유지 k 는 가장 바깥 반복문이어야 합니다. 순서를 바꾸면 결과가 틀릴 수 있습니다.'
            }
        },
        {
            key: 'viaD', name: '경유지 D', kind: '원리', goal: 2,
            title: '마지막 경유지 D',
            body: 'D → A(2) 를 거치는 경로로 B → A 가 7 에서 5, C → A 가 5 에서 3, C → B 가 8 에서 6 으로 줄었습니다.',
            mat: SNAP[3].after, before: SNAP[3].before, upd: SNAP[3].upd, k: 3,
            hud: [
                ['허용한 경유지', 'A, B, C, D', 'good'],
                ['갱신된 칸', SNAP[3].upd.length + ' 개', 'good'],
                ['∞ 로 남은 칸', infCount(SNAP[3].after) + ' 개', 'good']
            ],
            deltas: deltaOf(SNAP[3].upd)
        },
        {
            key: 'done', name: '정리', kind: '트레이드오프', goal: 3,
            title: '모든 쌍의 최단 거리가 한꺼번에 나옵니다',
            body: '경유지 4 개를 모두 허용한 행렬이 모든 정점 쌍의 최단 거리입니다. 경유지 N 개, 출발지 N 개, 도착지 N 개의 삼중 반복이라 '
                + '<code>O(V³)</code> 입니다. A → D 는 직접 7 이지만 A → B → C → D 로 3 + 2 + 1 = 6 입니다. '
                + '거리를 바꿀 때 next[i][j] 도 함께 바꿔 두면 경로를 복원할 수 있습니다.',
            mat: SNAP[3].after, before: SNAP[3].after, upd: [], k: -1, final: true,
            hud: [
                ['경유지', '4 개 모두', 'good'],
                ['반복', 'V × V × V', 'warn'],
                ['시간', 'O(V³)', 'warn']
            ],
            deltas: [
                ['+', '모든 쌍의 최단 거리 완성'],
                ['-', '정점이 두 배면 시간은 여덟 배']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '정점이 적고 모든 쌍의 거리가 필요할 때 좋습니다. 한 출발점만 필요하면 다익스트라나 벨만-포드가 낫습니다.'
            },
            wide: true
        }
    ];

    STEPS.forEach(function (st) {
        st.focus = '-185 -190 370 400';
    });

    /**
     * 거리를 글자로 바꾼다. 이어지지 않은 칸은 ∞ 다.
     *
     * @param x 거리
     * @returns 글자
     */
    function fmt(x) {
        return x >= INF ? '∞' : String(x);
    }

    /**
     * 직접 이어진 간선만 담은 처음 거리 행렬.
     *
     * @returns 4×4 행렬
     */
    function initial() {
        var d = [];
        for (var i = 0; i < 4; i++) {
            d.push([]);
            for (var j = 0; j < 4; j++) d[i].push(i === j ? 0 : INF);
        }
        EDGES.forEach(function (e) {
            d[e[0]][e[1]] = e[2];
        });
        return d;
    }

    /**
     * 경유지 k 를 허용해 모든 칸을 한 번 갱신한다.
     *
     * @param d 거리 행렬 (제자리에서 바뀐다)
     * @param k 경유지 번호
     * @returns 갱신된 칸 [[i, j, 옛값, 새값]]
     */
    function relax(d, k) {
        var upd = [];
        for (var i = 0; i < 4; i++) {
            for (var j = 0; j < 4; j++) {
                if (i === j || i === k || j === k) continue;
                if (d[i][k] < INF && d[k][j] < INF && d[i][k] + d[k][j] < d[i][j]) {
                    upd.push([i, j, d[i][j], d[i][k] + d[k][j]]);
                }
            }
        }
        upd.forEach(function (u) {
            d[u[0]][u[1]] = u[3];
        });
        return upd;
    }

    /**
     * 행렬을 복사한다.
     *
     * @param d 4×4 행렬
     * @returns 복사본
     */
    function copy(d) {
        return d.map(function (r) {
            return r.slice();
        });
    }

    /**
     * 갱신된 칸들을 "B → D: ∞ → 15" 꼴 변화 목록(deltas)으로 바꾼다.
     *
     * @param upd 갱신된 칸 목록
     * @returns [[부호, 글]] 목록
     */
    function deltaOf(upd) {
        return upd.map(function (u) {
            return ['~', NAMES[u[0]] + ' → ' + NAMES[u[1]] + ': ' + fmt(u[2]) + ' → ' + u[3]];
        });
    }

    /**
     * 행렬에서 ∞ 로 남은 칸 수.
     *
     * @param d 4×4 행렬
     * @returns ∞ 칸 수
     */
    function infCount(d) {
        var n = 0;
        d.forEach(function (r) {
            r.forEach(function (v) {
                if (v >= INF) n++;
            });
        });
        return n;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '플로이드-워셜',
        pad: 16,
        aspect: 1.1,
        minW: 400,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '지금까지의 최단 거리' },
            { tone: 'warn', text: '경유지 k 의 행 · 열' },
            { tone: 'ok', text: '이번에 갱신된 칸' }
        ],

        /**
         * 4×4 거리 행렬을 그린다. 경유지 k 의 행과 열은 노란 톤, 이번에 갱신된 칸은 초록으로 밝아지며
         * 옛 값이 새 값으로 바뀐다. 한 칸 계산 단계에서는 견주는 세 칸을 밝히고 합을 옆에 적는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var fade = k.ez(k.seg(t, 0.35, 0.75));
            var em = k.textW('가', 10);
            var below = Y0 + 3 * PY + HH + BODY + em * 1.4;
            k.text(svg, {
                x: 0, y: Y0 - HH - k.u(40), text: 'd[출발][도착] 최단 거리', size: 9.5, dim: true
            });
            for (var c = 0; c < 4; c++) {
                k.text(svg, {
                    x: X0 + c * PX, y: Y0 - HH - k.u(14), text: NAMES[c], size: 10, bold: true,
                    tone: step.k === c ? 'warn' : undefined, dim: step.k !== c
                });
                k.text(svg, {
                    x: X0 - HW - k.u(14), y: Y0 + c * PY + 1, text: NAMES[c], size: 10, bold: true,
                    tone: step.k === c ? 'warn' : undefined, dim: step.k !== c
                });
            }
            for (var i = 0; i < 4; i++) {
                for (var j = 0; j < 4; j++) {
                    var u = null;
                    step.upd.forEach(function (x) {
                        if (x[0] === i && x[1] === j) u = x;
                    });
                    var viaK = step.k >= 0 && (i === step.k || j === step.k);
                    var inCell = step.cell && ((i === step.cell[0] && j === step.cell[1])
                        || (i === step.cell[2] && j === step.cell[3]) || (i === step.cell[
                            4
                        ] && j === step.cell[5]));
                    var tone = u ? 'ok' : (viaK ? 'warn' : 'accent');
                    var state = u || inCell ? 'now' : (i === j ? 'idle' : 'done');
                    var cx = X0 + j * PX, cy = Y0 + i * PY;
                    k.box(svg, {
                        cx: cx, cy: cy, hw: HW, hh: HH, body: BODY, tone: tone, state: state
                    });
                    if (u) {
                        if (fade < 1) k.text(svg, {
                            x: cx, y: cy + 1, text: fmt(u[2]), size: 10.5, op: 1 - fade, dim: true
                        });
                        k.text(svg, {
                            x: cx, y: cy + 1, text: String(u[3]), size: 10.5, bold: true,
                            tone: 'ok', op: fade
                        });
                    } else {
                        k.text(svg, {
                            x: cx, y: cy + 1, text: fmt(step.mat[i][j]), size: 10.5, bold: true,
                            dim: i === j
                        });
                    }
                }
            }
            if (step.cell) {
                k.mark(k.text(svg, {
                    x: 0, y: below, text: 'd[A][C] + d[C][D]', size: 10, bold: true, tone: 'warn'
                }), 'label');
                k.mark(k.text(svg, {
                    x: 0, y: below + em * 1.5, text: '= 5 + 1 = 6 < 7', size: 10, bold: true,
                    tone: 'ok'
                }),
                    'label');
            }
            if (step.final) {
                k.text(svg, {
                    x: 0, y: below, text: 'A → D = 6 (직접 7)', size: 10, bold: true, tone: 'ok'
                });
                k.text(svg, {
                    x: 0, y: below + em * 1.5, text: '경유지 4 개 모두 허용', size: 10, bold: true,
                    tone: 'ok'
                });
            }
        }
    });
})();