/**
 * I/O 멀티플렉싱 — 2.5D 시각화
 *
 * 스레드 하나가 소켓 12개를 맡고 그중 6 · 8 · 10번에만 데이터가 와 있을 때, 하나를 기다리다 멈추는 경우와
 * select · poll · epoll이 준비된 소켓을 찾는 방식을 따라간다. 아래 막대는 호출 한 번에 커널이 확인하는 소켓 수다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var COUNT = 12;
    var READY = [6, 8, 10];

    var THREAD = { x: -190, y: -70, r: 28 };

    var SOCK_X = -70,
        SOCK_DX = 46,
        SOCK_Y = -96,
        SOCK_DY = 52,
        SOCK_R = 11,
        QUEUE = { x: 22, y: 14, hw: 96, hh: 14 },
        NOTE_Y = 60,
        TITLE_Y = 96,
        BAR_X = -112,
        BAR_UNIT = 20,
        BAR_Y = 122,
        BAR_DY = 28;

    var BARS = [
        { name: 'select', n: 12, tone: 'warn' },
        { name: 'poll', n: 12, tone: 'warn' },
        { name: 'epoll', n: 3, tone: 'ok' }
    ];

    var GOALS = [
        '연결이 많을 때 스레드 하나로 처리하는 방법',
        'select · poll · epoll이 준비된 소켓을 찾는 방식',
        '트리거 방식과 어디에 맞는가'
    ];

    var STEPS = [
        {
            key: 'blocking', name: '하나만 기다리면', kind: '함정', goal: 0,
            title: '소켓 하나만 기다리면',
            body: '스레드 하나가 소켓 12개를 맡았는데 0번 소켓의 <code>read()</code>에서 데이터를 '
                + '기다리면 멈춥니다. 그 사이 6 · 8 · 10번에 데이터가 도착해도 읽지 못합니다. 소켓마다 '
                + '스레드를 두면 풀리지만 연결이 늘수록 스레드와 전환 비용이 커집니다.',
            scan: null, reg: false, queue: false, trig: false, wait: true, bars: 0,
            note: '0번만 기다리다 나머지를 못 읽는다',
            hud: [
                ['소켓', '12개', ''],
                ['스레드', '1개', ''],
                ['멈춘 곳', 'read(0번)', 'bad']
            ]
        },
        {
            key: 'select', name: 'select', kind: '원리', goal: 1,
            title: 'select',
            body: '<code>select</code>는 감시할 파일 디스크립터 집합을 커널에 넘기고, 커널이 전부 훑어 '
                + '준비된 것을 집합에 표시해 돌려줍니다. 결과가 같은 집합에 덮어써져서 호출마다 다시 '
                + '채워야 하고, 어느 것이 준비됐는지는 다시 훑어 찾습니다. 번호가 1024 미만인 것만 '
                + '감시합니다.',
            scan: 'select', reg: false, queue: false, trig: false, wait: false, bars: 1,
            note: 'select: 12개를 모두 훑고 집합을 다시 채운다',
            hud: [
                ['호출마다 훑는 수', '12개', 'warn'],
                ['준비된 소켓', '3개', 'good'],
                ['번호 한계', '1024 미만', '']
            ]
        },
        {
            key: 'poll', name: 'poll', kind: '원리', goal: 1,
            title: 'poll',
            body: '<code>poll</code>은 <code>pollfd</code> 배열을 넘기므로 1024 한계가 없고, 결과가 '
                + '<code>revents</code>에 따로 담겨 매번 집합을 다시 채울 필요도 없습니다. 하지만 호출마다 '
                + '배열을 커널에 넘기고 커널이 전부 훑는 점은 같아서 감시 수에 비례해 비용이 늘어납니다.',
            scan: 'poll', reg: false, queue: false, trig: false, wait: false, bars: 2,
            note: 'poll: 번호 제한은 없지만 12개를 모두 훑는다',
            hud: [
                ['호출마다 훑는 수', '12개', 'warn'],
                ['번호 한계', '없음', 'good'],
                ['비용', '감시 수에 비례', '']
            ]
        },
        {
            key: 'register', name: 'epoll 등록', kind: '원리', goal: 1,
            title: 'epoll 등록',
            body: '<code>epoll</code>은 <code>epoll_create1</code>으로 인스턴스를 만들고 '
                + '<code>epoll_ctl</code>로 감시할 소켓을 커널의 관심 목록에 한 번만 등록합니다. '
                + '그 뒤로는 호출마다 목록을 다시 넘기지 않습니다.',
            scan: null, reg: true, queue: false, trig: false, wait: false, bars: 2,
            note: 'epoll_ctl: 12개를 커널에 한 번만 등록한다',
            hud: [
                ['관심 목록', '12개', 'good'],
                ['등록 호출', 'epoll_ctl', ''],
                ['이후 전달', '필요 없음', '']
            ]
        },
        {
            key: 'wait', name: 'epoll_wait', kind: '원리', goal: 1,
            title: 'epoll_wait',
            body: '<code>epoll_wait</code>는 커널이 채워 둔 준비 목록만 돌려줍니다. 소켓 12개 중 '
                + '데이터가 온 3개만 받아 처리하면 되고, 오지 않은 9개는 확인할 필요가 없습니다.',
            scan: null, reg: true, queue: true, trig: false, wait: false, bars: 3,
            note: 'epoll_wait: 준비된 3개만 돌려준다',
            hud: [
                ['돌려받은 수', '3개', 'good'],
                ['확인하지 않은 소켓', '9개', ''],
                ['비용', '준비된 수에 비례', 'good']
            ]
        },
        {
            key: 'trigger', name: '레벨과 엣지', kind: '함정', goal: 2,
            title: '레벨과 엣지',
            body: '기본인 레벨 트리거는 읽지 않은 데이터가 남아 있으면 다음 <code>epoll_wait</code>에서도 '
                + '또 알립니다. 엣지 트리거(<code>EPOLLET</code>)는 새 데이터가 도착한 순간에만 알려서, '
                + '논블로킹으로 두고 <code>EAGAIN</code>이 나올 때까지 읽어야 합니다. 덜 읽고 멈추면 '
                + '남은 데이터가 보이지 않습니다.',
            scan: null, reg: true, queue: true, trig: true, wait: false, bars: 3,
            note: '레벨은 또 알리고 엣지는 한 번만 알린다',
            hud: [
                ['레벨(기본)', '남으면 또 알림', 'good'],
                ['엣지', '한 번만 알림', 'warn'],
                ['읽는 법', 'EAGAIN까지', '']
            ]
        },
        {
            key: 'summary', name: '언제 맞는가', kind: '트레이드오프', goal: 2,
            title: '언제 맞는가',
            body: '연결이 1,000개고 그중 3개만 준비됐다면 select와 poll은 호출마다 1,000개를 훑지만 '
                + 'epoll은 3개만 돌려줍니다. 대신 epoll은 Linux 전용이고(BSD와 macOS는 kqueue, '
                + 'Windows는 IOCP), 연결이 적거나 대부분 활동 중이면 차이가 크지 않습니다.',
            scan: null, reg: true, queue: true, trig: false, wait: false, bars: 3,
            note: '연결이 1,000개여도 epoll은 준비된 수만큼',
            hud: [
                ['1,000개 중 3개', '1000 : 3', ''],
                ['이식성', 'Linux 전용', 'warn'],
                ['잘 맞는 곳', '유휴 연결 많음', 'good']
            ]
        }
    ];

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'I/O 멀티플렉싱',
        aspect: 1.3,
        minW: 500,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'warn', text: '데이터가 도착한 소켓' },
            { tone: 'accent', text: '커널이 훑는 중' },
            { tone: 'ok', text: '등록 · 돌려받음' }
        ],

        /**
         * 위에는 스레드 원과 소켓 12개를 그리고, 커널이 소켓을 훑거나 준비 목록에서 3개만 돌려주는 모습을 보인다.
         * 아래에는 호출 한 번에 커널이 확인하는 소켓 수를 막대로 비교한다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, p, e, sweep, reg, bar, grow, ready, len, x0, y0;
            var prevBars = prev ? prev.bars : 0;

            /**
             * 소켓 번호로 가운데 가로 좌표를 구한다.
             *
             * @param n 소켓 번호 (0~11)
             * @returns 가로 좌표
             */
            function sx(n) {
                return SOCK_X + (n % 6) * SOCK_DX;
            }

            /**
             * 소켓 번호로 가운데 세로 좌표를 구한다.
             *
             * @param n 소켓 번호 (0~11)
             * @returns 세로 좌표
             */
            function sy(n) {
                return SOCK_Y + (n < 6 ? 0 : SOCK_DY);
            }

            sweep = 0;
            if (step.scan) sweep = prev ? COUNT * k.ez(k.seg(t, 0.05, 0.85)) : COUNT;
            reg = 0;
            if (step.reg) reg = prev && !prev.reg ? COUNT * k.ez(k.seg(t, 0.05, 0.85)) : COUNT;
            ready = step.queue ? (prev && !prev.queue ? k.ez(k.seg(t, 0.3, 0.9)) : 1) : 0;

            k.circle(svg, {
                cx: THREAD.x, cy: THREAD.y, r: THREAD.r, tone: step.wait ? 'bad' : 'accent', w: 2
            });
            k.text(svg, { x: THREAD.x, y: THREAD.y + 3, text: '스레드', size: 10, bold: true });
            k.text(svg, {
                x: THREAD.x, y: THREAD.y + THREAD.r + 14, text: step.wait ? 'read() 대기' : '1개',
                size: 9, dim: !step.wait, tone: step.wait ? 'bad' : null
            });

            for (i = 0; i < COUNT; i++) {
                p = READY.indexOf(i) >= 0;
                k.circle(svg, {
                    cx: sx(i), cy: sy(i), r: SOCK_R, tone: 'calm', w: 1.4, op: 0.9
                });
                if (i < sweep) {
                    k.circle(svg, {
                        cx: sx(i), cy: sy(i), r: SOCK_R + 3, tone: 'accent', fill: 'none', w: 2,
                        op: 0.85
                    });
                }
                if (i < reg) {
                    k.circle(svg, {
                        cx: sx(i), cy: sy(i), r: SOCK_R + 3, tone: 'ok', fill: 'none', w: 2,
                        op: 0.85
                    });
                }
                if (p) {
                    k.circle(svg, { cx: sx(i), cy: sy(i), r: 5, tone: 'warn', w: 1.5 });
                    if (step.trig && i === 6) {
                        k.circle(svg, { cx: sx(i) + 9, cy: sy(i) - 9, r: 4, tone: 'warn', w: 1.2 });
                    }
                }
                k.text(svg, {
                    x: sx(i), y: sy(i) - SOCK_R - 5, text: String(i), size: 8, dim: true
                });
            }

            if (step.wait) {
                k.link(svg, {
                    x1: THREAD.x + THREAD.r, y1: THREAD.y, x2: sx(0) - SOCK_R - 4, y2: sy(0),
                    tone: 'bad', t: k.ez(k.seg(t, 0.05, 0.8)), op: 0.8, arrow: 'end'
                });
                k.fxCross(svg, { cx: sx(0), cy: sy(0), r: 7 });
            }

            if (step.scan) {
                k.link(svg, {
                    x1: THREAD.x + THREAD.r, y1: THREAD.y, x2: SOCK_X - SOCK_R - 6, y2: SOCK_Y + 26,
                    tone: 'accent', op: 0.6, arrow: 'end'
                });
                k.text(svg, {
                    x: -125, y: SOCK_Y + 16, text: step.scan === 'select' ? '집합 전달' : '배열 전달',
                    size: 8, tone: 'accent', plate: true
                });
            }

            if (ready > 0) {
                k.box(svg, {
                    cx: QUEUE.x, cy: QUEUE.y, hw: QUEUE.hw, hh: QUEUE.hh, body: 16, tone: 'ok',
                    state: 'now', rise: 0
                });
                k.text(svg, {
                    x: QUEUE.x, y: QUEUE.y + 3, text: '준비 목록 6 · 8 · 10', size: 9, bold: true,
                    op: ready
                });
                for (i = 0; i < READY.length; i++) {
                    x0 = sx(READY[i]);
                    y0 = sy(READY[i]) + SOCK_R + 4;
                    k.link(svg, {
                        x1: x0, y1: y0, x2: x0, y2: QUEUE.y - QUEUE.hh - 4, tone: 'ok', t: ready,
                        op: 0.7, arrow: 'end'
                    });
                }
                k.link(svg, {
                    x1: QUEUE.x - QUEUE.hw - 4, y1: QUEUE.y, x2: THREAD.x + 20,
                    y2: THREAD.y + THREAD.r + 2, tone: 'ok', t: k.ez(k.seg(t, 0.5, 1)), op: 0.8,
                    arrow: 'end'
                });
            }

            if (step.trig) {
                k.text(svg, {
                    x: 124, y: QUEUE.y - 4, text: '레벨: 또 알림', size: 9, anchor: 'start', bold: true,
                    tone: 'ok'
                });
                k.text(svg, {
                    x: 124, y: QUEUE.y + 12, text: '엣지: 한 번만', size: 9, anchor: 'start', bold: true,
                    tone: 'warn'
                });
            }

            k.text(svg, {
                x: 0, y: NOTE_Y, text: step.note, size: 10, bold: true,
                tone: step.wait ? 'bad' : 'accent',
                op: prev && prev.note === step.note ? 1 : k.ez(k.seg(t, 0.4, 0.9))
            });

            k.text(svg, {
                x: 0, y: TITLE_Y, text: '호출 한 번에 커널이 확인하는 소켓 수', size: 10, bold: true
            });
            for (i = 0; i < BARS.length; i++) {
                bar = BARS[i];
                if (i >= step.bars) continue;
                grow = i >= prevBars ? k.ez(k.seg(t, 0.15, 0.85)) : 1;
                len = bar.n * BAR_UNIT * grow;
                k.text(svg, {
                    x: BAR_X - 10, y: BAR_Y + i * BAR_DY + 3, text: bar.name, size: 10,
                    anchor: 'end', bold: true
                });
                k.line(svg, {
                    x1: BAR_X, y1: BAR_Y + i * BAR_DY, x2: BAR_X + len, y2: BAR_Y + i * BAR_DY,
                    tone: bar.tone, w: 12, op: 0.85
                });
                k.text(svg, {
                    x: BAR_X + len + 8, y: BAR_Y + i * BAR_DY + 3, text: String(bar.n),
                    size: 10, anchor: 'start', bold: true, tone: bar.tone, op: grow
                });
            }
            e = step.key === 'summary' ? k.ez(k.seg(t, 0.4, 0.95)) : 0;
            if (e > 0) {
                k.text(svg, {
                    x: 0, y: BAR_Y + 3 * BAR_DY - 4, text: '소켓이 1,000개면 1000 · 1000 · 3', size: 9,
                    bold: true, tone: 'accent', op: e
                });
            }
        }
    });
})();