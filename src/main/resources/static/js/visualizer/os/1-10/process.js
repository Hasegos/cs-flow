/**
 * 프로세스 — 2.5D 시각화
 *
 * 프로세스 상태 다섯 개(NEW · READY · RUNNING · WAITING · TERMINATED)를 블록으로 놓고, 한 프로세스가
 * 생성에서 종료까지 지나는 전이를 화살표로 따라간다. 왼쪽 아래 PCB 블록에 그 순간의 값이 적힌다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NODES = {
        NEW: { col: -1, row: 0, tone: 'accent', sub: '생성' },
        READY: { col: 0, row: 0, tone: 'calm', sub: '준비 · 대기열' },
        RUNNING: { col: 1, row: 0, tone: 'ok', sub: '실행 · CPU' },
        WAITING: { col: 0, row: 1, tone: 'warn', sub: '대기 · I/O 큐' },
        TERMINATED: { col: 1, row: 1, tone: 'bad', sub: '종료' }
    };

    var EDGE_LABELS = ['fork()', 'dispatch', 'timeout', 'I/O 요청', 'I/O 완료', 'exit()'];

    var GOALS = [
        '프로세스가 가질 수 있는 다섯 가지 상태',
        'READY 와 RUNNING 사이를 스케줄러가 오가게 하는 것',
        '입출력을 요청하면 WAITING 으로 가는 이유',
        'PCB 가 상태 전이마다 갱신되는 정보'
    ];

    var STEPS = [
        {
            key: 'start', name: '생성 전', kind: '원리', goal: 0,
            title: '프로세스는 다섯 상태를 오갑니다',
            body: '프로그램이 실행되면 OS 가 프로세스를 만들고 상태를 관리합니다. 상태는 <code>NEW</code> · <code>READY</code> '
                + '· <code>RUNNING</code> · <code>WAITING</code> · <code>TERMINATED</code> 다섯이고, '
                + '상태마다 CPU 를 쓸 수 있는지가 정해집니다.',
            now: ['NEW'], edge: -1,
            pcb: ['PID -', '상태 IDLE', 'PC -', 'CPU -'],
            hud: [
                ['현재 상태', 'NEW', ''],
                ['전이', '-', ''],
                ['CPU 시간', '0 ms', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '프로세스는 실행 중에도 CPU 를 쓰는 때보다 기다리는 때가 훨씬 많습니다.'
            },
            wide: true
        },
        {
            key: 'new-ready', name: 'NEW → READY', kind: '원리', goal: 0,
            title: 'fork() 로 만들어져 줄을 섭니다',
            body: '<code>fork()</code> 로 프로세스가 생성(New)되고 OS 가 PCB 를 초기화합니다. 메모리 할당이 끝나면 Ready '
                + 'Queue 에 들어가 <code>Ready</code> 상태로 전이합니다.',
            now: ['READY'], edge: 0,
            pcb: ['PID 1024', '상태 READY', 'PC 0x0040', 'CPU 0ms'],
            hud: [
                ['현재 상태', 'READY', ''],
                ['전이', 'NEW → READY', ''],
                ['CPU 시간', '0 ms', '']
            ],
            deltas: [
                ['+', 'PCB 생성 · PID 1024'],
                ['~', 'Ready Queue 에 삽입']
            ]
        },
        {
            key: 'ready-running', name: 'READY → RUNNING', kind: '원리', goal: 1,
            title: '스케줄러가 CPU 를 줍니다',
            body: 'CPU 스케줄러가 Ready Queue 에서 이 프로세스를 고르고, 디스패처가 컨텍스트 스위칭으로 CPU 를 넘깁니다. '
                + '프로세스는 <code>Running</code> 상태가 되어 명령어를 실행합니다.',
            now: ['RUNNING'], edge: 1,
            pcb: ['PID 1024', '상태 RUNNING', 'PC 0x0048', 'CPU 12ms'],
            hud: [
                ['현재 상태', 'RUNNING', 'good'],
                ['전이', 'READY → RUNNING', ''],
                ['CPU 시간', '12 ms', '']
            ],
            deltas: [
                ['~', '컨텍스트 스위칭으로 CPU 할당'],
                ['+', 'PC 가 앞으로 나아감']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '단일 코어에서는 한 순간에 하나의 프로세스만 RUNNING 입니다.'
            }
        },
        {
            key: 'running-waiting', name: 'RUNNING → WAITING', kind: '트레이드오프', goal: 2,
            title: 'I/O 를 기다리며 CPU 를 내놓습니다',
            body: '프로세스가 <code>read()</code> 시스템 콜로 디스크 I/O 를 요청합니다. 끝날 때까지 CPU 를 쓸 수 없으니 반납하고 '
                + '<code>Waiting</code>(Blocked) 상태로 들어갑니다.',
            now: ['WAITING'], edge: 3,
            pcb: ['PID 1024', '상태 WAITING', 'PC 0x0060', 'CPU 12ms'],
            hud: [
                ['현재 상태', 'WAITING', 'warn'],
                ['전이', 'RUNNING → WAITING', ''],
                ['CPU 시간', '12 ms', '']
            ],
            deltas: [
                ['-', 'CPU 반납'],
                ['+', 'I/O 대기 큐로 이동']
            ]
        },
        {
            key: 'waiting-ready', name: 'WAITING → READY', kind: '원리', goal: 2,
            title: 'I/O 가 끝나면 다시 줄을 섭니다',
            body: '디스크 I/O 가 끝나 인터럽트가 발생하면 OS 가 이 프로세스를 대기 큐에서 Ready Queue 로 옮깁니다. '
                + '곧바로 실행되는 것이 아니라 CPU 를 다시 기다립니다.',
            now: ['READY'], edge: 4,
            pcb: ['PID 1024', '상태 READY', 'PC 0x0060', 'CPU 12ms'],
            hud: [
                ['현재 상태', 'READY', ''],
                ['전이', 'WAITING → READY', ''],
                ['CPU 시간', '12 ms', '']
            ],
            deltas: [
                ['+', '인터럽트로 I/O 완료 통지'],
                ['~', 'WAITING → READY (RUNNING 으로 바로 가지 않음)']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: 'WAITING 에서 RUNNING 으로 바로 가는 길은 없습니다. 반드시 READY 를 거칩니다.'
            }
        },
        {
            key: 'running-ready', name: 'RUNNING → READY', kind: '트레이드오프', goal: 1,
            title: '퀀텀이 끝나면 선점됩니다',
            body: '다시 CPU 를 받은 프로세스가 타임 퀀텀을 다 쓰면 타이머 인터럽트가 발생하고, OS 가 <code>선점(Preempt)</code> 해 '
                + '현재 프로세스를 Ready Queue 로 되돌립니다.',
            now: ['READY'], edge: 2,
            pcb: ['PID 1024', '상태 READY', 'PC 0x0074', 'CPU 24ms'],
            hud: [
                ['현재 상태', 'READY', ''],
                ['전이', 'RUNNING → READY', ''],
                ['CPU 시간', '24 ms', '']
            ],
            deltas: [
                ['~', '타이머 인터럽트로 선점'],
                ['+', 'CPU 시간 12ms → 24ms']
            ]
        },
        {
            key: 'running-terminated', name: 'RUNNING → TERMINATED', kind: '원리', goal: 0,
            title: 'exit() 으로 끝납니다',
            body: '프로세스가 <code>exit()</code> 를 부르거나 main() 에서 반환하면 OS 가 자원을 해제하고 부모에게 종료를 알립니다. '
                + 'PCB 는 부모가 <code>wait()</code> 로 수거하기 전까지 남습니다.',
            now: ['TERMINATED'], edge: 5,
            pcb: ['PID 1024', '상태 TERMINATED', 'PC 0x00FF', 'CPU 36ms'],
            hud: [
                ['현재 상태', 'TERMINATED', 'bad'],
                ['전이', 'RUNNING → TERMINATED', ''],
                ['CPU 시간', '36 ms', '']
            ],
            deltas: [
                ['-', '메모리 · 열린 파일 해제'],
                ['~', 'PCB 는 부모의 wait() 까지 잔류']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: '부모가 wait() 를 부르지 않으면 종료된 PCB 가 남아 좀비 프로세스가 됩니다.'
            }
        },
        {
            key: 'summary', name: '정리', kind: '원리', goal: 3,
            title: '상태 전이는 한 줄로 이어집니다',
            body: '생성 → 준비 → 실행 → (대기 → 준비 → 실행) → 종료로 이어지며, 전이마다 PCB 의 상태 · PC · CPU 시간이 바뀝니다. '
                + 'CPU 를 쓰는 RUNNING 은 전체 시간의 일부일 뿐입니다.',
            now: [], edge: -1,
            pcb: ['PID 1024', '상태 TERMINATED', 'PC 0x00FF', 'CPU 36ms'],
            hud: [
                ['지난 상태', '5 개', ''],
                ['총 CPU 시간', '36 ms', ''],
                ['마지막', 'TERMINATED', 'bad']
            ],
            deltas: [
                ['~', '전이마다 PCB 가 갱신된다'],
                ['+', 'READY ↔ RUNNING 은 스케줄러가 정한다']
            ],
            wide: true
        }
    ];

    /**
     * 글자 크기에 맞춘 배치 치수. 상태 블록 폭은 가장 긴 이름에, 블록 사이 간격은 가장 긴 전이 이름에 맞춘다.
     *
     * @param k 그리기 도구 묶음(kit)
     * @returns { e(글자 한 칸), hw, hh, body, col(열 간격), row(행 간격) }
     */
    function sizes(k) {
        var e = k.textW('가', 9);
        var hw = k.textW('TERMINATED', 9.5) / 2 * 1.05 + 5;
        var gap = 0;
        EDGE_LABELS.slice(0, 3).forEach(function (l) {
            gap = Math.max(gap, k.textW(l, 10));
        });
        var hh = e * 0.8;
        return {
            e: e, hw: hw, hh: hh, body: hh + e * 1.15 + 4, col: hw * 2 + gap + e * 0.5, row: e * 7.2
        };
    }

    /**
     * 여섯 전이 화살표의 끝점과 이름 자리.
     *
     * @param z sizes 가 낸 치수
     * @returns 전이마다 { p: [x1, y1, x2, y2], lx, ly, anchor }
     */
    function edges(z) {
        var C = z.col, R = z.row, hw = z.hw, hh = z.hh, e = z.e, bottom = z.body + hh;
        var ay = e * 0.5;
        var ioX = C - hw * 0.55, ioEndX = hw * 0.45;
        var ioY0 = z.body + hh * 0.45 + 3, ioY1 = R - hh * 0.55 - 3;
        var exX = C + hw * 0.35;
        var exY0 = z.body + hh * 0.65 + 3, exY1 = R - hh * 0.65 - 3;
        return [
            { p: [-C + hw + 4, 0, -hw - 4, 0], lx: -C / 2, ly: -e * 0.9 },
            { p: [hw + 4, -ay, C - hw - 4, -ay], lx: C / 2, ly: -ay - e * 0.9 },
            { p: [C - hw - 4, ay, hw + 4, ay], lx: C / 2, ly: ay + e * 0.9 },
            {
                p: [ioX, ioY0, ioEndX, ioY1], lx: ioX + (ioEndX - ioX) * 0.35 - e * 1.4,
                ly: ioY0 + (ioY1 - ioY0) * 0.35, anchor: 'end'
            },
            {
                p: [0, R - hh - 3, 0, bottom + 3], lx: -e * 0.6, ly: (R - hh + bottom) / 2,
                anchor: 'end'
            },
            { p: [exX, exY0, exX, exY1], lx: exX - e * 0.5, ly: (exY0 + exY1) / 2, anchor: 'end' }
        ];
    }

    /**
     * PCB 칸. 제목 아래에 PID · 상태 · PC · CPU 시간을 2열로 적는다.
     *
     * @param svg 그릴 부모 요소
     * @param step 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param k 그리기 도구 묶음(kit)
     * @param z sizes 가 낸 치수
     * @param at 지금 단계 번호
     */
    function drawPcb(svg, step, prev, k, z, at) {
        var e = z.e;
        var x0 = -z.col - z.hw, w = z.col * 2 + z.hw * 2;
        var top = z.row + z.hh + z.body + e * 3.4;
        k.cell(svg, { x: x0, y: top, w: w, h: e * 4.7, r: 6, tone: 'accent', state: 'done' });
        k.text(svg, {
            x: x0 + e * 0.8, y: top + e * 0.95, anchor: 'start', text: 'PCB 프로세스 제어 블록', size: 9,
            bold: true, dim: true
        });
        step.pcb.forEach(function (line, i) {
            var value = k.text(svg, {
                x: x0 + e * 0.8 + (i % 2) * (w / 2), y: top + e * (2.5 + Math.floor(i / 2) * 1.35),
                anchor: 'start',
                text: line, size: 10, bold: i === 1, tone: i === 1 && at > 0 ? 'accent' : undefined
            });
            if (!prev || prev.pcb[i] !== line) k.mark(value, 'label');
        });
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '프로세스 상태 전이',
        pad: 16,
        aspect: 1.3,
        barPad: 36,
        hudPad: 18,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'calm', text: 'READY' },
            { tone: 'ok', text: 'RUNNING' },
            { tone: 'warn', text: 'WAITING' },
            { tone: 'bad', text: 'TERMINATED' }
        ],

        /**
         * 다섯 상태 블록과 여섯 전이 화살표를 놓는다. 이번 단계의 전이는 고리가 달려 나가고, 지나온 전이는
         * 옅게 남는다. 아래 PCB 칸에 그 순간의 PID · 상태 · PC · CPU 시간을 적는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var at = STEPS.indexOf(step);
            var z = sizes(k);
            var used = {};
            STEPS.forEach(function (s, i) {
                if (i <= at && s.edge >= 0) used[s.edge] = true;
            });
            var seen = { NEW: true };
            STEPS.forEach(function (s, i) {
                if (i <= at) s.now.forEach(function (n) {
                    seen[n] = true;
                });
            });
            if (at === STEPS.length - 1) Object.keys(NODES).forEach(function (n) {
                seen[n] = true;
            });

            edges(z).forEach(function (ed, i) {
                var active = step.edge === i;
                var on = used[i];
                k.link(svg, {
                    x1: ed.p[0], y1: ed.p[1], x2: ed.p[2], y2: ed.p[3], head: 8,
                    tone: active ? 'accent' : 'calm',
                    w: active ? 2.8 : 2, op: active ? 0.92 : (on ? 0.55 : 0.25),
                    dash: on ? null : '6 5',
                    t: active ? k.ez(k.seg(t, 0.25, 0.9)) : undefined, ring: 'accent', ringR: 7
                });
                k.text(svg, {
                    x: ed.lx, y: ed.ly, text: EDGE_LABELS[i], size: 10, bold: active,
                    anchor: ed.anchor,
                    tone: active ? 'accent' : undefined, dim: !on && !active
                });
            });

            Object.keys(NODES).forEach(function (key) {
                var n = NODES[key];
                var cx = n.col * z.col, cy = n.row * z.row;
                var now = step.now.indexOf(key) >= 0;
                var state = now ? 'now' : (seen[key] ? 'done' : 'idle');
                var rise = now ? 8 * k.back(k.seg(t, 0.1, 0.7)) : 0;
                k.box(svg, {
                    cx: cx, cy: cy, hw: z.hw, hh: z.hh, body: z.body, tone: n.tone, state: state,
                    rise: rise
                });
                k.text(svg, {
                    x: cx, y: cy + z.hh + z.body / 2 + 1 - rise, text: key, size: 9.5, bold: true,
                    dim: state === 'idle'
                });
                k.text(svg, {
                    x: cx,
                    y: n.row ? cy + z.hh + z.body + 12 + z.e * 1.0 : cy - z.hh - z.e * 1.3 - rise,
                    text: n.sub,
                    size: 10, dim: state === 'idle'
                });
            });

            drawPcb(svg, step, prev, k, z, at);
        }
    });
})();