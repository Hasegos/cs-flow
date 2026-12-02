/**
 * 배열 vs 연결 리스트 — 2.5D 시각화
 *
 * 위 줄은 연속된 칸의 배열, 아래 줄은 포인터로 이어진 노드다. 같은 자리(인덱스 2)에 20 을 끼워 넣을 때
 * 배열은 뒤 원소를 한 칸씩 밀고, 연결 리스트는 새 노드를 만들어 포인터 둘만 바꾼다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var AY = -92;
    var LY = 125;
    var NY = 187;
    var E = null;

    var GOALS = [
        '배열은 인덱스 계산으로 어디든 O(1) 에 닿는다는 것',
        '배열 중간 삽입이 원소 이동 때문에 O(n) 이라는 것',
        '연결 리스트는 포인터 둘만 바꿔 삽입한다는 것',
        '연결 리스트는 자리를 찾는 데 O(n) 이 든다는 것'
    ];

    var STEPS = [
        {
            key: 'init', name: '처음 모습', kind: '원리', goal: 0,
            title: '배열과 연결 리스트',
            body: '위는 크기 5 의 배열 <code>[10, 30, 40, 50, _]</code> 로 연속된 메모리에 놓입니다. 아래는 '
                + '<code>10 → 30 → 40 → 50 → null</code> 연결 리스트로 노드가 힙 곳곳에 흩어져 있고 '
                + 'next 포인터로 이어집니다. 둘 다 인덱스 2 에 20 을 끼워 넣어 봅니다.',
            a: ['10', '30', '40', '50', E], an: [], lnow: [], newOn: 0,
            hud: [
                ['배열 원소', '4 / 5', ''],
                ['리스트 노드', '4 개', ''],
                ['삽입할 값', '20', '']
            ],
            wide: true
        },
        {
            key: 'a-find', name: '배열 위치 찾기', kind: '원리', goal: 0,
            title: '인덱스로 바로 찾는다',
            body: '배열은 시작 주소에 <code>2 × 4바이트</code> 를 더해 인덱스 2 의 위치를 곧바로 계산합니다. '
                + '앞에서 하나씩 세지 않으니 임의 접근은 O(1) 입니다.',
            a: ['10', '30', '40', '50', E], an: [2], atone: 'warn',
            tag: { t: 'a', i: 2, text: '인덱스 2 → O(1)' },
            lnow: [], newOn: 0,
            hud: [
                ['접근 비용', 'O(1)', 'good'],
                ['탐색한 칸', '0 개', 'good'],
                ['이동 횟수', '0 회', '']
            ],
            deltas: [
                ['+', '삽입 자리: 인덱스 2 (값 40)']
            ]
        },
        {
            key: 'a-shift1', name: '배열 밀기 1', kind: '트레이드오프', goal: 1,
            title: '뒤에서부터 한 칸씩 민다',
            body: '자리를 비우려면 뒤에서부터 옮깁니다. 인덱스 3 의 50 을 인덱스 4 로 복사합니다. '
                + '앞에서부터 옮기면 값을 덮어쓰니 반드시 뒤에서부터 합니다.',
            a: ['10', '30', '40', '50', '50'], an: [3, 4], atone: 'warn', from: 3,
            tag: { t: 'a', i: 4, text: '50 을 4 로' }, lnow: [], newOn: 0,
            hud: [
                ['접근 비용', 'O(1)', ''],
                ['탐색한 칸', '0 개', ''],
                ['이동 횟수', '1 회', 'warn']
            ],
            deltas: [
                ['~', '인덱스 4: 비어 있음 → 50'],
                ['+', '이동 1 회']
            ]
        },
        {
            key: 'a-shift2', name: '배열 밀기 2', kind: '트레이드오프', goal: 1,
            title: '하나 더 민다',
            body: '인덱스 2 의 40 을 인덱스 3 으로 복사합니다. 삽입 자리 뒤의 원소 수만큼 이동이 필요하니 '
                + '최악에는 n 개를 옮깁니다. 이동 비용이 O(n) 입니다.',
            a: ['10', '30', '40', '40', '50'], an: [2, 3], atone: 'warn', from: 2,
            tag: { t: 'a', i: 3, text: '40 을 3 으로' }, lnow: [], newOn: 0,
            hud: [
                ['접근 비용', 'O(1)', ''],
                ['탐색한 칸', '0 개', ''],
                ['이동 횟수', '2 회', 'warn']
            ],
            deltas: [
                ['~', '인덱스 3: 50 → 40'],
                ['-', '맨 앞에 넣을수록 이동이 늘어난다']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '배열은 읽기는 빠르지만 중간에 끼워 넣기와 지우기는 뒤 원소를 모두 움직여야 합니다.'
            }
        },
        {
            key: 'a-write', name: '배열 쓰기', kind: '원리', goal: 1,
            title: '빈 칸에 20 을 쓴다',
            body: '비워 둔 인덱스 2 에 20 을 씁니다. 쓰기는 O(1) 이지만 앞서 한 이동 때문에 전체 삽입은 '
                + '<code>O(n)</code> 입니다. 배열은 가득 찼으니 다음 삽입에는 더 큰 배열이 필요합니다.',
            a: ['10', '30', '20', '40', '50'], an: [2], atone: 'ok',
            tag: { t: 'a', i: 2, text: '20 쓰기' }, lnow: [], newOn: 0,
            hud: [
                ['접근 비용', 'O(1)', ''],
                ['삽입 비용', 'O(n)', 'bad'],
                ['이동 횟수', '2 회', 'warn']
            ],
            deltas: [
                ['+', '인덱스 2 = 20'],
                ['~', '배열: [10, 30, 20, 40, 50]']
            ]
        },
        {
            key: 'l-find', name: '리스트 찾기', kind: '트레이드오프', goal: 3,
            title: 'head 부터 차례로 따라간다',
            body: '연결 리스트에는 인덱스가 없어 <code>head</code> 에서 next 를 따라 한 칸씩 갑니다. '
                + '10 은 아니고 30 이 삽입 자리 바로 앞 노드입니다. 찾는 데 O(n) 이 듭니다.',
            a: ['10', '30', '20', '40', '50'], an: [], lnow: [0, 1], ltone: 'warn',
            tag: { t: 'l', i: 1, text: '여기 뒤에 끼운다' }, newOn: 0,
            hud: [
                ['접근 비용', 'O(n)', 'bad'],
                ['탐색한 노드', '2 개', 'warn'],
                ['이동 횟수', '0 회', 'good']
            ],
            deltas: [
                ['+', '삽입 자리: 노드 30 뒤'],
                ['-', '인덱스로 바로 가지 못함']
            ]
        },
        {
            key: 'l-new', name: '새 노드', kind: '원리', goal: 2,
            title: '새 노드를 만들어 next 를 건다',
            body: '힙에 노드(값 20, 주소 <code>0xE00</code>)를 할당하고 next 를 30 의 옛 next 인 '
                + '<code>0xC00</code> 으로 정합니다. 기존 노드는 하나도 건드리지 않았습니다.',
            a: ['10', '30', '20', '40', '50'], an: [], lnow: [], newOn: 1, ltone: 'ok',
            tag: { t: 'n', i: 0, text: 'next = 0xC00' },
            hud: [
                ['접근 비용', 'O(n)', ''],
                ['새 노드', '0xE00', 'good'],
                ['이동 횟수', '0 회', 'good']
            ],
            deltas: [
                ['+', '노드 20 생성 (0xE00)'],
                ['+', '20.next = 0xC00']
            ]
        },
        {
            key: 'l-link', name: '포인터 연결', kind: '원리', goal: 2,
            title: '포인터 둘만 바꾸면 끝',
            body: '30 의 next 를 <code>0xE00</code> 으로 바꾸면 삽입이 끝납니다. 원소 이동 없이 포인터 두 번이면 '
                + '되니 <code>O(1)</code> 이고, 배열은 2 번을 옮겼습니다. 대신 자리를 찾는 O(n) 은 남습니다.',
            a: ['10', '30', '20', '40', '50'], an: [], lnow: [1], newOn: 2, ltone: 'ok',
            tag: { t: 'n', i: 0, text: '30.next = 0xE00' },
            hud: [
                ['삽입 비용', 'O(1)', 'good'],
                ['포인터 변경', '2 개', 'good'],
                ['이동 횟수', '0 회', 'good']
            ],
            deltas: [
                ['~', '30.next: 0xC00 → 0xE00'],
                ['+', '배열: 이동 2 회, 리스트: 이동 0 회']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '배열은 읽기가 빠르고 삽입이 느리며, 연결 리스트는 삽입이 빠르고 찾기가 느립니다.'
            }
        }
    ];

    var ADDR = ['0x100', '0x104', '0x108', '0x10C', '0x110'];

    var LIST = [
        { v: '10', ad: '0xA00', x: -160 },
        { v: '30', ad: '0xB00', x: -80 },
        { v: '40', ad: '0xC00', x: 80 },
        { v: '50', ad: '0xD00', x: 160 }
    ];

    for (var si = 1; si <= 6; si++) STEPS[si].focus = si <= 4 ? '-222 -200 444 340'
        : '-255 -135 510 390';

    /**
     * 배열 칸 i 의 자리. 가로 간격 80 은 블록 폭 64 보다 커서 겹치지 않는다.
     *
     * @param i 칸 번호
     * @returns 블록 자리 { cx, cy, hw, hh, body }
     */
    function aCell(i) {
        return { cx: -160 + i * 80, cy: AY, hw: 34, hh: 19, body: 16 };
    }

    /**
     * 연결 리스트 노드 n 의 자리. 새 노드(n = 4)는 두 노드 사이 빈 자리 아래에 놓인다.
     *
     * @param n 노드 번호 (0~3 는 기존, 4 는 새 노드)
     * @returns 블록 자리 { cx, cy, hw, hh, body }
     */
    function lNode(n) {
        if (n === 4) return { cx: 0, cy: NY, hw: 28, hh: 16, body: 15 };
        return { cx: LIST[n].x, cy: LY, hw: 28, hh: 16, body: 15 };
    }

    /**
     * 노드에서 노드로 가는 화살표. 블록 가장자리에서 시작해 가장자리에서 끝난다.
     *
     * @param k 그리기 도구
     * @param svg 그릴 SVG
     * @param from 출발 자리
     * @param to 도착 자리
     * @param tone 톤
     * @param op 투명도
     * @param dash 점선 패턴. 없으면 실선
     */
    function ptr(k, svg, from, to, tone, op, dash) {
        var dx = to.cx - from.cx, dy = to.cy - from.cy;
        var len = Math.sqrt(dx * dx + dy * dy);
        var ux = dx / len, uy = dy / len;
        k.link(svg, {
            x1: from.cx + ux * (from.hw - 6), y1: from.cy + uy * (from.hh + 2),
            x2: to.cx - ux * (to.hw - 4), y2: to.cy - uy * (to.hh + 4),
            tone: tone, op: op, w: 2.2, head: 8, dash: dash
        });
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '배열과 연결 리스트',
        pad: 16,
        aspect: 1.3,
        minW: 500,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '배열 (연속 메모리)' },
            { tone: 'calm', text: '연결 리스트 (포인터)' },
            { tone: 'warn', text: '찾는 자리 · 이동' },
            { tone: 'ok', text: '새로 들어간 값' }
        ],

        /**
         * 위에 배열 다섯 칸, 아래에 연결 리스트 노드와 포인터 화살표를 그린다. 배열 단계에서는 밀리는 칸이,
         * 리스트 단계에서는 따라가는 노드와 새 노드의 포인터가 밝다. 새 노드는 두 노드 사이 아래에 매달린다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, c, g;
            k.text(svg, { x: -200, y: AY - 84, text: 'ARRAY — 연속된 메모리', size: 10, bold: true,
                tone: 'accent', anchor: 'start' });
            k.text(svg, { x: -200, y: LY - 80, text: 'LINKED LIST — 흩어진 노드', size: 10, bold: true,
                tone: 'calm', anchor: 'start' });

            for (i = 0; i < 5; i++) {
                c = aCell(i);
                var val = step.a[i];
                var now = step.an.indexOf(i) >= 0;
                var rise = now ? 7 * k.back(k.seg(t, 0.2, 0.9)) : 0;
                k.box(svg, {
                    cx: c.cx, cy: c.cy, hw: c.hw, hh: c.hh, body: c.body,
                    tone: now ? step.atone : 'accent', state: now ? 'now' : (val ? 'done' : 'idle'),
                    rise: rise
                });
                if (val) {
                    var slide = step.from !== undefined && i === step.from + 1
                        ? k.lerp(aCell(step.from).cx, c.cx, k.ez(k.seg(t, 0.15, 0.8))) : c.cx;
                    k.text(svg, { x: slide, y: c.cy - rise + 1, text: val, size: 12, bold: true });
                } else {
                    k.text(svg, { x: c.cx, y: c.cy + 1, text: '—', size: 10, dim: true });
                }
                k.text(svg, {
                    x: c.cx, y: c.cy + c.hh + c.body + 28, text: '[' + i + ']', size: 11, dim: true
                });
                k.text(svg, {
                    x: c.cx, y: c.cy + c.hh + c.body + 52, text: ADDR[i], size: 10, dim: true
                });
            }

            k.link(svg, {
                x1: -222, y1: LY, x2: -192, y2: LY, tone: 'calm', op: 0.8, w: 2.2, head: 8
            });
            k.text(svg, {
                x: -236, y: LY, text: 'head', size: 8.5, bold: true, tone: 'calm', anchor: 'end'
            });
            var swing = step.newOn === 2 ? k.ez(k.seg(t, 0.3, 0.8)) : 0;
            for (i = 0; i < 3; i++) {
                if (i === 1 && step.newOn === 2) {
                    ptr(k, svg, lNode(1), lNode(2), 'calm', 0.8 * (1 - swing));
                } else {
                    ptr(k, svg, lNode(i), lNode(i + 1), 'calm', 0.8);
                }
            }
            k.link(svg, {
                x1: 188, y1: LY, x2: 214, y2: LY, tone: 'calm', op: 0.8, w: 2.2, head: 8
            });
            k.text(svg, { x: 224, y: LY, text: 'null', size: 8.5, dim: true, anchor: 'start' });

            if (step.newOn) {
                ptr(k, svg, lNode(4), lNode(2), 'ok', 0.85, step.newOn === 1 ? '6 5' : undefined);
                if (step.newOn === 2) ptr(k, svg, lNode(1), lNode(4), 'ok', 0.9 * swing);
            }

            for (i = 0; i < LIST.length; i++) {
                g = lNode(i);
                var hot = step.lnow.indexOf(i) >= 0;
                k.box(svg, {
                    cx: g.cx, cy: g.cy, hw: g.hw, hh: g.hh, body: g.body,
                    tone: hot ? step.ltone : 'calm', state: hot ? 'now' : 'done'
                });
                k.text(svg, { x: g.cx, y: g.cy + 1, text: LIST[i].v, size: 11, bold: true });
                k.text(svg, {
                    x: g.cx, y: g.cy + g.hh + g.body + 27, text: LIST[i].ad, size: 10, dim: true
                });
            }
            if (step.newOn) {
                g = lNode(4);
                var rise2 = 8 * k.back(k.seg(t, 0.2, 0.9));
                k.box(svg, {
                    cx: g.cx, cy: g.cy, hw: g.hw, hh: g.hh, body: g.body, tone: 'ok',
                    state: step.newOn === 1 ? 'now' : 'done', rise: step.newOn === 1 ? rise2 : 0
                });
                k.text(svg, {
                    x: g.cx, y: g.cy + 1 - (step.newOn === 1 ? rise2 : 0), text: '20', size: 11,
                    bold: true
                });
                k.text(svg, {
                    x: g.cx, y: g.cy + g.hh + g.body + 27, text: '0xE00', size: 10, dim: true
                });
                if (step.newOn === 1) k.fx(svg, {
                    cx: g.cx, cy: g.cy, r: 22, kind: 'pop', tone: 'ok'
                });
            }

            if (step.tag) {
                var p = step.tag.t === 'a' ? aCell(step.tag.i)
                    : lNode(step.tag.t === 'n' ? 4 : step.tag.i);
                var tone = step.tag.t === 'n' ? 'ok' : (step.atone || step.ltone || 'warn');
                var below = step.tag.t === 'n';
                k.mark(k.text(svg, {
                    x: p.cx, y: below ? p.cy + p.hh + p.body + 54 : p.cy - p.hh - 26,
                    text: step.tag.text,
                    size: 10, bold: true, tone: tone, plate: true, op: k.ez(k.seg(t, 0.35, 0.8))
                }), 'label');
            }
        }
    });
})();