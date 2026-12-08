/**
 * 그래프 색칠 — 2.5D 시각화
 *
 * 정점 여섯 개를 블록으로 놓고 간선으로 잇는다. 이웃이 쓰지 않는 가장 작은 색을 칠하는 그리디, 순서를 바꾸면
 * 색이 늘어나는 함정, 막히면 되돌아가 다시 고르는 백트래킹을 같은 그래프로 이어서 본다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var POS = {
        A: [0, -75],
        B: [-125, 0],
        C: [125, 0],
        D: [-215, 45],
        E: [215, 45],
        F: [0, 60]
    };

    var NAMES = ['A', 'B', 'C', 'D', 'E', 'F'];

    var EDGES = [
        ['A', 'B'],
        ['A', 'C'],
        ['B', 'C'],
        ['B', 'D'],
        ['B', 'F'],
        ['C', 'E'],
        ['C', 'F'],
        ['E', 'F']
    ];

    var COLOR_TONE = ['calm', 'accent', 'ok', 'warn', 'bad'];
    var HW = 30, HH = 15, BODY = 16;
    var CAP_TOP = 148, CAP_GAP = 23;

    var GOALS = [
        '이웃한 정점끼리 다른 색이어야 한다는 규칙',
        '그리디가 이웃이 쓰지 않는 가장 작은 색을 고르는 방법',
        '정점을 보는 순서에 따라 색의 수가 달라진다는 것',
        '막혔을 때 되돌아가 다시 고르는 백트래킹'
    ];

    var STEPS = [
        {
            key: 'intro', name: '색칠 문제', kind: '원리', goal: 0,
            title: '간선으로 이어진 정점은 색이 달라야 합니다',
            body: '그래프 색칠은 간선으로 이어진 두 정점이 서로 다른 색을 갖도록 모든 정점을 칠하는 문제입니다. '
                + '정점 A~F 와 간선 8 개로 이루어진 그래프를 세 가지 방식으로 칠해 봅니다.',
            col: {}, hot: [], cap: ['이웃한 두 정점은 다른 색'], cap2: ['되도록 적은 색으로 모든 정점을 칠하는 것이 목표'],
            hud: [
                ['정점', '6 개', ''],
                ['간선', '8 개', ''],
                ['쓴 색', '0 개', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: 'A, B, C 는 서로 이웃(삼각형)이라 어떻게 해도 최소 3 색이 필요합니다.'
            },
            wide: true
        },
        {
            key: 'greedy-1', name: '그리디 1', kind: '원리', goal: 1,
            title: '이웃이 쓰지 않는 가장 작은 색',
            body: '그리디는 정점을 정해진 순서로 보며 이웃이 쓰지 않는 가장 작은 번호의 색을 칠합니다. 이웃이 많은 B, C, F 순으로 '
                + '봅니다. <code>F</code> 의 이웃 B 와 C 가 색 1, 2 를 쓰고 있어 <code>색 3</code> 을 칠합니다.',
            col: { B: 1, C: 2, F: 3 }, hot: ['F'],
            cap: ['순서 B → C → F → A → E → D', '(이웃 많은 순)'],
            cap2: ['F 의 이웃 B(색 1), C(색 2)', '→ 남은 가장 작은 색 3'],
            hud: [
                ['지금 정점', 'F', ''],
                ['금지 색', '1, 2', 'warn'],
                ['쓴 색', '3 개', '']
            ],
            deltas: [
                ['+', 'B → 색 1, C → 색 2, F → 색 3']
            ]
        },
        {
            key: 'greedy-2', name: '그리디 2', kind: '원리', goal: 1,
            title: '남은 정점도 같은 방식으로',
            body: 'A, E, D 도 이웃이 쓰는 색을 빼고 가장 작은 색을 칠하면 <code>색 3 개</code> 로 끝납니다. A, B, C 가 삼각형이라 '
                + '3 색이 최소이므로 이 결과가 최적입니다. 최대 차수가 4 이므로 '
                + '그리디는 어떤 순서로도 5 색 이하로 칠합니다.',
            col: { A: 3, B: 1, C: 2, D: 2, E: 1, F: 3 },
            hot: ['A', 'E', 'D'], cap: ['색 3 개로 완성'],
            cap2: ['A → 색 3 (B 1, C 2) · D → 색 2 (B 1)', 'E → 색 1 (C 2, F 3)'],
            hud: [
                ['지금 정점', 'A · E · D', ''],
                ['쓴 색', '3 개', 'good'],
                ['최대 차수', '4', '']
            ],
            deltas: [
                ['+', 'A → 3, E → 1, D → 2'],
                ['+', '색 3 개로 완성']
            ]
        },
        {
            key: 'order-bad', name: '순서의 영향', kind: '함정', goal: 2,
            title: '같은 그래프, 순서만 바꿨는데 4 색',
            body: '알파벳 순서로 칠하면 F 의 이웃 B, C, E 가 색 2, 3, 1 을 모두 쓰고 있어 네 번째 색이 필요합니다. 그리디가 쓰는 '
                + '색의 수는 정점을 보는 순서에 따라 최소보다 많아질 수 있습니다.',
            col: { A: 1, B: 2, C: 3, D: 1, E: 1, F: 4 },
            hot: ['F'], cap: ['알파벳 순서(A → F)로는 색 4 개'],
            cap2: ['F 의 이웃 B(2), C(3), E(1) 가', '색 1~3 을 다 써 버림'],
            hud: [
                ['지금 정점', 'F', ''],
                ['금지 색', '1, 2, 3', 'bad'],
                ['쓴 색', '4 개', 'bad']
            ],
            deltas: [
                ['-', '색 3 개 → 4 개'],
                ['-', '그리디는 최소 색을 보장하지 않음']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: '이웃이 많은 정점부터 보는 방법(Welsh-Powell)도 항상 최소 색을 보장하지는 않습니다.'
            }
        },
        {
            key: 'back-clash', name: '막다른 길', kind: '함정', goal: 3,
            title: '3 색으로 제한하면 F 가 막힙니다',
            body: '이번엔 색을 3 가지만 쓰기로 하고 A~E 를 차례로 칠했습니다. <code>F</code> 의 이웃 B, C, E 가 색 2, 3, 1 을 '
                + '모두 쓰고 있어 어떤 색도 못 칠합니다. 앞의 선택이 잘못됐다는 뜻입니다.',
            col: { A: 1, B: 2, C: 3, D: 1, E: 1 }, hot: ['F'], trial: 'F', clash: ['B', 'C', 'E'],
            fx: ['F', 'bad'], cap: ['색 3 개만 허용 · F 에 쓸 색이 없음'],
            cap2: ['B(2) · C(3) · E(1) 이', '색 1, 2, 3 을 모두 막음'],
            hud: [
                ['지금 정점', 'F', 'bad'],
                ['시도한 색', '1 · 2 · 3', 'bad'],
                ['되돌아간 횟수', '0', '']
            ],
            deltas: [
                ['-', 'F 의 세 색이 모두 충돌']
            ]
        },
        {
            key: 'back-undo', name: '되돌아가기', kind: '원리', goal: 3,
            title: '바로 앞 정점의 선택을 취소합니다',
            body: '백트래킹은 막히면 앞 정점 <code>E</code> 의 색 선택을 취소하고(되돌아가기) 다음 색을 시도합니다. '
                + '한 번 잘못 고른 색도 고칠 수 있다는 것이 그리디와 다른 점입니다.',
            col: { A: 1, B: 2, C: 3, D: 1 }, hot: ['E'], trial: 'E', fx: ['E', 'warn'],
            cap: ['되돌아가기 · E 의 색 1 취소'], cap2: ['E 에 다음 색(2)을 시도하러 돌아옴'],
            hud: [
                ['취소한 정점', 'E', 'warn'],
                ['다음 시도', '색 2', ''],
                ['되돌아간 횟수', '1', 'warn']
            ],
            deltas: [
                ['-', 'E: 색 1 → 취소'],
                ['~', '다음 색 2 를 시도']
            ]
        },
        {
            key: 'back-done', name: '다시 선택', kind: '원리', goal: 3,
            title: 'E 를 2 로 바꾸니 F 가 풀립니다',
            body: '<code>E</code> 에 색 2 를 칠하면 F 의 이웃 색은 2, 3 뿐이라 <code>F</code> 는 색 1 을 쓸 수 있습니다. '
                + '3 색으로 모든 정점이 칠해졌습니다.',
            col: { A: 1, B: 2, C: 3, D: 1, E: 2, F: 1 },
            hot: ['E', 'F'], cap: ['E → 색 2, F → 색 1 · 3 색으로 완성'],
            cap2: ['E(2) 는 이웃 C(3) 와 안 겹치고', 'F(1) 도 B(2), C(3), E(2) 와 안 겹침'],
            hud: [
                ['E', '색 2', 'good'],
                ['F', '색 1', 'good'],
                ['쓴 색', '3 개', 'good']
            ],
            deltas: [
                ['+', 'E → 색 2, F → 색 1'],
                ['+', '3 색으로 완성']
            ]
        },
        {
            key: 'summary', name: '정리', kind: '트레이드오프', goal: 3,
            title: '빠른 길과 정확한 길',
            body: '그리디는 한 번 훑으면 끝나서 빠르지만 순서에 따라 색이 늘 수 있습니다. 백트래킹은 되돌아가며 k 색 가능 여부를 '
                + '확실히 찾지만 최악에는 <code>k^n</code> 가지를 살펴야 해서 정점이 많아지면 급격히 느려집니다.',
            col: { A: 1, B: 2, C: 3, D: 1, E: 2, F: 1 },
            hot: [],
            cap: ['그리디는 빠르지만 순서에 달렸고,', '백트래킹은 정확하지만 느리다'],
            cap2: ['최악에는 3^6 가지 배정을 모두 살펴봄'],
            hud: [
                ['그리디', '빠름 · 근사', 'warn'],
                ['백트래킹', '정확 · 느림', 'warn'],
                ['최소 색', '3 개', 'good']
            ],
            deltas: [
                ['+', '순서가 좋으면 그리디도 최적'],
                ['-', '최적 색칠은 NP-완전 문제']
            ],
            wide: true
        }
    ];

    STEPS.forEach(function (s) {
        if (!s.wide) s.focus = '-1000 -1000 2000 2000';
    });

    /**
     * 선분의 양 끝을 정점 윗면(마름모) 가장자리까지 줄여 글자 밑으로 선이 지나지 않게 한다.
     *
     * @param a 시작 정점 중심 [x, y]
     * @param b 끝 정점 중심 [x, y]
     * @returns [x1, y1, x2, y2]
     */
    function trimmed(a, b) {
        var dx = b[0] - a[0], dy = b[1] - a[1];
        var len = Math.sqrt(dx * dx + dy * dy);
        var ux = dx / len, uy = dy / len;
        var cut = 1 / (Math.abs(ux) / HW + Math.abs(uy) / HH) + 3;
        return [a[0] + ux * cut, a[1] + uy * cut, b[0] - ux * cut, b[1] - uy * cut];
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '그래프 색칠',
        pad: 16,
        aspect: 1.38,
        minW: 500,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '색 1' },
            { tone: 'ok', text: '색 2' },
            { tone: 'warn', text: '색 3' },
            { tone: 'bad', text: '색 4 · 충돌' }
        ],

        /**
         * 정점 여섯 개와 간선 여덟 개를 그린다. 칠한 정점은 색 번호에 해당하는 톤으로 밝히고,
         * 이번 단계에 칠하거나 취소한 정점을 주인공으로 삼는다. 막힌 정점은 충돌하는 이웃과 붉은 선으로 잇는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var pop = k.back(k.seg(t, 0.25, 0.9));
            var clash = step.clash || [];

            EDGES.forEach(function (e) {
                var seg = trimmed(POS[e[0]], POS[e[1]]);
                var bad = step.trial && clash.indexOf(e[0] === step.trial ? e[1] : e[0]) >= 0
                    && (e[0] === step.trial || e[1] === step.trial);
                k.line(svg, {
                    x1: seg[0], y1: seg[1], x2: seg[2], y2: seg[3], tone: bad ? 'bad' : 'calm',
                    w: bad ? 2.8 : 1.8, op: bad ? 0.95 : 0.55, dash: bad ? '6 4' : undefined
                });
            });

            NAMES.forEach(function (n) {
                var p = POS[n];
                var c = step.col[n] || 0;
                var hot = step.hot.indexOf(n) >= 0;
                var rise = hot && c ? 8 * pop : 0;
                var tone = c ? COLOR_TONE[c] : 'calm';
                k.box(svg, {
                    cx: p[0], cy: p[1], hw: HW, hh: HH, body: BODY, tone: tone,
                    state: hot ? 'now' : (c ? 'done' : 'idle'), rise: rise
                });
                k.text(svg, {
                    x: p[0], y: p[1] - rise + 1, text: step.trial === n ? n + ' ?' : n, size: 10,
                    bold: true
                });
                if (c) {
                    k.text(svg, {
                        x: p[0],
                        y: n === 'B' || n === 'C' ? p[1] - HH - 14 - rise : p[1] + HH + BODY + 24,
                        text: '색 ' + c, size: 9, bold: hot,
                        tone: hot ? tone : undefined
                    });
                }
            });

            if (step.fx && t >= 0.4) {
                var q = POS[step.fx[0]];
                k.fx(svg, { kind: 'spot', cx: q[0], cy: q[1], r: 40, tone: step.fx[1] });
            }
            step.cap.forEach(function (line, row) {
                k.text(svg, {
                    x: 0, y: CAP_TOP + row * CAP_GAP, text: line, size: 10, bold: true,
                    tone: step.trial === 'F' ? 'bad' : 'accent'
                });
            });
            step.cap2.forEach(function (line, row) {
                var y = CAP_TOP + (step.cap.length + row) * CAP_GAP + 4;
                k.text(svg, { x: 0, y: y, text: line, size: 9.5 });
            });
        }
    });
})();