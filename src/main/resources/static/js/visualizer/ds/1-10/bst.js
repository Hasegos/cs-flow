/**
 * 이진 탐색 트리 — 2.5D 시각화
 *
 * 왼쪽 < 부모 < 오른쪽 규칙을 작은 트리로 보이고, 40 을 찾을 때 비교마다 절반을 버리는 모습,
 * 65 를 삽입할 때 빈 자리에 붙는 모습, 정렬된 입력이 한 줄이 되는 최악의 경우를 차례로 따라간다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var POS = {
        '20': [-195, 60],
        '30': [-130, -40],
        '40': [-65, 60],
        '50': [0, -140],
        '60': [65, 60],
        '65': [110, 195],
        '70': [130, -40],
        '80': [195, 60]
    };

    var CHAIN = {
        '10': [-150, -140],
        '20': [-50, -50],
        '30': [50, 40],
        '40': [150, 130]
    };

    var PARENT = { '20': 30, '30': 50, '40': 30, '60': 70, '65': 60, '70': 50, '80': 70 };
    var CHAIN_PARENT = { '20': 10, '30': 20, '40': 30 };
    var TREE = [50, 30, 70, 20, 40, 60, 80];

    var GOALS = [
        '왼쪽 < 부모 < 오른쪽 규칙과 탐색에서 비교마다 절반을 버리는 것',
        '삽입이 탐색으로 빈 자리를 찾아 잎으로 붙는 것',
        '정렬된 순서로 넣으면 트리가 한 줄이 되어 O(n) 이 되는 것'
    ];

    var STEPS = [
        {
            key: 'rule', name: '규칙', kind: '원리', goal: 0,
            title: '왼쪽 < 부모 < 오른쪽',
            body: '모든 노드에서 왼쪽 자식은 부모보다 작고 오른쪽 자식은 부모보다 큽니다. '
                + '이 규칙 하나가 탐색과 삽입의 길잡이가 됩니다.',
            show: TREE, cur: null, path: [], dead: [], banner: '왼쪽 < 부모 < 오른쪽',
            notes: [[30, 'l', '30 < 50'], [70, 'r', '70 > 50'], [50, 'r', '부모']],
            hud: [
                ['지금 하는 일', '규칙 확인', ''],
                ['비교 횟수', '0 번', ''],
                ['남은 후보', '7 개', '']
            ],
            wide: true
        },
        {
            key: 'search-root', name: '50 비교', kind: '원리', goal: 0,
            title: '40 을 찾습니다 — 루트 50 과 비교',
            body: '<code>40 &lt; 50</code> 이므로 오른쪽 가지 전체(70 · 60 · 80)를 한 번에 버립니다.',
            show: TREE, cur: 50, path: [50], dead: [70, 60, 80], markAll: true,
            notes: [[50, 'r', '비교 1번 · 40 < 50 → 왼쪽'], [70, 'r', '여기는 모두 50보다 큼 → 버림']],
            hud: [
                ['지금 하는 일', '40 탐색', 'good'],
                ['비교 횟수', '1 번', ''],
                ['남은 후보', '3 개', 'good']
            ],
            deltas: [
                ['~', '남은 후보: 7 → 3 개'],
                ['+', '오른쪽 가지 3개를 비교 없이 버립니다']
            ]
        },
        {
            key: 'search-mid', name: '30 비교', kind: '원리', goal: 0,
            title: '30 과 비교',
            body: '<code>40 &gt; 30</code> 이므로 오른쪽으로 갑니다. 30 의 왼쪽 가지(20)도 버립니다.',
            show: TREE, cur: 30, path: [50, 30], dead: [70, 60, 80, 20], markAll: true,
            notes: [
                [50, 'r', '비교 1번 · 40 < 50 → 왼쪽'],
                [30, 'l', '비교 2번 · 40 > 30 → 오른쪽'],
                [20, 'b', '버림']
            ],
            hud: [
                ['지금 하는 일', '40 탐색', 'good'],
                ['비교 횟수', '2 번', ''],
                ['남은 후보', '1 개', 'good']
            ],
            deltas: [
                ['~', '남은 후보: 3 → 1 개']
            ]
        },
        {
            key: 'search-hit', name: '찾음', kind: '원리', goal: 0,
            title: '40 을 찾았습니다',
            body: '3번 비교로 7개 중에서 찾았습니다. 한 번 비교할 때마다 후보가 거의 절반으로 줄었습니다.',
            show: TREE, cur: 40, path: [50, 30, 40], dead: [70, 60, 80, 20], hit: 40, markAll: true,
            notes: [
                [50, 'r', '비교 1번 · 40 < 50'],
                [30, 'l', '비교 2번 · 40 > 30'],
                [40, 'b', '비교 3번 · 40 = 40 찾음']
            ],
            hud: [
                ['지금 하는 일', '탐색 끝', 'good'],
                ['비교 횟수', '3 번', 'good'],
                ['남은 후보', '0 개', '']
            ],
            deltas: [
                ['~', '40 = 40 일치'],
                ['+', '7개 중 3번 비교']
            ]
        },
        {
            key: 'insert-walk', name: '65 내려감', kind: '원리', goal: 1,
            title: '65 를 넣습니다 — 먼저 탐색',
            body: '삽입은 탐색과 같습니다. 50 → 70 → 60 으로 내려가다 <code>65 &gt; 60</code> 인데 '
                + '60 의 오른쪽이 비어 있으면 거기가 65 의 자리입니다.',
            show: TREE, cur: 60, path: [50, 70, 60], dead: [30, 20, 40, 80], slot: [110, 195],
            markAll: true,
            notes: [
                [50, 'r', '65 > 50 → 오른쪽'],
                [70, 'r', '65 < 70 → 왼쪽'],
                [60, 'b', '비교 3번 · 65 > 60 → 오른쪽']
            ],
            hud: [
                ['지금 하는 일', '65 삽입 자리 찾기', 'good'],
                ['비교 횟수', '3 번', ''],
                ['남은 후보', '빈 자리 1곳', 'good']
            ],
            deltas: [
                ['~', '60 의 오른쪽이 비어 있음']
            ]
        },
        {
            key: 'insert-attach', name: '65 붙임', kind: '원리', goal: 1,
            title: '빈 자리에 붙입니다',
            body: '새 값은 언제나 잎(끝)에 붙습니다. 기존 노드는 하나도 옮기지 않습니다.',
            show: TREE.concat([65]), cur: 65, path: [50, 70, 60], dead: [30, 20, 40, 80], fresh: 65,
            notes: [[65, 'b', '빈 자리에 잎으로 붙음']],
            hud: [
                ['지금 하는 일', '노드 연결', 'good'],
                ['비교 횟수', '3 번', ''],
                ['저장 노드', '8 개', 'good']
            ],
            deltas: [
                ['+', '65 가 60 의 오른쪽 자식이 됨'],
                ['-', '다른 노드는 그대로']
            ]
        },
        {
            key: 'worst', name: '최악', kind: '트레이드오프', goal: 2,
            title: '정렬된 순서로 넣으면 한 줄이 됩니다',
            body: '10 · 20 · 30 · 40 을 이 순서로 넣으면 모두 오른쪽으로만 붙습니다. '
                + '40 을 찾으려면 4번 다 비교해야 하니, 높이가 n 이 되어 O(n) 입니다.',
            chain: true, cur: 40, path: [10, 20, 30, 40], dead: [], markAll: true,
            notes: [
                [10, 'r', '비교 1번'],
                [20, 'r', '비교 2번'],
                [30, 'r', '비교 3번'],
                [40, 'r', '비교 4번 → O(n)']
            ],
            hud: [
                ['지금 하는 일', '정렬된 입력', 'bad'],
                ['비교 횟수', '4 번', 'bad'],
                ['트리 높이', '4', 'bad']
            ],
            deltas: [
                ['~', '비교 횟수: 3 → 4 번'],
                ['-', '절반을 버리지 못함']
            ]
        },
        {
            key: 'summary', name: '정리', kind: '정리', goal: 2,
            title: '높이가 곧 비용입니다',
            body: '탐색 · 삽입 · 삭제의 비용은 트리 높이에 비례합니다. 균형이면 O(log n), '
                + '한쪽으로 치우치면 O(n) 입니다.',
            show: TREE, cur: null, path: [], dead: [], allDone: true, banner: '왼쪽 < 부모 < 오른쪽',
            foot: [['균형: 높이 3, 비교 3번 → O(log n)', 'ok'], ['한 줄: 높이 n, 비교 n번 → O(n)', 'bad']],
            hud: [
                ['지금 하는 일', '정리', ''],
                ['균형', 'O(log n)', 'good'],
                ['치우침', 'O(n)', 'bad']
            ],
            wide: true
        }
    ];

    /**
     * 노드 옆 글자의 자리를 정한다.
     *
     * @param p 노드 중심 [x, y]
     * @param side l(왼쪽) · r(오른쪽) · b(아래)
     * @returns { x, y, anchor }
     */
    function noteAt(p, side) {
        if (side === 'l') return { x: p[0] - 40, y: p[1], anchor: 'end' };
        if (side === 'r') return { x: p[0] + 40, y: p[1], anchor: 'start' };
        return { x: p[0], y: p[1] + 76, anchor: 'middle' };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '이진 탐색 트리 — 탐색 · 삽입 · 최악의 경우',
        aspect: 1.15,
        minW: 520,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '지나가는 노드' },
            { tone: 'ok', text: '찾음 · 새 노드' },
            { tone: 'calm', text: '남은 후보 · 버린 가지' }
        ],

        /**
         * 트리(또는 정렬 입력의 한 줄)를 그린다. 지나간 노드는 강조색, 버린 가지는 흐리게 두고,
         * 비교 글자는 해당 노드 바로 옆에 붙인다. 새 노드는 부모 자리에서 내려와 붙는다.
         *
         * @param svg 그릴 SVG 루트
         * @param s 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, s, prev, t, k) {
            var pos = s.chain ? CHAIN : POS;
            var parent = s.chain ? CHAIN_PARENT : PARENT;
            var show = s.chain ? [10, 20, 30, 40] : s.show;
            var e = k.ez(t);

            /**
             * 노드의 지금 좌표. 새로 붙는 노드는 부모 자리에서 내려온다.
             *
             * @param v 노드 값
             * @returns 좌표 [x, y]
             */
            function where(v) {
                var p = pos[v];
                if (v !== s.fresh || !parent[v]) return p;
                var from = pos[parent[v]];
                return [k.lerp(from[0], p[0], e), k.lerp(from[1], p[1], e)];
            }

            show.forEach(function (v) {
                var up = parent[v];
                if (!up || show.indexOf(up) < 0) return;
                var a = where(up), b = where(v);
                var on = s.path.indexOf(v) >= 0;
                var dead = s.dead.indexOf(v) >= 0;
                k.link(svg, {
                    x1: a[0], y1: a[1] + 20, x2: b[0], y2: b[1] - 20, arrow: 'none',
                    tone: on ? 'accent' : 'calm',
                    op: v === s.fresh ? e : (dead ? 0.18 : (on ? 0.9 : 0.5)),
                    t: v === s.fresh && t < 1 ? e : null, ring: 'accent'
                });
            });

            if (s.slot) {
                k.circle(svg, {
                    cx: s.slot[0], cy: s.slot[1], r: 17, tone: 'ok', fill: 'none', w: 1.8, op: 0.85
                });
                k.text(svg, {
                    x: s.slot[0] + 28, y: s.slot[1], text: '빈 자리', size: 10, anchor: 'start',
                    bold: true, tone: 'ok'
                });
            }

            show.forEach(function (v) {
                var p = where(v);
                var isCur = v === s.cur;
                var onPath = s.path.indexOf(v) >= 0;
                var dead = s.dead.indexOf(v) >= 0;
                var tone = s.hit === v || v === s.fresh ? 'ok'
                    : (onPath || isCur ? 'accent' : 'calm');
                var state = isCur ? 'now' : (dead ? 'idle' : 'done');
                var hw = Math.max(24, k.textW(String(v), 10) / 2 + 10);
                var rise = isCur ? 5 * e : 0;
                k.box(svg, {
                    cx: p[0], cy: p[1], hw: hw, hh: 16, body: 28, tone: tone, state: state,
                    rise: rise
                });
                var name = k.text(svg, {
                    x: p[0], y: p[1] - rise, text: String(v), size: 10, bold: true, dim: dead
                });
                if (s.markAll) k.mark(name, 'label');
            });

            if (s.hit) {
                var h = pos[s.hit];
                k.fx(svg, { kind: 'spot', cx: h[0], cy: h[1], r: 30, tone: 'ok' });
            }

            (s.notes || []).forEach(function (n) {
                if (show.indexOf(n[0]) < 0) return;
                var at = noteAt(where(n[0]), n[1]);
                var tone = s.hit === n[0] || n[0] === s.fresh ? 'ok' : (n[
                    0
                ] === s.cur ? 'accent' : null);
                var made = k.text(svg, {
                    x: at.x, y: at.y, text: n[2], size: 10, anchor: at.anchor,
                    wrap: n[1] === 'b' ? 180 : 125,
                    bold: n[0] === s.cur, tone: tone || undefined, plate: true
                });
                if (n[0] === s.cur || s.markAll) k.mark(made, 'label');
            });

            if (s.banner) {
                k.text(svg, {
                    x: 0, y: -205, text: s.banner, size: 12, bold: true, wrap: 420, plate: true
                });
            }

            (s.foot || []).forEach(function (f, i) {
                k.text(svg, {
                    x: 0, y: 150 + i * 36, text: f[0], size: 11, bold: true, tone: f[1], wrap: 520,
                    plate: true
                });
            });
        }
    });
})();