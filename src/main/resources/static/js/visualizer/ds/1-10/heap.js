/**
 * 힙(Max-Heap) — 2.5D 시각화
 *
 * 완전 이진 트리 한 그루와 그 값이 놓인 배열 한 줄을 위아래로 둔다. 4 · 8 · 15 · 16 · 23 · 42 를 넣으며
 * 값이 부모보다 크면 위로 올라가고(Heapify-Up), 루트를 꺼내면 끝 값이 내려온다(Heapify-Down).
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var TX = [0, -140, 140, -210, -70, 70];
    var TY = [-150, -60, -60, 30, 30, 30];
    var AY = 140;
    var NODE_HW = 32, NODE_HH = 21;
    var CELL_DX = 90, CELL_HW = 39;
    var CAP_Y = 232;

    var EDGES = [
        [0, 1],
        [0, 2],
        [1, 3],
        [1, 4],
        [2, 5]
    ];

    var GOALS = [
        '힙은 부모가 자식보다 큰 완전 이진 트리라는 것',
        '삽입은 끝에 붙이고 위로 올리는 Heapify-Up 이라는 것',
        '삭제는 루트를 빼고 끝 값을 내리는 Heapify-Down 이라는 것',
        '힙에서 최댓값을 반복해서 꺼내면 정렬이 된다는 것'
    ];

    var STEPS = [
        {
            key: 'start', name: '빈 힙', kind: '원리', goal: 0,
            title: '빈 Max-Heap',
            body: '위에는 트리, 아래에는 같은 값이 놓인 배열이 있습니다. 힙은 트리지만 배열 하나로 만들어, '
                + '인덱스 <code>i</code> 의 부모는 <code>(i - 1) / 2</code>, 자식은 <code>2i + 1</code>, '
                + '<code>2i + 2</code> 입니다. 4 → 8 → 15 → 16 → 23 → 42 를 차례로 넣습니다.',
            arr: [], size: 0, hot: [], born: {},
            hud: [
                ['힙 크기', '0', ''],
                ['규칙', '부모 ≥ 자식', ''],
                ['넣을 순서', '4 · 8 · 15 …', '']
            ],
            wide: true
        },
        {
            key: 'insert1', name: '4 · 8 삽입', kind: '원리', goal: 1,
            title: '끝에 붙이고, 부모보다 크면 올린다',
            body: '4 는 루트가 됩니다. 8 은 배열 끝(인덱스 1)에 붙었는데 부모(인덱스 0)의 4 보다 크니 '
                + '서로 바꿉니다. 이것이 <code>Heapify-Up</code> 입니다. 루트에 닿으면 멈춥니다.',
            arr: [8, 4], size: 2, hot: [0, 1], born: { 4: 0, 8: 1 }, tag: '8 이 4 보다 커서 교환',
            hud: [
                ['힙 크기', '2', 'good'],
                ['연산', 'Heapify-Up', 'warn'],
                ['교환', '1 회', 'warn']
            ],
            deltas: [
                ['+', '4, 8 삽입'],
                ['~', '배열: [8, 4]']
            ]
        },
        {
            key: 'insert2', name: '15 삽입', kind: '원리', goal: 1,
            title: '15 가 루트까지',
            body: '15 는 인덱스 2 에 붙고 부모 8 보다 큽니다. 교환하면 15 가 루트, 8 이 인덱스 2 로 내려옵니다. '
                + '자식은 항상 부모보다 작거나 같은 상태가 유지됩니다.',
            arr: [15, 4, 8], size: 3, hot: [0, 2], born: { 15: 2 }, tag: '15 가 8 을 밀어내고 루트로',
            hud: [
                ['힙 크기', '3', 'good'],
                ['연산', 'Heapify-Up', 'warn'],
                ['교환', '1 회', 'warn']
            ],
            deltas: [
                ['~', '인덱스 0: 8 → 15'],
                ['~', '인덱스 2: 15 → 8']
            ]
        },
        {
            key: 'insert3', name: '16 삽입', kind: '트레이드오프', goal: 1,
            title: '두 층을 올라간다',
            body: '16 은 인덱스 3 에서 부모 4 와 바꾸고, 인덱스 1 에서 다시 부모 15 와 바꿔 루트에 닿습니다. '
                + '올라갈 수 있는 길은 트리 높이뿐이라 삽입은 <code>O(log n)</code> 입니다.',
            arr: [16, 15, 8, 4], size: 4, hot: [0, 1, 3], born: { 16: 3 }, tag: '16 이 두 번 교환',
            hud: [
                ['힙 크기', '4', 'good'],
                ['연산', 'Heapify-Up', 'warn'],
                ['교환', '2 회', 'warn']
            ],
            deltas: [
                ['~', '16: 인덱스 3 → 0'],
                ['~', '15, 4 는 한 층씩 내려옴']
            ]
        },
        {
            key: 'insert4', name: '23 · 42 삽입', kind: '원리', goal: 1,
            title: 'Max-Heap 완성',
            body: '23 과 42 도 같은 방식으로 올라갑니다. 마지막 42 는 인덱스 5 → 2 → 0 으로 두 번 올라 루트가 됩니다. '
                + '<code>[42, 16, 23, 4, 15, 8]</code> 가 완성된 Max-Heap 입니다. 루트가 항상 최댓값입니다.',
            arr: [42, 16, 23, 4, 15, 8], size: 6, hot: [0, 2, 5], born: { 23: 4, 42: 5 },
            tag: '42 가 루트까지 올라감',
            hud: [
                ['힙 크기', '6', 'good'],
                ['루트', '42', 'good'],
                ['트리 높이', '3 층', '']
            ],
            deltas: [
                ['+', '23, 42 삽입'],
                ['~', '루트: 15 → 42']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '힙은 전체를 정렬하지 않습니다. 부모와 자식 사이의 순서만 지켜서 최댓값을 O(1) 에 꺼냅니다.'
            }
        },
        {
            key: 'extract', name: '루트 꺼내기', kind: '원리', goal: 2,
            title: 'Extract-Max — 루트를 빼고 끝 값을 올린다',
            body: '최댓값 42 는 루트에 있어 바로 꺼냅니다. 빈 루트를 메우려고 배열 끝의 8 을 루트로 옮기면 '
                + '힙 크기가 5 로 줄고, 42 는 정렬된 영역(배열 끝)에 남습니다.',
            arr: [8, 16, 23, 4, 15, 42], size: 5, hot: [0, 5], born: {},
            tag: '42 를 꺼내고 끝 값 8 이 루트로',
            hud: [
                ['힙 크기', '5', 'warn'],
                ['꺼낸 값', '42', 'warn'],
                ['연산', 'Extract-Max', 'warn']
            ],
            deltas: [
                ['-', '루트 42 제거'],
                ['~', '8 이 루트로 이동']
            ]
        },
        {
            key: 'down', name: 'Heapify-Down', kind: '함정', goal: 2,
            title: '더 큰 자식과 바꿔 내려간다',
            body: '루트 8 의 자식은 16 과 23 입니다. 둘 중 큰 쪽(23)과 바꿔야 새 루트가 두 자식보다 큽니다. '
                + '내려온 8 의 자식(인덱스 5)은 힙 밖이라 여기서 멈춥니다. 삭제도 <code>O(log n)</code> 입니다.',
            arr: [23, 16, 8, 4, 15, 42], size: 5, hot: [0, 2], born: {}, tag: '8 이 큰 자식 23 과 교환',
            hud: [
                ['힙 크기', '5', 'good'],
                ['루트', '23', 'good'],
                ['교환', '1 회', 'warn']
            ],
            deltas: [
                ['~', '8: 인덱스 0 → 2'],
                ['~', '루트: 8 → 23']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '작은 자식과 바꾸면 큰 자식이 새 루트보다 커져 힙 규칙이 다시 깨집니다. 늘 큰 자식을 고릅니다.'
            }
        },
        {
            key: 'sort', name: '힙 정렬', kind: '원리', goal: 3,
            title: '꺼낸 값이 모이면 정렬',
            body: 'Extract-Max 를 계속하면 42, 23, 16, 15, 8, 4 순으로 나오고, 이 값이 배열 끝부터 쌓여 '
                + '<code>[4, 8, 15, 16, 23, 42]</code> 가 됩니다. n 번 꺼내는 비용이 각각 log n 이라 '
                + '<code>O(n log n)</code> 이고 추가 메모리가 필요 없습니다.',
            arr: [4, 8, 15, 16, 23, 42], size: 0, hot: [5], born: {}, sorted: true,
            tag: '꺼낸 순서대로 뒤에서부터 채움',
            hud: [
                ['힙 크기', '0', 'good'],
                ['결과', '오름차순', 'good'],
                ['정렬 비용', 'O(n log n)', 'good']
            ],
            deltas: [
                ['+', '배열 전체가 정렬됨'],
                ['+', '추가 메모리 O(1)']
            ]
        }
    ];

    /**
     * 배열 칸 i 의 자리. 가로 간격 90 은 칸 폭 78 보다 커서 겹치지 않는다.
     *
     * @param i 칸 번호
     * @returns 칸 자리 { cx, cy, hw, hh }
     */
    function aCell(i) {
        return { cx: -225 + i * CELL_DX, cy: AY, hw: CELL_HW, hh: NODE_HH };
    }

    /**
     * 트리 노드 i 의 자리.
     *
     * @param i 배열 인덱스
     * @returns 노드 자리 { cx, cy, hw, hh }
     */
    function tNode(i) {
        return { cx: TX[i], cy: TY[i], hw: NODE_HW, hh: NODE_HH };
    }

    /**
     * 칸 하나를 평면 상자로 그린다.
     *
     * @param svg 그릴 SVG 루트
     * @param g 칸 자리 { cx, cy, hw, hh }
     * @param tone 색
     * @param state now · done · idle
     * @param k 그리기 도구
     */
    function drawCell(svg, g, tone, state, k) {
        k.cell(svg, {
            x: g.cx - g.hw, y: g.cy - g.hh, w: g.hw * 2, h: g.hh * 2, r: g.hh * 0.6, tone: tone,
            state: state
        });
    }

    /**
     * 값 하나가 이전 단계의 어느 인덱스에서 왔는지 찾는다. 새로 들어온 값은 붙은 자리에서 시작한다.
     *
     * @param step 지금 단계
     * @param prev 이전 단계
     * @param v 값
     * @param i 지금 인덱스
     * @returns 출발 인덱스
     */
    function source(step, prev, v, i) {
        if (step.born[v] !== undefined) return step.born[v];
        var j = prev ? prev.arr.indexOf(v) : -1;
        return j < 0 ? i : j;
    }

    /**
     * 트리 선이 노드 글자를 가로지르지 않도록, 노드 a 에서 b 쪽으로 가는 선의 시작점을 상자 가장자리로 잡는다.
     *
     * @param a 선이 나가는 노드 자리
     * @param b 선이 향하는 노드 자리
     * @returns 접점 { x, y }
     */
    function edgeEnd(a, b) {
        var dx = b.cx - a.cx, dy = b.cy - a.cy;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        var d = 1 / Math.max(Math.abs(dx / len) / a.hw, Math.abs(dy / len) / a.hh);
        return { x: a.cx + dx / len * d, y: a.cy + dy / len * d };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '힙',
        pad: 16,
        aspect: 1.4,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '힙 안의 값' },
            { tone: 'warn', text: '교환 중인 값' },
            { tone: 'ok', text: '정렬된 자리' }
        ],

        /**
         * 위에 힙 트리, 아래에 같은 값의 배열 한 줄을 그린다. 값은 이전 자리에서 새 자리로 미끄러지고,
         * 교환에 걸린 칸이 밝다. 힙 밖으로 빠진 값은 트리에서 사라지고 배열 끝에 초록으로 남는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var p = prev && prev !== step ? prev : null;
            var slide = k.ez(k.seg(t, 0.15, 0.85));
            var i, g, v;

            k.text(svg,
                { x: -300, y: -218, text: 'MAX-HEAP — 트리', size: 10, bold: true, tone: 'accent',
                anchor: 'start' });
            k.text(svg, { x: -300, y: 84, text: '배열 — 같은 값, 같은 순서', size: 10, bold: true,
                tone: 'accent', anchor: 'start' });

            for (i = 0; i < EDGES.length; i++) {
                if (EDGES[i][1] < step.size) {
                    var a = tNode(EDGES[i][0]), b = tNode(EDGES[i][1]);
                    var e1 = edgeEnd(a, b), e2 = edgeEnd(b, a);
                    k.line(svg, {
                        x1: e1.x, y1: e1.y, x2: e2.x, y2: e2.y, tone: 'calm', w: 1.6, op: 0.7
                    });
                }
            }
            for (i = 0; i < 6; i++) {
                v = step.arr[i];
                var inHeap = i < step.size;
                var hot = step.hot.indexOf(i) >= 0;
                var sortedTone = !inHeap && v !== undefined;
                g = tNode(i);
                if (inHeap) {
                    drawCell(svg, g, hot ? 'warn' : 'accent', hot ? 'now' : 'done', k);
                    var from = p ? source(step, p, v, i) : i;
                    var tp = tNode(from);
                    k.text(svg, {
                        x: k.lerp(tp.cx, g.cx, slide), y: k.lerp(tp.cy, g.cy, slide) + 1, text: v,
                        size: 13,
                        bold: true
                    });
                }
                g = aCell(i);
                drawCell(svg, g, sortedTone ? 'ok' : (hot ? 'warn' : 'accent'),
                    hot ? 'now' : (v === undefined ? 'idle' : 'done'), k);
                if (v === undefined) {
                    k.text(svg, { x: g.cx, y: g.cy + 1, text: '—', size: 10, dim: true });
                } else {
                    var af = p ? source(step, p, v, i) : i;
                    k.text(svg, {
                        x: k.lerp(aCell(af).cx, g.cx, slide), y: g.cy + 1, text: v, size: 13,
                        bold: true
                    });
                }
                k.text(svg, {
                    x: g.cx, y: g.cy + g.hh + 18, text: '[' + i + ']', size: 9, dim: true
                });
            }

            if (step.sorted) {
                k.text(svg, {
                    x: 0, y: -30, text: '힙이 비었다 — 배열이 오름차순', size: 10, bold: true, tone: 'ok',
                    op: k.ez(k.seg(t, 0.4, 0.9))
                });
            }
            if (step.tag) {
                k.mark(k.text(svg, {
                    x: 0, y: CAP_Y, text: step.tag, size: 10, bold: true, tone: 'warn',
                    plate: true, wrap: 640, op: k.ez(k.seg(t, 0.4, 0.85))
                }), 'label');
            }
            if (step.hot.length > 1 && step.size > 0) {
                var fg = tNode(step.hot[0]);
                k.fx(svg, { cx: fg.cx, cy: fg.cy, r: 40, kind: 'spot', tone: 'warn' });
            }
        }
    });
})();