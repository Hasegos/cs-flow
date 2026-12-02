/**
 * CAP 정리 — 2.5D 시각화
 *
 * 같은 데이터 x 를 복제해 가진 두 노드 사이의 연결이 끊긴 채 읽기 요청이 오면,
 * 거절하는 쪽(CP)과 오래된 값을 주는 쪽(AP) 중 하나를 골라야 하는 과정을 따라간다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var CLIENT = { cx: 0, cy: -130, hw: 84, hh: 28, body: 28 };

    var NODE = [
        { id: 'A', cx: -200, cy: 60, hw: 70, hh: 28, body: 32, name: '노드 A' },
        { id: 'B', cx: 200, cy: 60, hw: 70, hh: 28, body: 32, name: '노드 B' }
    ];

    var GOALS = [
        '복제한 두 노드가 같은 값을 갖는 조건',
        '네트워크 분할이 일어나면 값이 갈라지는 이유',
        '분할 중 읽기에서 CP 와 AP 가 갈리는 지점',
        'C · A · P 를 동시에 모두 보장할 수 없는 이유'
    ];

    var STEPS = [
        {
            key: 'intro', name: '복제', kind: '원리', goal: 0,
            title: '같은 데이터를 두 노드가 나눠 가집니다',
            body: 'CAP 이론은 분산 데이터 저장소가 <code>일관성(C)</code>, <code>가용성(A)</code>, <code>분할 '
                + '내성(P)</code> 을 모두 동시에 보장할 수는 없다고 말합니다. 같은 데이터 <code>x</code> 를 복제해 가진 두 노드 A · '
                + 'B 로 네트워크가 끊기는 상황을 봅니다. 값은 설명을 위한 예시입니다.',
            hot: 'A', a: 1, b: 1, link: true, req: null, resp: null,
            hud: [
                ['노드 A', 'x = 1', ''],
                ['노드 B', 'x = 1', ''],
                ['연결', '정상', 'good']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '노드를 여러 대 두는 순간 노드 사이 연결이 끊길 가능성을 설계에 넣어야 합니다.'
            },
            wide: true
        },
        {
            key: 'sync', name: '정상 복제', kind: '원리', goal: 0,
            title: '정상이면 쓰기가 B 로 복제됩니다',
            body: '네트워크가 정상이면 A 에 쓴 <code>x = 2</code> 가 B 로 복제되어 두 노드가 같은 값을 갖습니다. '
                + '어느 노드에서 읽어도 같은 값이 나오고 모든 요청에 응답하므로 일관성과 가용성이 함께 지켜집니다.',
            hot: 'B', a: 2, b: 2, link: true, req: { to: 'A', text: '쓰기 x = 2' }, resp: null,
            repl: true,
            hud: [
                ['노드 A', 'x = 2', 'good'],
                ['노드 B', 'x = 2', 'good'],
                ['연결', '정상', 'good']
            ],
            deltas: [
                ['~', '노드 A: x 1 → 2'],
                ['~', '노드 B: x 1 → 2 (복제)']
            ]
        },
        {
            key: 'split', name: '분할', kind: '함정', goal: 1,
            title: '노드 사이 메시지가 닿지 않습니다',
            body: '네트워크 분할은 노드는 살아 있는데 노드 사이 메시지가 전달되지 않는 상황입니다. 케이블 단절, 스위치 장애, 과부하로 생길 수 있고 '
                + '현실의 네트워크에서는 언제든 생길 수 있어 설계에 넣어야 합니다. 이제부터 두 노드는 서로의 변경을 알 수 없습니다.',
            hot: null, a: 2, b: 2, link: false, req: null, resp: null, cut: true,
            hud: [
                ['노드 A', 'x = 2', ''],
                ['노드 B', 'x = 2', ''],
                ['연결', '끊김', 'bad']
            ],
            deltas: [
                ['-', '복제 연결이 끊김'],
                ['~', '두 노드 모두 살아 있음']
            ]
        },
        {
            key: 'diverge', name: '값이 갈라짐', kind: '함정', goal: 1,
            title: 'A 에만 x = 3 이 쓰입니다',
            body: '분할된 동안 A 가 <code>x = 3</code> 을 받아 저장했지만 B 에는 전달되지 않습니다. '
                + '이제 두 노드의 값이 다르고, B 의 <code>x = 2</code> 는 오래된 값입니다.',
            hot: 'A', a: 3, b: 2, link: false, req: { to: 'A', text: '쓰기 x = 3' }, resp: null,
            stale: 'B',
            hud: [
                ['노드 A', 'x = 3', 'good'],
                ['노드 B', 'x = 2 (오래됨)', 'bad'],
                ['연결', '끊김', 'bad']
            ],
            deltas: [
                ['~', '노드 A: x 2 → 3'],
                ['-', '노드 B 는 x = 2 로 남아 오래된 값이 됨']
            ]
        },
        {
            key: 'ask', name: '읽기 도착', kind: '트레이드오프', goal: 2,
            title: '이때 B 로 읽기 요청이 오면?',
            body: '분할 중에 B 가 읽기 요청을 받으면 선택지가 둘입니다. 최신값을 확인할 수 없으니 응답을 거절해 일관성을 '
                + '지키거나(<code>CP</code>), 가진 값을 그대로 돌려 가용성을 지킵니다(<code>AP</code>). 분할이 일어난 동안은 둘을 '
                + '모두 가질 수 없습니다.',
            hot: 'C', a: 3, b: 2, link: false, req: { to: 'B', text: '읽기 x' }, resp: null,
            stale: 'B', ask: true,
            hud: [
                ['노드 A', 'x = 3', ''],
                ['노드 B', 'x = 2 (오래됨)', 'bad'],
                ['선택', 'CP 냐 AP 냐', 'warn']
            ],
            deltas: [
                ['+', '클라이언트가 B 에 읽기 요청']
            ]
        },
        {
            key: 'cp', name: 'CP 선택', kind: '트레이드오프', goal: 2,
            title: 'CP: B 가 읽기를 거절합니다',
            body: 'B 는 A 와 통신할 수 없어 자신의 <code>x = 2</code> 가 최신인지 알 수 없으므로 오류를 반환하거나 응답을 미룹니다. '
                + '오래된 값을 주지 않으니 일관성은 지켜지지만, 살아 있는 B 가 요청에 답하지 못하므로 가용성은 포기한 것입니다.',
            hot: 'B', a: 3, b: 2, link: false, req: null,
            resp: { from: 'B', text: '오류 · 응답 거절', tone: 'bad' },
            stale: 'B', pick: 'CP',
            hud: [
                ['일관성(C)', '유지', 'good'],
                ['가용성(A)', '포기', 'bad'],
                ['B 응답', '거절', 'bad']
            ],
            deltas: [
                ['+', '틀린 값을 주지 않음'],
                ['-', '일부 요청이 실패하거나 지연']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '잔액이나 재고처럼 틀린 값의 피해가 큰 데이터에서 많이 택하는 선택입니다.'
            }
        },
        {
            key: 'ap', name: 'AP 선택', kind: '트레이드오프', goal: 3,
            title: 'AP: B 가 오래된 값으로 응답합니다',
            body: 'B 는 가진 <code>x = 2</code> 를 바로 돌려줍니다. 요청에 응답했으니 가용성은 지켜지지만, A 에 이미 쓰인 최신값 '
                + '<code>x = 3</code> 과 다른 값을 읽었으므로 일관성은 양보한 것입니다. 복구 뒤에는 충돌을 풀어 같은 값으로 수렴시킵니다.',
            hot: 'C', a: 3, b: 2, link: false, req: null,
            resp: { from: 'B', text: 'x = 2 (오래된 값)', tone: 'warn' },
            stale: 'B', pick: 'AP',
            hud: [
                ['일관성(C)', '양보', 'bad'],
                ['가용성(A)', '유지', 'good'],
                ['클라이언트가 읽은 값', 'x = 2', 'warn']
            ],
            deltas: [
                ['+', '모든 요청에 응답'],
                ['-', '최신값 x = 3 과 다른 값을 읽음']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '좋아요 수, 조회수, 장바구니처럼 잠깐 틀려도 괜찮고 항상 응답하는 것이 중요한 데이터에서 많이 택합니다.'
            }
        },
        {
            key: 'rule', name: '정리', kind: '트레이드오프', goal: 3,
            title: '분할 중에는 둘 중 하나만 고릅니다',
            body: '분할은 피할 수 없으니 분할이 일어난 동안 <code>C</code> 와 <code>A</code> 중 무엇을 지킬지를 고르는 문제입니다. '
                + 'CP 는 틀린 답보다 답이 없는 쪽을, AP 는 답은 항상 주되 잠시 틀릴 수 있는 쪽을 택합니다.',
            hot: null, a: 3, b: 2, link: false, req: null, resp: null, stale: 'B', both: true,
            hud: [
                ['CP', '거절 · 일관성', ''],
                ['AP', '오래된 값 · 가용성', ''],
                ['분할(P)', '피할 수 없음', 'warn']
            ],
            deltas: [
                ['+', 'CP: 일관성을 지키고 일부 요청을 포기'],
                ['+', 'AP: 가용성을 지키고 일시적 불일치를 허용']
            ]
        }
    ];

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'CAP 정리',
        pad: 16,
        aspect: 1.3,
        minW: 640,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'ok', text: '최신값' },
            { tone: 'warn', text: '오래된 값 · AP 응답' },
            { tone: 'bad', text: '끊김 · 거절' }
        ],

        /**
         * 클라이언트와 복제한 두 노드 A · B 를 그린다. 노드 사이 연결이 끊기면 X 를 겹치고,
         * 요청 · 응답 화살표와 노드가 가진 x 값, 오래된 값 표시를 단계마다 바꾼다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var midY = NODE[0].cy + 12;
            k.link(svg, {
                x1: NODE[0].cx + NODE[0].hw + 8, y1: midY, x2: NODE[1].cx - NODE[1].hw - 8,
                y2: midY,
                arrow: 'both', head: 9, tone: step.link ? 'ok' : 'bad',
                w: step.link ? 2.8 : 2.2, op: step.link ? 0.9 : 0.5, dash: step.link ? null : '7 6',
                t: step.repl ? k.ez(k.seg(t, 0.2, 0.9)) : undefined, ring: 'ok'
            });
            k.text(svg, {
                x: 0, y: midY - k.u(34), text: step.link ? '복제 연결' : '분할 · 끊김', size: 8.5,
                bold: true,
                tone: step.link ? 'ok' : 'bad', plate: true
            });
            if (!step.link) k.fxCross(svg, { cx: 0, cy: midY, r: 12 });
            if (step.cut) k.fx(svg, { cx: 0, cy: midY, r: 28, kind: 'burst', tone: 'bad' });

            [-1, 1].forEach(function (side) {
                var n = NODE[side < 0 ? 0 : 1];
                var asked = step.req && step.req.to === n.id;
                var out = step.resp && step.resp.from === n.id;
                var live = asked || out;
                var x1 = CLIENT.cx + side * 36, y1 = CLIENT.cy + CLIENT.hh + CLIENT.body + k.u(6);
                var x2 = n.cx - side * 24, y2 = n.cy - n.hh - k.u(8);
                k.link(svg, {
                    x1: out ? x2 : x1, y1: out ? y2 : y1, x2: out ? x1 : x2, y2: out ? y1 : y2,
                    arrow: live ? 'end' : 'none', head: 9,
                    tone: out ? step.resp.tone : (live ? 'accent' : 'calm'),
                    w: live ? 2.8 : 2, op: live ? 0.9 : 0.26, dash: live ? null : '7 6'
                });
                if (live) {
                    var msg = asked ? step.req : step.resp;
                    var tw = k.textW(msg.text, 9.5);
                    var lab = k.text(svg, {
                        x: (x1 + x2) / 2 + side * (tw / 2 + 24), y: (y1 + y2) / 2,
                        text: msg.text, size: 9.5, bold: true, tone: asked ? 'accent' : msg.tone,
                        plate: true
                    });
                    if (out && step.hot === 'C') k.mark(lab, 'label');
                }
            });

            var cOn = step.hot === 'C';
            k.box(svg, {
                cx: CLIENT.cx, cy: CLIENT.cy, hw: CLIENT.hw, hh: CLIENT.hh, body: CLIENT.body,
                tone: 'accent', state: cOn ? 'now' : 'done'
            });
            k.text(svg, { x: CLIENT.cx, y: CLIENT.cy + 1, text: '클라이언트', size: 10, bold: true });

            NODE.forEach(function (n) {
                var val = n.id === 'A' ? step.a : step.b;
                var stale = step.stale === n.id;
                var on = step.hot === n.id;
                var tone = step.pick === 'CP' && n.id === 'B' ? 'bad' : (stale ? 'warn' : 'ok');
                k.box(svg, {
                    cx: n.cx, cy: n.cy, hw: n.hw, hh: n.hh, body: n.body, tone: tone,
                    state: on ? 'now' : 'done'
                });
                k.icon(svg, { x: n.cx, y: n.cy - k.u(17), kind: 'stack', size: 13, op: 0.85 });
                k.text(svg, { x: n.cx, y: n.cy + k.u(13), text: n.name, size: 10.5, bold: true });

                var str = 'x = ' + val + (stale ? ' (오래됨)' : '');
                var lw = k.textW('x = 2 (오래됨)', 9.5) + 24;
                var lh = k.textW('가', 9.5) * 1.9;
                var ly = n.cy + n.hh + n.body + 34;
                k.cell(svg, {
                    x: n.cx - lw / 2, y: ly, w: lw, h: lh, r: 4, tone: tone,
                    state: on ? 'now' : 'done'
                });
                var label = k.text(svg, {
                    x: n.cx, y: ly + lh / 2, text: str, size: 9.5, bold: true
                });
                if ((step.resp || (prev && (prev.a !== step.a || prev.b !== step.b)))
                    && !on) k.mark(label, 'label');
            });

            var below = NODE[0].cy + NODE[0].hh + NODE[0].body + 34 + k.textW('가', 9.5) * 1.9 + 34;
            if (step.ask) {
                var choice = k.text(svg, {
                    x: 0, y: below, text: '거절하면 CP · 오래된 값을 주면 AP',
                    size: 9, bold: true, tone: 'warn', plate: true
                });
                k.mark(choice, 'label');
            }
            if (step.both) {
                k.text(svg, {
                    x: 0, y: below, text: 'CP: 거절 → 일관성 ○ · 가용성 ✕', size: 9, bold: true, plate: true
                });
                k.text(svg, {
                    x: 0, y: below + k.textW('가', 9) * 2, text: 'AP: 오래된 값 → 일관성 ✕ · 가용성 ○',
                    size: 9, bold: true, plate: true
                });
            }
        }
    });
})();