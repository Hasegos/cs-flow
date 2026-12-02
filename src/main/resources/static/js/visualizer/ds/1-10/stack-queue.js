/**
 * 스택 / 큐 — 2.5D 시각화
 *
 * 왼쪽에 위로 쌓는 스택 기둥, 오른쪽에 가로로 놓인 큐 한 줄을 둔다.
 * 스택은 맨 위에서만 넣고 빼고, 큐는 rear 로 넣고 front 로 뺀다. 끝에서는 원형 큐로 앞 칸을 되살린다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var SX = -215;
    var SY = 84;
    var SGAP = 50;
    var QX = -45;
    var QY = -6;
    var QGAP = 64;
    var E = null;

    var GOALS = [
        '스택은 맨 위에서만 넣고 빼는 LIFO 라는 것',
        '큐는 rear 로 넣고 front 로 빼는 FIFO 라는 것',
        '넣기 · 빼기가 모두 O(1) 이라는 것',
        '배열 끝에 닿은 큐를 원형으로 되살리는 방법'
    ];

    var STEPS = [
        {
            key: 'init', name: '빈 상태', kind: '원리', goal: 0,
            title: '빈 스택과 빈 큐',
            body: '왼쪽은 빈 스택(<code>top = -1</code>), 오른쪽은 빈 큐(용량 6, <code>front = rear = '
                + '0</code>)입니다. 둘 다 배열이나 연결 리스트로 만들고, 정해진 끝에서만 넣고 뺍니다.',
            s: [], ns: -1, q: [E, E, E, E, E, E], nq: -1, front: 0, rear: 0, out: null,
            hud: [
                ['스택 top', '-1', ''],
                ['큐 front / rear', '0 / 0', ''],
                ['저장된 값', '0 개', '']
            ],
            wide: true
        },
        {
            key: 'push', name: 'Push 세 번', kind: '원리', goal: 0,
            title: 'Push 10, 20, 30',
            body: '<code>Push</code> 는 top 을 한 칸 올리고 그 칸에 값을 둡니다. 세 번 하면 top 은 <code>2</code>, '
                + '맨 위는 30 입니다. 한 번에 한 칸이라 시간은 O(1) 입니다. <code>Peek</code> 는 30 을 읽기만 합니다.',
            s: ['10', '20', '30'], ns: 2, q: [E, E, E, E, E, E], nq: -1, front: 0, rear: 0,
            out: null,
            hud: [
                ['스택 top', '2', 'good'],
                ['연산', 'Push O(1)', 'good'],
                ['맨 위', '30', '']
            ],
            deltas: [
                ['+', '값 10, 20, 30 을 차례로 쌓음'],
                ['~', 'top: -1 → 2']
            ]
        },
        {
            key: 'pop', name: 'Pop', kind: '원리', goal: 0,
            title: 'Pop — 가장 나중 값이 먼저',
            body: '<code>Pop</code> 은 top 의 값 30 을 꺼내 돌려주고 top 을 <code>1</code> 로 내립니다. '
                + '가장 나중에 넣은 값이 가장 먼저 나옵니다. 이것이 LIFO(Last In, First Out)입니다.',
            s: ['10', '20'], ns: 1, q: [E, E, E, E, E, E], nq: -1, front: 0, rear: 0,
            out: { side: 's', v: '30', i: 2 },
            hud: [
                ['스택 top', '1', 'warn'],
                ['연산', 'Pop O(1)', 'good'],
                ['반환값', '30', 'warn']
            ],
            deltas: [
                ['-', '30 제거'],
                ['~', 'top: 2 → 1']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '스택은 맨 위 한 곳만 열려 있어서, 아래 값을 꺼내려면 위의 값을 먼저 치워야 합니다.'
            }
        },
        {
            key: 'push2', name: 'Push 40', kind: '원리', goal: 2,
            title: 'Pop 한 자리에 다시 Push',
            body: '다시 <code>Push(40)</code> 하면 방금 비워 둔 칸 2 에 40 이 들어옵니다. 값은 지워 두지 않아도 '
                + 'top 만 옮기면 되니 Push, Pop, Peek 모두 O(1) 입니다. 값을 찾는 Search 만 O(n) 입니다.',
            s: ['10', '20', '40'], ns: 2, q: [E, E, E, E, E, E], nq: -1, front: 0, rear: 0,
            out: null,
            hud: [
                ['스택 top', '2', 'good'],
                ['연산', 'Push O(1)', 'good'],
                ['맨 위', '40', '']
            ],
            deltas: [
                ['+', '40 을 칸 2 에 저장'],
                ['~', 'top: 1 → 2']
            ]
        },
        {
            key: 'enqueue', name: 'Enqueue 세 번', kind: '원리', goal: 1,
            title: 'Enqueue 10, 20, 30',
            body: '<code>Enqueue</code> 는 rear 가 가리키는 칸에 값을 두고 rear 를 한 칸 옮깁니다. '
                + '세 번 하면 <code>front = 0, rear = 3</code> 입니다. 값은 들어온 순서대로 줄을 섭니다.',
            s: ['10', '20', '40'], ns: -1, q: ['10', '20', '30', E, E, E], nq: 2, front: 0, rear: 3,
            out: null,
            hud: [
                ['front / rear', '0 / 3', 'good'],
                ['연산', 'Enqueue O(1)', 'good'],
                ['큐 크기', '3', '']
            ],
            deltas: [
                ['+', '10, 20, 30 이 줄을 섬'],
                ['~', 'rear: 0 → 3']
            ]
        },
        {
            key: 'dequeue', name: 'Dequeue', kind: '원리', goal: 1,
            title: 'Dequeue — 가장 먼저 온 값이 먼저',
            body: '<code>Dequeue</code> 는 front 의 값 10 을 꺼내 돌려주고 front 를 <code>1</code> 로 옮깁니다. '
                + '먼저 넣은 값이 먼저 나옵니다. 이것이 FIFO(First In, First Out)입니다.',
            s: ['10', '20', '40'], ns: -1, q: [E, '20', '30', E, E, E], nq: 1, front: 1, rear: 3,
            out: { side: 'q', v: '10', i: 0 },
            hud: [
                ['front / rear', '1 / 3', 'warn'],
                ['연산', 'Dequeue O(1)', 'good'],
                ['반환값', '10', 'warn']
            ],
            deltas: [
                ['-', '10 제거'],
                ['~', 'front: 0 → 1']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '큐는 양쪽 끝이 다 열려 있습니다. 한쪽은 넣기만, 다른 쪽은 빼기만 합니다.'
            }
        },
        {
            key: 'end', name: '끝에 닿음', kind: '함정', goal: 3,
            title: '배열 끝까지 채우면',
            body: '40, 50, 60 을 더 넣으면 <code>rear = 6</code> 으로 배열 끝에 닿습니다. 앞의 칸 0 은 비어 있지만 '
                + 'rear 는 뒤로만 가니 더 넣을 곳이 없습니다. 앞 공간이 낭비됩니다.',
            s: ['10', '20', '40'], ns: -1, q: [E, '20', '30', '40', '50', '60'], nq: 5, front: 1,
            rear: 6, out: null,
            hud: [
                ['front / rear', '1 / 6', 'bad'],
                ['큐 크기', '5', 'warn'],
                ['빈 칸', '앞 1 칸', 'bad']
            ],
            deltas: [
                ['+', '40, 50, 60 을 enqueue'],
                ['-', '칸 0 은 비었는데 쓸 수 없음']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '단순 배열 큐는 빼낸 앞 칸을 다시 쓰지 못해, 비어 있어도 가득 찬 것처럼 동작합니다.'
            }
        },
        {
            key: 'ring', name: '원형 큐', kind: '트레이드오프', goal: 3,
            title: '원형으로 앞 칸 되살리기',
            body: 'rear 를 <code>(rear + 1) % 6</code> 으로 옮기면 끝에서 다시 0 으로 돌아옵니다. '
                + '70 이 빈 칸 0 에 들어갑니다. 이 구조가 원형 큐(Circular Queue)이고, 앞 공간을 재활용합니다.',
            s: ['10', '20', '40'], ns: -1, q: ['70', '20', '30', '40', '50', '60'], nq: 0, front: 1,
            rear: 1, wrap: true, out: null,
            hud: [
                ['front / rear', '1 / 1', 'good'],
                ['큐 크기', '6', 'warn'],
                ['연산', '(rear + 1) % 6', 'good']
            ],
            deltas: [
                ['+', '70 을 칸 0 에 저장'],
                ['~', 'rear: 6 → 0 → 1']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: 'front 와 rear 가 같아지면 비었는지 가득 찼는지 헷갈리니, 크기를 따로 세거나 한 칸을 비워 둡니다.'
            }
        }
    ];

    /**
     * 스택 칸 j 의 자리.
     *
     * @param j 아래에서 센 칸 번호
     * @returns 블록 자리 { cx, cy, hw, hh, body }
     */
    function sSlot(j) {
        return { cx: SX, cy: SY - j * SGAP, hw: 34, hh: 14, body: 12 };
    }

    /**
     * 큐 칸 i 의 자리. 가로 간격 64 는 두 블록 폭의 합(60)보다 커서 겹치지 않는다.
     *
     * @param i 왼쪽에서 센 칸 번호
     * @returns 블록 자리 { cx, cy, hw, hh, body }
     */
    function qSlot(i) {
        return { cx: QX + i * QGAP, cy: QY, hw: 30, hh: 14, body: 12 };
    }

    /**
     * 칸 하나를 그리고 값을 쓴다. 이번 단계에 새로 밝은 칸은 솟았다 내려앉는다.
     *
     * @param k 그리기 도구
     * @param svg 그릴 SVG
     * @param g 블록 자리
     * @param val 칸에 든 값. 비었으면 null
     * @param isNow 이번 단계의 주인공 칸인지
     * @param t 0~1 진행도
     * @param tone 블록 톤
     */
    function slotBox(k, svg, g, val, isNow, t, tone) {
        var rise = isNow ? 8 * k.back(k.seg(t, 0.2, 0.9)) : 0;
        k.box(svg, {
            cx: g.cx, cy: g.cy, hw: g.hw, hh: g.hh, body: g.body, tone: tone,
            state: isNow ? 'now' : (val ? 'done' : 'idle'), rise: rise
        });
        if (val) {
            k.text(svg, {
                x: g.cx, y: g.cy - rise + 1, text: val, size: 10, bold: true,
                op: isNow ? k.ez(k.seg(t, 0.5, 0.95)) : 1
            });
        } else {
            k.text(svg, { x: g.cx, y: g.cy + 1, text: '—', size: 10, dim: true });
        }
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '스택과 큐',
        pad: 16,
        aspect: 1.62,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '스택 (LIFO)' },
            { tone: 'ok', text: '큐 (FIFO)' },
            { tone: 'warn', text: '꺼낸 값' },
            { tone: 'bad', text: '끝에 닿음' }
        ],

        /**
         * 스택 여섯 칸과 큐 여섯 칸을 그리고, 이번 단계에 값이 들어오거나 나가는 칸을 밝힌다.
         * 꺼낸 값은 칸 옆에 반환값으로 남고, 원형 큐 단계에서는 rear 가 끝에서 앞으로 돌아오는 선을 보인다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var top = SY - 5 * SGAP;
            k.text(svg, {
                x: SX, y: top - 30, text: 'STACK  (LIFO)', size: 10.5, bold: true, tone: 'accent'
            });
            k.text(svg, {
                x: QX + 2.5 * QGAP, y: QY - 66, text: 'QUEUE  (FIFO)', size: 10.5, bold: true,
                tone: 'ok'
            });

            for (var j = 0; j < 6; j++) {
                var g = sSlot(j);
                slotBox(k, svg, g, step.s[j], step.ns === j, t, 'accent');
                k.text(svg, {
                    x: g.cx + g.hw + 14, y: g.cy + 2, text: String(j), size: 10, dim: true,
                    anchor: 'start'
                });
            }
            if (step.s.length) {
                var tg = sSlot(step.s.length - 1);
                k.text(svg, {
                    x: tg.cx - tg.hw - 12, y: tg.cy + 2, text: 'top', size: 10, bold: true,
                    tone: 'accent', anchor: 'end'
                });
            }

            for (var i = 0; i < 6; i++) {
                var q = qSlot(i);
                slotBox(k, svg, q, step.q[i], step.nq === i, t, 'ok');
                k.text(svg, {
                    x: q.cx, y: q.cy + q.hh + q.body + 26, text: String(i), size: 10, dim: true
                });
            }
            var fr = qSlot(step.front % 6), rr = qSlot(step.rear % 6);
            k.text(svg, {
                x: fr.cx, y: fr.cy - fr.hh - 22, text: 'front', size: 10, bold: true,
                tone: 'accent', plate: true
            });
            k.text(svg, {
                x: rr.cx, y: rr.cy + rr.hh + rr.body + 48, text: 'rear', size: 10, bold: true,
                tone: 'warn',
                plate: true
            });

            if (step.wrap) {
                var wy = QY + 14 + 12 + 84;
                k.link(svg, {
                    x1: qSlot(5).cx, y1: wy, x2: qSlot(0).cx, y2: wy,
                    tone: 'ok', w: 2, op: 0.7, dash: '7 6', head: 8
                });
                k.text(svg, {
                    x: QX + 2.5 * QGAP, y: wy + 20, text: '끝에서 다시 0 으로', size: 10, bold: true,
                    tone: 'ok',
                    plate: true
                });
            }

            var o = step.out;
            if (o) {
                var og = o.side === 's' ? sSlot(o.i) : qSlot(o.i);
                var fly = k.ez(k.seg(t, 0.1, 0.8));
                var isS = o.side === 's';
                var chip = k.text(svg, {
                    x: og.cx - (isS ? 0 : fly * 26), y: og.cy - 4 - fly * (isS ? 28 : 22),
                    text: o.v, size: 11, bold: true, tone: 'warn'
                });
                k.fx(svg, { cx: og.cx, cy: og.cy, r: 16, kind: 'spot', tone: 'warn' });
                var bx = isS ? og.cx - og.hw - 12 : og.cx;
                var by = isS ? og.cy + 2 : og.cy + og.hh + og.body + 54;
                k.mark(k.text(svg, {
                    x: bx, y: by, text: '반환 ' + o.v, size: 10, bold: true, tone: 'warn',
                    anchor: isS ? 'end' : 'middle', plate: true,
                    op: k.ez(k.seg(t, 0.5, 0.9))
                }), 'label');
                chip.setAttribute('opacity', 1 - k.ez(k.seg(t, 0.6, 0.95)));
            }
        }
    });
})();