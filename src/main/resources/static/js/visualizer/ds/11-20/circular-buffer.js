/**
 * 원형 버퍼 — 2.5D 시각화
 *
 * 칸 여덟 개를 타원 고리로 놓고 head(읽을 자리)와 tail(쓸 자리) 두 표지만 돌린다.
 * 쓰기 · 읽기 → 끝에서 처음으로 돌아옴 → head 와 tail 이 겹쳐 비었는지 찼는지 헷갈리는 순간까지 이어진다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var CAP = 8;
    var RX = 170, RY = 100;
    var HW = 30, HH = 18, BODY = 12;
    var CHIP_OUT = 78, ARROW_FROM = 48, ARROW_TO = 30;
    var CAP_Y = 215, CAP_WRAP = 540;

    var GOALS = [
        '원소를 옮기지 않고 head 와 tail 만 움직인다는 것',
        '배열 끝에서 처음으로 돌아오는 나머지 연산',
        '비운 칸을 다시 쓰기 때문에 배열이 커지지 않는 이유',
        'head == tail 만으로는 비었는지 찼는지 구분할 수 없다는 것'
    ];

    var STEPS = [
        {
            key: 'init', name: '빈 버퍼', kind: '원리', goal: 0,
            title: '고정 크기 배열을 고리로 씁니다',
            body: '원형 버퍼는 고정 크기 배열의 끝과 처음을 이어 붙여 원처럼 쓰는 큐입니다. 읽을 위치 <code>head</code> 와 쓸 위치 '
                + '<code>tail</code> 두 인덱스만 움직이고 원소는 옮기지 않습니다.',
            buf: ['', '', '', '', '', '', '', ''], head: 0, tail: 0, size: 0,
            cap: 'head == tail → 비어 있음', cap2: '용량 8 · 처음에는 head 와 tail 이 모두 0',
            hud: [
                ['head', '0', ''],
                ['tail', '0', ''],
                ['원소 수', '0 / 8', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '쓰기와 읽기는 인덱스 하나를 한 칸 옮기는 일이라 둘 다 O(1) 입니다.'
            },
            wide: true
        },
        {
            key: 'enqueue', name: 'enqueue', kind: '원리', goal: 0,
            title: 'tail 자리에 쓰고 tail 을 한 칸 앞으로',
            body: '<code>enqueue(v)</code> 는 tail 이 가리키는 칸에 값을 쓰고 tail 을 <code>(tail + 1) % '
                + '용량</code> 으로 옮깁니다. A, B, C, D 를 차례로 쓰면 tail 이 4 가 됩니다. 다른 원소는 건드리지 않습니다.',
            buf: ['A', 'B', 'C', 'D', '', '', '', ''],
            head: 0, tail: 4, size: 4, w: [3], cap: 'enqueue(A, B, C, D) → tail = 4',
            cap2: '칸 3 에 D 를 쓰고 tail = (3 + 1) % 8 = 4',
            hud: [
                ['head', '0', ''],
                ['tail', '4', 'good'],
                ['원소 수', '4 / 8', 'good']
            ],
            deltas: [
                ['+', '칸 0~3: 빈 칸 → A B C D'],
                ['~', 'tail: 0 → 4']
            ]
        },
        {
            key: 'dequeue', name: 'dequeue', kind: '원리', goal: 0,
            title: 'head 자리에서 읽고 head 를 한 칸 앞으로',
            body: '<code>dequeue()</code> 는 head 칸의 값을 읽고 head 를 한 칸 옮깁니다. 두 번 읽어 A, B 가 나갔고 head '
                + '가 2 가 되었습니다. 일반 배열 큐처럼 나머지를 앞으로 당기지 않아도 됩니다.',
            buf: ['', '', 'C', 'D', '', '', '', ''], head: 2, tail: 4, size: 2, rd: [0, 1],
            cap: 'dequeue() × 2 → A, B 를 읽고 head = 2',
            cap2: '읽은 칸은 비운 것으로 보고 다음 쓰기에서 덮어씀',
            hud: [
                ['head', '2', 'good'],
                ['tail', '4', ''],
                ['원소 수', '2 / 8', '']
            ],
            deltas: [
                ['~', 'head: 0 → 2'],
                ['-', '칸 0, 1 은 비운 칸이 됨']
            ]
        },
        {
            key: 'wrap', name: '끝에서 처음으로', kind: '원리', goal: 1,
            title: 'tail 이 마지막 칸을 지나 0 으로',
            body: 'E, F, G, H 를 쓰면 tail 은 칸 7 에서 <code>(7 + 1) % 8 = 0</code> 이 됩니다. 인덱스가 배열 끝을 '
                + '넘으면 0 으로 돌아오므로 끝과 처음이 이어진 고리가 됩니다.',
            buf: ['', '', 'C', 'D', 'E', 'F', 'G', 'H'],
            head: 2, tail: 0, size: 6, w: [7], seam: true, cap: 'tail = (7 + 1) % 8 = 0  ← 처음으로',
            cap2: 'E F G H 를 쓰다 보니 tail 이 마지막 칸을 지남',
            hud: [
                ['head', '2', ''],
                ['tail', '0', 'good'],
                ['원소 수', '6 / 8', 'good']
            ],
            deltas: [
                ['~', 'tail: 4 → 0 (한 바퀴)'],
                ['+', '칸 4~7: E F G H']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '나머지 연산 % 가 배열의 끝과 처음을 이어 줍니다.'
            }
        },
        {
            key: 'reuse', name: '빈 칸 재사용', kind: '원리', goal: 2,
            title: '앞에서 비운 칸을 다시 씁니다',
            body: 'I 는 tail 이 가리키는 칸 0 에 들어갑니다. 아까 A 를 읽고 비워 둔 자리입니다. 읽기가 지나간 칸이 쓰기에 다시 쓰이므로 '
                + '배열을 늘릴 필요가 없습니다.',
            buf: ['I', '', 'C', 'D', 'E', 'F', 'G', 'H'],
            head: 2, tail: 1, size: 7, w: [0], cap: 'enqueue(I) → 비워 둔 칸 0 을 다시 씀',
            cap2: '배열은 커지지 않고 같은 칸이 계속 재사용됨',
            hud: [
                ['head', '2', ''],
                ['tail', '1', 'good'],
                ['원소 수', '7 / 8', 'warn']
            ],
            deltas: [
                ['+', '칸 0: 빈 칸 → I'],
                ['~', 'tail: 0 → 1']
            ]
        },
        {
            key: 'full', name: '가득 참?', kind: '함정', goal: 3,
            title: 'J 를 쓰면 head 와 tail 이 겹칩니다',
            body: 'J 를 칸 1 에 쓰면 tail 이 <code>(1 + 1) % 8 = 2</code> 로 head 와 같아집니다. 이번에는 가득 찬 '
                + '상태인데, 맨 처음 빈 상태와 <code>head == tail</code> 로 똑같아 보입니다.',
            buf: ['I', 'J', 'C', 'D', 'E', 'F', 'G', 'H'],
            head: 2, tail: 2, size: 8, w: [1], amb: true, cap: 'head == tail → 가득 참? 비어 있음?',
            cap2: '처음의 빈 상태와 똑같은 모양',
            hud: [
                ['head', '2', 'bad'],
                ['tail', '2', 'bad'],
                ['원소 수', '8 / 8', 'bad']
            ],
            deltas: [
                ['-', 'head == tail 이 비었다는 뜻인지 찼다는 뜻인지 모름']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: '두 인덱스만으로는 가득 참과 빈 상태를 구분할 수 없습니다.'
            }
        },
        {
            key: 'fix', name: '한 칸 비우기', kind: '트레이드오프', goal: 3,
            title: '방법 1 — 한 칸을 비워 둡니다',
            body: '칸 하나를 항상 비워 두고 <code>(tail + 1) % 용량 == head</code> 일 때 가득 찼다고 봅니다. 그러면 '
                + '<code>head == tail</code> 은 오직 비어 있음을 뜻합니다. 대신 담을 수 있는 원소는 7 개입니다.',
            buf: ['I', '', 'C', 'D', 'E', 'F', 'G', 'H'],
            head: 2, tail: 1, size: 7, hold: 1, cap: '(tail + 1) % 8 == head → 가득 참',
            cap2: '방법 1 · 칸 하나를 늘 비워 둠 (저장은 용량 - 1 개)',
            hud: [
                ['head', '2', ''],
                ['tail', '1', ''],
                ['저장 가능', '7 개', 'warn']
            ],
            deltas: [
                ['+', 'head == tail 은 비어 있음만 뜻함'],
                ['-', '칸 하나를 낭비']
            ]
        },
        {
            key: 'summary', name: '정리', kind: '트레이드오프', goal: 3,
            title: '방법 2 — 개수를 따로 셉니다',
            body: '원소 개수 <code>size</code> 를 따로 두면 size 가 용량과 같을 때 가득, 0 일 때 비었다고 판단합니다. 칸은 낭비하지 '
                + '않지만 변수가 하나 늘고, 생산자와 소비자가 나뉘면 size 갱신에 동기화가 필요합니다.',
            buf: ['I', 'J', 'C', 'D', 'E', 'F', 'G', 'H'],
            head: 2, tail: 2, size: 8, cap: '방법 2 · size 를 따로 세면 8 개를 다 씀',
            cap2: '가득 찼을 땐 쓰기를 거부하거나 가장 오래된 값을 덮어씀',
            hud: [
                ['head', '2', ''],
                ['tail', '2', ''],
                ['size', '8 = 용량', 'warn']
            ],
            deltas: [
                ['+', '칸 8 개를 모두 사용'],
                ['-', 'size 갱신에 동기화 필요']
            ],
            wide: true
        }
    ];

    /**
     * 칸 i 의 고리 위 각도. 0 번 칸이 맨 뒤(위쪽)이고 시계 방향으로 돈다.
     *
     * @param i 칸 번호. 소수도 받는다
     * @returns 라디안
     */
    function angle(i) {
        return -Math.PI / 2 + (2 * Math.PI * i) / CAP;
    }

    /**
     * 고리 위의 한 점. 반지름에 더하는 값으로 고리 바깥도 가리킨다.
     *
     * @param i 칸 번호. 소수도 받는다
     * @param out 바깥으로 더할 길이 (가로, 세로 같은 값)
     * @returns 점 { x, y }
     */
    function ring(i, out) {
        var a = angle(i);
        return { x: (RX + out * 1.3) * Math.cos(a), y: (RY + out) * Math.sin(a) };
    }

    /**
     * 표지가 prev 칸에서 cur 칸으로 앞으로만 돌아 e 만큼 간 자리.
     *
     * @param a 처음 칸
     * @param b 끝 칸
     * @param e 0~1 진행도
     * @returns 칸 번호 (소수)
     */
    function turn(a, b, e) {
        return a + ((((b - a) % CAP) + CAP) % CAP) * e;
    }

    /**
     * 표지 하나(글자와 그 칸을 가리키는 화살표)를 그린다.
     *
     * @param svg 그릴 SVG 루트
     * @param k 그리기 도구
     * @param pos 가리킬 칸 번호
     * @param label 표지 글자
     * @param tone 톤 이름
     * @param shift 같은 칸에 겹칠 때 옆으로 비킬 칸 수
     */
    function marker(svg, k, pos, label, tone, shift) {
        var m = ring(pos + shift, CHIP_OUT);
        var from = ring(pos + shift * 0.8, ARROW_FROM), to = ring(pos + shift * 0.5, ARROW_TO);
        k.link(svg, {
            x1: from.x, y1: from.y, x2: to.x, y2: to.y,
            tone: tone, w: 2, op: 0.9, head: 7
        });
        k.text(svg, { x: m.x, y: m.y, text: label, size: 9, bold: true, tone: tone, plate: true });
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '원형 버퍼',
        pad: 16,
        aspect: 1.25,
        minW: 560,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'ok', text: 'tail · 방금 쓴 칸' },
            { tone: 'warn', text: 'head · 방금 읽은 칸' },
            { tone: 'accent', text: '값이 든 칸' },
            { tone: 'bad', text: 'head == tail 충돌' }
        ],

        /**
         * 칸 여덟 개를 타원 고리로 그리고 head · tail 표지가 한 칸씩 도는 모습을 보여 준다.
         * 방금 쓴 칸은 초록, 방금 읽은 칸은 주황으로 밝히고, 끝에서 처음으로 넘는 자리는 화살표로 잇는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var was = prev || step;
            var e = k.ez(k.seg(t, 0, 0.7));
            var pop = k.back(k.seg(t, 0.3, 0.95));
            var w = step.w || [], rd = step.rd || [];
            var order = [], i;
            for (i = 0; i < CAP; i++) order.push(i);
            order.sort(function (a, b) {
                return ring(a, 0).y - ring(b, 0).y;
            });

            order.forEach(function (idx) {
                var p = ring(idx, 0);
                var val = step.buf[idx];
                var wrote = w.indexOf(idx) >= 0, read = rd.indexOf(idx) >= 0;
                var held = step.hold === idx;
                var tone = wrote || held ? 'ok' : (read ? 'warn' : (val ? 'accent' : 'calm'));
                var state = wrote || read || held ? 'now' : (val ? 'done' : 'idle');
                var rise = wrote ? 9 * pop : 0;
                k.box(svg, {
                    cx: p.x, cy: p.y, hw: HW, hh: HH, body: BODY, tone: tone, state: state,
                    rise: rise
                });
                if (val) {
                    k.text(svg, {
                        x: p.x, y: p.y - rise + 1, text: val, size: 12, bold: true,
                        op: wrote ? k.ez(k.seg(t, 0.55, 0.95)) : 1
                    });
                } else {
                    if (read) {
                        k.text(svg, {
                            x: p.x, y: p.y + 1, text: was.buf[idx], size: 12, bold: true,
                            tone: 'warn',
                            op: 1 - k.ez(k.seg(t, 0.2, 0.7))
                        });
                    }
                    if (!read || t >= 0.7) {
                        k.text(svg, {
                            x: p.x, y: p.y + 1, text: held ? '비움' : '·', size: held ? 8.5 : 12,
                            dim: !held, tone: held ? 'ok' : undefined
                        });
                    }
                }
                k.text(svg, {
                    x: p.x - (p.x > 1 ? 1 : -1) * (HW + 10), y: p.y - 4, text: String(idx), size: 9,
                    dim: true
                });
            });

            if (step.seam) {
                var a = ring(7, 0), b = ring(0, 0);
                k.link(svg, {
                    x1: a.x + (b.x - a.x) * 0.25, y1: a.y + (b.y - a.y) * 0.25 - 22,
                    x2: a.x + (b.x - a.x) * 0.75, y2: a.y + (b.y - a.y) * 0.75 - 22,
                    tone: 'warn', w: 2.4, op: 0.95, dash: '6 4', head: 9
                });
            }

            var same = step.head === step.tail;
            var wasSame = was.head === was.tail;
            var sh = k.lerp(wasSame ? -0.26 : 0, same ? -0.26 : 0, e);
            var st = k.lerp(wasSame ? 0.26 : 0, same ? 0.26 : 0, e);
            marker(svg, k, turn(was.head, step.head, e), 'head', 'warn', sh);
            marker(svg, k, turn(was.tail, step.tail, e), 'tail', 'ok', st);

            k.text(svg, {
                x: 0, y: -14, text: Math.round(k.lerp(was.size, step.size, e)) + ' / ' + CAP,
                size: 12, bold: true
            });
            k.text(svg, { x: 0, y: 18, text: '원소 수', size: 9, dim: true });

            if (step.amb && t >= 0.4) {
                var q = ring(2, 0);
                k.fx(svg, { kind: 'spot', cx: q.x, cy: q.y, r: 44, tone: 'bad' });
            }
            var capH = (k.textW(step.cap, 10) > CAP_WRAP ? 2 : 1) * k.textW('가', 10) * 1.25;
            var cap2H = (k.textW(step.cap2, 8.5) > CAP_WRAP ? 2 : 1) * k.textW('가', 8.5) * 1.25;
            var cap = k.text(svg, {
                x: 0, y: CAP_Y + capH / 2, text: step.cap, size: 10, bold: true, wrap: CAP_WRAP,
                tone: step.amb ? 'bad' : 'accent'
            });
            k.mark(cap, 'label');
            k.text(svg, {
                x: 0, y: CAP_Y + capH + 6 + cap2H / 2, text: step.cap2, size: 8.5, dim: true,
                wrap: CAP_WRAP
            });
        }
    });
})();