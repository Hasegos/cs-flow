/**
 * 균형 이진트리 AVL · 레드-블랙 — 2.5D 시각화
 *
 * 작은 등각 블록으로 트리를 놓고 삽입 뒤 깨지는 자리를 짚는다. AVL 은 회전으로, 레드-블랙은
 * 색 바꾸기와 회전으로 고친다. 마지막 단계에서 정렬된 키 15개를 넣은 세 트리의 높이를 견준다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var DX = 66, DY = 68, Y0 = -104;
    var HW = 26, HH = 16, BODY = 14;
    var BH = 13, BB = 12;
    var CAP_Y = 150;
    var AVL_SKEW = T(10, null, T(20, null, T(30)));
    var AVL_ONE = T(20, T(10), T(30));
    var AVL_RL = T(20, T(10), T(40, T(30, T(25)), T(50)));
    var AVL_DONE = T(30, T(20, T(10), T(25)), T(40, null, T(50)));
    var RB_CLASH = T(10, T(7, null, null, 'R'), T(18, T(15, null, null, 'R'), null, 'R'));
    var RB_RECOLOR = T(10, T(7), T(18, T(15, null, null, 'R')));
    var RB_ROTATE = T(10, T(7), T(16, T(15, null, null, 'R'), T(18, null, null, 'R')));

    var BARS = [
        { name: '일반 이진 탐색 트리', h: 15, tone: 'bad', note: '정렬된 입력이면 한쪽으로만 자람' },
        { name: 'AVL 트리', h: 4, tone: 'accent', note: '회전 11번 · 엄격하게 균형' },
        { name: '레드-블랙 트리', h: 6, tone: 'warn', note: '회전 9번 · 느슨하게 균형' }
    ];

    var BAR_UNIT = 22, BAR_X0 = -190;

    var GOALS = [
        '균형 인수가 깨지는 순간과 회전으로 고치는 방법',
        '레드-블랙이 색 바꾸기와 회전으로 균형을 맞추는 방법',
        '두 트리 모두 높이가 O(log n) 으로 묶이는 이유',
        'AVL 과 레드-블랙을 어떻게 골라 쓰는지'
    ];

    var STEPS = [
        {
            key: 'avl-skew', name: 'AVL 불균형', kind: '원리', goal: 0,
            title: '10, 20, 30 을 차례로 넣으면',
            body: '키가 오름차순이면 모두 오른쪽으로만 붙습니다. 노드 <code>10</code> 의 균형 인수가 <code>-2</code> 가 되어 '
                + '허용 범위(-1, 0, 1)를 벗어났습니다.',
            mode: 'avl', tree: AVL_SKEW, hot: [10], bad: 10, cap: '노드 10 불균형 (균형 인수 -2)',
            note: '노드 위 숫자 = 균형 인수 (왼쪽 높이 - 오른쪽 높이)',
            hud: [
                ['삽입한 키', '30', ''],
                ['10 의 균형 인수', '-2', 'bad'],
                ['회전', '0 번', '']
            ],
            deltas: [
                ['~', '10 의 균형 인수: -1 → -2'],
                ['-', 'RR 경우: 오른쪽 자식의 오른쪽에 삽입']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: 'AVL 은 모든 노드의 균형 인수를 -1, 0, 1 로 유지하는 이진 탐색 트리입니다.'
            }
        },
        {
            key: 'avl-rotate', name: '왼쪽 회전', kind: '원리', goal: 0,
            title: '10 기준 왼쪽 회전 한 번',
            body: 'RR 경우는 <code>10</code> 을 기준으로 왼쪽 회전 한 번이면 됩니다. <code>20</code> 이 서브트리의 루트가 되고 '
                + '<code>10</code> 은 그 왼쪽 자식이 됩니다.',
            mode: 'avl', tree: AVL_ONE, hot: [20], cap: '왼쪽 회전 후 20 이 위로 올라옴',
            note: '노드 위 숫자 = 균형 인수 (왼쪽 높이 - 오른쪽 높이)',
            hud: [
                ['삽입한 키', '30', ''],
                ['20 의 균형 인수', '0', 'good'],
                ['회전', '1 번', 'good']
            ],
            deltas: [
                ['~', '루트: 10 → 20'],
                ['+', '모든 균형 인수가 0']
            ]
        },
        {
            key: 'avl-rl', name: 'AVL RL 경우', kind: '함정', goal: 0,
            title: '40, 50, 25 를 넣으면 이번엔 RL',
            body: '40, 50 은 같은 방식으로 고쳐졌습니다. 25 는 <code>20</code> 의 오른쪽 자식 <code>40</code> 의 왼쪽 '
                + '서브트리로 들어가 <code>20</code> 의 균형 인수가 <code>-2</code> 가 됩니다. 모양이 꺾여 있어 회전 한 번으로는 '
                + '안 됩니다.',
            mode: 'avl', tree: AVL_RL, hot: [25, 20], bad: 20, cap: '키 25 삽입 → 노드 20 불균형 (RL)',
            note: '노드 위 숫자 = 균형 인수 (왼쪽 높이 - 오른쪽 높이)',
            hud: [
                ['삽입한 키', '25', ''],
                ['20 의 균형 인수', '-2', 'bad'],
                ['회전', '2 번', '']
            ],
            deltas: [
                ['~', '20 의 균형 인수: -1 → -2'],
                ['-', 'RL 경우는 회전 두 번']
            ]
        },
        {
            key: 'avl-fix', name: '이중 회전', kind: '원리', goal: 0,
            title: '회전 두 번으로 균형 복구',
            body: '먼저 오른쪽 자식 <code>40</code> 을 기준으로 오른쪽 회전해 RR 모양으로 펴고, 이어서 <code>20</code> 을 기준으로 '
                + '왼쪽 회전합니다. <code>30</code> 이 루트가 되어 모든 균형 인수가 -1, 0, 1 로 돌아옵니다.',
            mode: 'avl', tree: AVL_DONE, hot: [30], cap: '40 오른쪽 회전 → 20 왼쪽 회전, 30 이 위로',
            note: '노드 위 숫자 = 균형 인수 (왼쪽 높이 - 오른쪽 높이)',
            hud: [
                ['삽입한 키', '25', ''],
                ['루트', '30', 'good'],
                ['회전', '4 번', 'good']
            ],
            deltas: [
                ['~', '루트: 20 → 30'],
                ['+', '삽입 하나에 회전은 최대 두 번']
            ]
        },
        {
            key: 'rb-clash', name: '빨강-빨강 충돌', kind: '원리', goal: 1,
            title: '새 노드는 빨강으로 넣습니다',
            body: '레드-블랙은 노드에 색을 두고 규칙으로 균형을 맞춥니다. <code>15</code> 를 빨강으로 넣었더니 부모 <code>18</code> '
                + '도 빨강이어서 빨강 노드의 자식은 검정이어야 한다는 규칙이 깨졌습니다. 삼촌 <code>7</code> 의 색을 봅니다.',
            mode: 'rb', tree: RB_CLASH, hot: [15], bad: 15, cap: '빨강-빨강 충돌 (18, 15) · 삼촌 7 이 빨강',
            note: '빨강 블록 = 빨강 노드, 파랑 블록 = 검정 노드',
            hud: [
                ['삽입한 키', '15', ''],
                ['충돌', '18 - 15', 'bad'],
                ['삼촌 7', '빨강', 'warn']
            ],
            deltas: [
                ['+', '15 를 빨강으로 삽입'],
                ['-', '빨강 부모 18 과 충돌']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '규칙: 루트는 검정, 빨강의 자식은 검정, 모든 경로의 검정 노드 수가 같아야 합니다.'
            }
        },
        {
            key: 'rb-recolor', name: '색만 바꿈', kind: '트레이드오프', goal: 1,
            title: '삼촌이 빨강이면 색만 바꿉니다',
            body: '부모 <code>18</code> 과 삼촌 <code>7</code> 을 검정으로 바꿉니다. 조부모 <code>10</code> 은 루트라 '
                + '검정으로 둡니다. 회전 없이 끝나서 재균형 비용이 작습니다.',
            mode: 'rb', tree: RB_RECOLOR, hot: [7, 18], cap: '삼촌 빨강: 색만 바꿈 (회전 없음)',
            note: '빨강 블록 = 빨강 노드, 파랑 블록 = 검정 노드',
            hud: [
                ['삽입한 키', '15', ''],
                ['회전', '0 번', 'good'],
                ['바꾼 색', '7 · 18', 'good']
            ],
            deltas: [
                ['~', '7, 18: 빨강 → 검정'],
                ['+', '회전 없이 규칙 복구']
            ]
        },
        {
            key: 'rb-rotate', name: '회전', kind: '원리', goal: 1,
            title: '16 을 넣으면 회전으로 끝납니다',
            body: '<code>16</code> 이 <code>15</code> 의 안쪽 자식이고 삼촌이 검정(없음)이면 회전으로 풉니다. '
                + '두 번 회전하고 <code>16</code> 을 검정, 양옆을 빨강으로 칠하면 규칙이 모두 지켜집니다.',
            mode: 'rb', tree: RB_ROTATE, hot: [16], cap: '삼촌 검정: 회전 후 16 검정, 15 · 18 빨강',
            note: '빨강 블록 = 빨강 노드, 파랑 블록 = 검정 노드',
            hud: [
                ['삽입한 키', '16', ''],
                ['회전', '2 번', 'good'],
                ['서브트리 루트', '16', 'good']
            ],
            deltas: [
                ['~', '서브트리 루트: 18 → 16'],
                ['+', '삼촌이 검정이면 회전 한두 번']
            ]
        },
        {
            key: 'cmp', name: '높이 비교', kind: '트레이드오프', goal: 3,
            title: '키 1~15 를 정렬해 넣으면',
            body: '일반 이진 탐색 트리는 높이가 <code>15</code> 로 연결 리스트가 됩니다. AVL 은 <code>4</code>, 레드-블랙은 '
                + '<code>6</code> 입니다. 둘 다 O(log n) 이고, AVL 은 탐색에, 레드-블랙은 삽입 · 삭제의 재균형 비용에 유리한 '
                + '경향이 있습니다.',
            mode: 'cmp',
            hud: [
                ['일반 BST 높이', '15', 'bad'],
                ['AVL 높이', '4', 'good'],
                ['레드-블랙 높이', '6', 'good']
            ],
            deltas: [
                ['-', 'BST: 탐색 O(n)'],
                ['+', 'AVL · 레드-블랙: 탐색 O(log n)']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '이론 상한은 AVL 약 1.44 log2(n + 2), 레드-블랙 2 log2(n + 1) 입니다.'
            },
            wide: true
        }
    ];

    /**
     * 트리 노드 하나.
     *
     * @param k 키
     * @param l 왼쪽 자식
     * @param r 오른쪽 자식
     * @param c 색. R 이면 빨강, 아니면 검정
     * @returns 노드 { k, l, r, c }
     */
    function T(k, l, r, c) {
        return { k: k, l: l || null, r: r || null, c: c || 'B' };
    }

    /**
     * 트리의 중위 순서를 가로 칸으로, 깊이를 세로 칸으로 놓는다.
     *
     * @param tree 루트 노드
     * @returns 키 → 자리 { x, y }
     */
    function place(tree) {
        var order = [], pos = {};
        walk(tree, 0);
        order.forEach(function (o, i) {
            pos[o[0]] = { x: (i - (order.length - 1) / 2) * DX, y: Y0 + o[1] * DY };
        });

        /**
         * 중위 순서로 노드를 모은다.
         *
         * @param n 노드
         * @param d 깊이
         */
        function walk(n, d) {
            if (!n) return;
            walk(n.l, d + 1);
            order.push([n.k, d]);
            walk(n.r, d + 1);
        }
        return pos;
    }

    /**
     * 트리의 노드를 모두 모은다.
     *
     * @param n 루트 노드
     * @param out 모을 배열
     * @returns 받은 배열
     */
    function nodesOf(n, out) {
        if (!n) return out;
        out.push(n);
        nodesOf(n.l, out);
        nodesOf(n.r, out);
        return out;
    }

    /**
     * 노드 아래 트리의 높이.
     *
     * @param n 노드
     * @returns 높이. 비면 0
     */
    function height(n) {
        return n ? 1 + Math.max(height(n.l), height(n.r)) : 0;
    }

    /**
     * 트리를 그린다. 이전 단계에 있던 노드는 옛 자리에서 새 자리로 옮기고, 새 노드는 위에서 내려앉는다. 연결선은 부모 상자 아래에서 자식 상자 위까지만 이어 글자를
     * 지나지 않게 하고, 균형 인수는 부모가 있는 쪽의 반대편 옆에 놓는다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param prev 이전 단계 (같은 종류가 아니면 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구
     */
    function drawTree(svg, step, prev, t, k) {
        var cur = place(step.tree);
        var old = prev ? place(prev.tree) : {};
        var oldNode = {};
        if (prev) nodesOf(prev.tree, []).forEach(function (n) {
            oldNode[n.k] = n;
        });
        var mv = k.ez(k.seg(t, 0, 0.65));
        var pop = k.ez(k.seg(t, 0.35, 0.9));
        var list = nodesOf(step.tree, []);
        var isRb = step.mode === 'rb';
        var side = {};
        list.forEach(function (n) {
            if (n.l) side[n.l.k] = -1;
            if (n.r) side[n.r.k] = 1;
        });

        /**
         * 키의 지금 자리. 이전 단계에도 있던 노드는 옛 자리에서 옮겨 온다.
         *
         * @param key 노드 키
         * @returns 자리 { x, y }
         */
        function at(key) {
            var c = cur[key], o = old[key];
            if (!o) return c;
            return { x: k.lerp(o.x, c.x, mv), y: k.lerp(o.y, c.y, mv) };
        }

        list.forEach(function (n) {
            [n.l, n.r].forEach(function (ch) {
                if (!ch) return;
                var a = at(n.k), b = at(ch.k);
                k.line(svg, {
                    x1: a.x, y1: a.y + HH + BODY - 3, x2: b.x, y2: b.y - HH + 3, tone: 'calm',
                    w: 1.6, op: 0.7
                });
            });
        });

        list.forEach(function (n) {
            var p = at(n.k);
            var rise = old[n.k] ? 0 : 18 * (1 - pop);
            var tone = 'accent';
            if (isRb) {
                var was = oldNode[n.k] ? oldNode[n.k].c : n.c;
                var c = t < 0.5 ? was : n.c;
                tone = c === 'R' ? 'bad' : 'calm';
            } else if (step.bad === n.k) tone = 'bad';
            k.box(svg, {
                cx: p.x, cy: p.y, hw: HW, hh: HH, body: BODY, tone: tone,
                state: step.hot.indexOf(n.k) >= 0 ? 'now' : 'done', rise: rise
            });
            k.text(svg, { x: p.x, y: p.y - rise + 1, text: String(n.k), size: 9.5, bold: true });
            if (!isRb) {
                var b = height(n.l) - height(n.r);
                k.text(svg, {
                    x: p.x + (side[n.k] || 1) * (HW + 12), y: p.y - HH - rise, text: String(b),
                    size: 9, bold: true,
                    tone: Math.abs(b) > 1 ? 'bad' : 'ok'
                });
            }
        });

        if (step.bad !== undefined && t >= 0.4) {
            var q = cur[step.bad];
            k.fx(svg, { kind: 'spot', cx: q.x, cy: q.y, r: 24, tone: 'bad' });
        }
        var cap = k.text(svg, {
            x: 0, y: CAP_Y, text: step.cap, size: 10, bold: true,
            tone: step.bad !== undefined ? 'bad' : 'accent', plate: true
        });
        k.mark(cap, 'label');
        k.text(svg, { x: 0, y: CAP_Y + 24, text: step.note, size: 9, dim: true });
    }

    /**
     * 정렬된 키를 넣었을 때 세 트리의 높이를 가로 막대로 그린다.
     *
     * @param svg 그릴 SVG 루트
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구
     */
    function drawBars(svg, t, k) {
        var grow = k.ez(k.seg(t, 0, 0.8));
        BARS.forEach(function (b, i) {
            var y = -128 + i * 128;
            var w = b.h * BAR_UNIT * grow;
            k.text(svg, {
                x: BAR_X0, y: y - BH - 20, text: b.name, size: 9.5, bold: true, anchor: 'start'
            });
            if (w > 2) {
                k.box(svg, {
                    cx: BAR_X0 + w / 2, cy: y, hw: w / 2, hh: BH + 1, body: BB, tone: b.tone,
                    state: 'now'
                });
            }
            k.text(svg, {
                x: BAR_X0 + w + 14, y: y, text: '높이 ' + Math.round(b.h * grow), size: 9.5,
                bold: true,
                tone: b.tone, anchor: 'start'
            });
            k.text(svg, {
                x: BAR_X0, y: y + BH + BB + 26, text: b.note, size: 9, dim: true, anchor: 'start'
            });
        });
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '균형 이진트리 AVL · 레드-블랙',
        pad: 16,
        aspect: 1.62,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: 'AVL 노드' },
            { tone: 'bad', text: '불균형 · 빨강 노드' },
            { tone: 'calm', text: '검정 노드' }
        ],

        /**
         * AVL 과 레드-블랙 트리를 등각 블록으로 놓고 삽입 뒤 깨진 자리와 회전 · 색 바꾸기를 보여 준다.
         * 마지막 단계는 정렬된 키 15개를 넣었을 때 세 트리의 높이를 막대로 견준다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            if (step.mode === 'cmp') drawBars(svg, t, k);
            else drawTree(svg, step, prev && prev.mode === step.mode ? prev : null, t, k);
        }
    });
})();