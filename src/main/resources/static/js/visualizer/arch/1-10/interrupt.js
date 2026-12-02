/**
 * 인터럽트 — 2.5D 시각화
 *
 * 등각 블록 다섯 개를 신호가 오가는 순서대로 놓고, 선 위를 타는 고리로 신호를 보여 준다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var HW = 66, HH = 32, BODY = 40;

    var NODES = {
        PIC:   {
            name: 'PIC', note: 'IRQ 컨트롤러', tone: 'warn', icon: 'bolt', cx: -190, cy: -90
        },
        CPU:   {
            name: 'CPU', note: '메인 0x0106', tone: 'accent', icon: 'chip', cx:    0, cy: -90
        },
        IDT:   { name: 'IDT',  note: '벡터 테이블',   tone: 'calm',   icon: 'file',  cx:  190, cy: -90 },
        ISR:   {
            name: 'ISR', note: '키보드 0x0204', tone: 'ok', icon: 'bolt', cx:  190, cy: 150
        },
        STACK: { name: '스택', note: '컨텍스트 저장', tone: 'calm',   icon: 'stack', cx:    0, cy: 150 }
    };

    var EDGES = [
        ['PIC', 'CPU'],
        ['CPU', 'STACK'],
        ['CPU', 'IDT'],
        ['IDT', 'ISR'],
        ['ISR', 'STACK']
    ];

    var SAVED = ['EIP · CS', 'EFLAGS'];
    var SAVE_X = -190;

    var GOALS = [
        '인터럽트가 CPU 의 흐름을 어디서 끊는지',
        '돌아올 자리를 왜 스택에 적어 두는지',
        '벡터 테이블이 ISR 주소를 찾아 주는 방식',
        'IRET 로 끊긴 자리에 다시 이어 붙는 과정'
    ];

    var STEPS = [
        {
            key: 'run', name: '실행 중', kind: '원리', goal: 0,
            title: 'CPU 는 한 줄씩 실행하고 있습니다',
            body: 'CPU 는 메인 프로그램의 명령어를 차례로 실행합니다. 인터럽트는 그 사이에 급한 일이 생겼다고 알리는 '
                + '신호입니다. 신호가 오면 CPU 는 하던 일을 잠시 멈추고 그 일을 처리한 뒤 원래 자리로 돌아옵니다.',
            on: ['CPU'], flow: [], stack: 0,
            hud: [
                ['실행 중', '메인 프로그램'],
                ['스택 깊이', '0 칸'],
                ['거쳐 온 단계', '0 / 5']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '인터럽트는 흐름을 끊는 장치가 아니라, 끊고 돌아오는 장치입니다.'
            },
            value: 0
        },
        {
            key: 'irq', name: 'IRQ 감지', kind: '원리', goal: 0,
            title: '키보드가 신호를 올립니다',
            body: '키를 누르면 키보드가 <code>IRQ1</code> 을 올립니다. PIC 는 여러 장치의 요청을 모아 우선순위를 정해 '
                + 'CPU 에 전달합니다. CPU 는 지금 실행 중인 명령어를 끝낸 뒤에 신호를 받습니다.',
            on: ['PIC', 'CPU'], stack: 0,
            flow: [['PIC', 'CPU', 'IRQ1', 'warn', 0, 0.8]],
            spot: 'PIC',
            hud: [
                ['실행 중', '메인 프로그램'],
                ['스택 깊이', '0 칸'],
                ['거쳐 온 단계', '1 / 5']
            ],
            deltas: [
                ['+', 'IRQ1 발생 — PIC 가 CPU 에 전달'],
                ['~', '명령어 하나를 끝낸 뒤에 받는다']
            ],
            value: 0
        },
        {
            key: 'save', name: '컨텍스트 저장', kind: '원리', goal: 1,
            title: '돌아올 자리를 먼저 적습니다',
            body: 'CPU 는 복귀에 필요한 최소한의 상태를 스택에 넣습니다. 32비트 x86 은 <code>EIP</code> · '
                + '<code>CS</code> · <code>EFLAGS</code> 를 저장하고, 나머지 레지스터는 ISR 이 필요하면 직접 저장합니다.',
            on: ['CPU', 'STACK'], stack: 2,
            flow: [['CPU', 'STACK', 'EIP · CS · EFLAGS', 'calm', 0, 0.85]],
            held: true,
            hud: [
                ['실행 중', '멈춤 (인터럽트)', 'warn'],
                ['스택 깊이', '2 칸'],
                ['거쳐 온 단계', '2 / 5']
            ],
            deltas: [
                ['~', '실행 중: 메인 프로그램 → 멈춤'],
                ['+', '스택 깊이: 0 → 2 칸']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '이 저장이 없으면 ISR 이 끝난 뒤 어디로 돌아갈지 알 수 없습니다.'
            },
            value: 2
        },
        {
            key: 'vector', name: '벡터 조회', kind: '원리', goal: 2,
            title: '번호로 주소를 찾습니다',
            body: 'CPU 는 인터럽트 번호로 테이블을 뒤집니다. x86 실제 모드는 IVT, 보호 모드는 IDT 를 씁니다. '
                + 'IRQ1 항목에서 ISR 주소 <code>0x0204</code> 를 얻습니다.',
            on: ['CPU', 'IDT'], stack: 2,
            flow: [['CPU', 'IDT', '1번 항목', 'calm', 0, 0.85]],
            held: true,
            hud: [
                ['실행 중', '멈춤 (인터럽트)', 'warn'],
                ['스택 깊이', '2 칸'],
                ['거쳐 온 단계', '3 / 5']
            ],
            deltas: [
                ['+', 'ISR 주소 0x0204 를 얻었다'],
                ['~', '하드웨어 인터럽트와 예외가 같은 테이블을 거친다']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '실제 모드 IVT 는 256개 × 4바이트로 1KB, 보호 모드 IDT 는 항목이 8바이트라 최대 2KB 입니다.'
            },
            value: 2
        },
        {
            key: 'isr', name: 'ISR 실행', kind: '트레이드오프', goal: 2,
            title: '급한 일만 여기서 합니다',
            body: '얻은 주소로 점프해 키보드 ISR 을 실행합니다. 키 입력을 읽어 버퍼에 담습니다. ISR 이 길면 그동안 들어온 '
                + '인터럽트가 모두 밀리므로, 급한 부분만 하고 나머지는 나중으로 미룹니다(bottom half).',
            on: ['IDT', 'ISR'], stack: 2,
            flow: [['IDT', 'ISR', 'JMP', 'ok', 0, 0.75]],
            pop: 'ISR', held: true,
            hud: [
                ['실행 중', 'ISR (키 입력)', 'good'],
                ['스택 깊이', '2 칸'],
                ['거쳐 온 단계', '4 / 5']
            ],
            deltas: [
                ['~', '실행 중: 멈춤 → ISR'],
                ['-', 'ISR 이 길수록 다음 인터럽트가 늦어진다']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: 'ISR 안에서 오래 머무르면 그 사이에 올라온 요청의 처리까지 함께 늦어집니다.'
            },
            value: 2
        },
        {
            key: 'iret', name: 'IRET 복귀', kind: '정리', goal: 3,
            title: '끊긴 자리에 다시 이어 붙습니다',
            body: 'ISR 이 끝나면 <code>IRET</code> 가 스택에서 EIP · CS · EFLAGS 를 꺼내 되돌립니다. CPU 는 끊긴 '
                + '자리에서 다시 이어 갑니다. 프로세스가 바뀌는 것은 ISR 안에서 스케줄러가 그렇게 정한 경우뿐입니다.',
            on: ['ISR', 'STACK', 'CPU'], stack: 0,
            flow: [
                ['ISR', 'STACK', 'RESTORE', 'calm', 0, 0.5],
                ['STACK', 'CPU', 'IRET', 'accent', 0.5, 0.95]
            ],
            moved: 'CPU',
            hud: [
                ['실행 중', '메인 프로그램', 'good'],
                ['스택 깊이', '0 칸'],
                ['거쳐 온 단계', '5 / 5']
            ],
            deltas: [
                ['~', '실행 중: ISR → 메인 프로그램'],
                ['-', '스택 깊이: 2 → 0 칸']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '폴링은 1 ms 마다 장치를 들여다보지만, 인터럽트는 이벤트가 있을 때만 CPU 를 부릅니다.'
            },
            value: 0
        }
    ];

    /**
     * 블록 a 에서 b 쪽으로 선이 나가는 자리. 윗면이 마름모라 경계는 |dx|/hw + |dy|/hh = 1 위에 있다. 아래로 나가는 선은 옆면 두께만큼 더 내려야
     * 블록에 파묻히지 않는다.
     *
     * @param a 선이 나가는 블록
     * @param b 선이 향하는 블록
     * @returns 접점 { x, y }
     */
    function port(a, b) {
        var dx = b.cx - a.cx, dy = b.cy - a.cy;
        var s = 1.14 / (Math.abs(dx) / HW + Math.abs(dy) / HH);
        return { x: a.cx + dx * s, y: a.cy + dy * s + (dy > 0 ? BODY : 0) };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '인터럽트',
        pad: 16,
        aspect: 1.3,
        goals: GOALS,
        steps: STEPS,
        countIndex: 1,
        countUnit: '칸',
        legend: [
            { tone: 'accent', text: 'CPU 와 메인 프로그램' },
            { tone: 'warn', text: '인터럽트를 알리는 쪽' },
            { tone: 'ok', text: 'ISR 처리' }
        ],

        /**
         * 신호가 오가는 순서대로 놓인 다섯 블록과 그 사이 연결을 그린다.
         * 신호는 선 위의 고리로 보이고, 컨텍스트 저장 단계부터 스택에 저장된 값 목록을 띄운다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var hot = {};
            step.flow.forEach(function (f) {
                hot[f[0] + '-' + f[1]] = true;
                hot[f[1] + '-' + f[0]] = true;
            });

            EDGES.forEach(function (e) {
                var a = NODES[e[0]], b = NODES[e[1]];
                var p = port(a, b), q = port(b, a);
                var on = hot[e[0] + '-' + e[1]];
                k.link(svg, {
                    x1: p.x, y1: p.y, x2: q.x, y2: q.y, arrow: 'none',
                    tone: on ? 'accent' : 'calm', w: on ? 2.6 : 2,
                    op: on ? 0.5 : 0.28, dash: on ? null : '7 6'
                });
            });

            var notes = [];
            Object.keys(NODES).forEach(function (key) {
                var n = NODES[key];
                var was = prev && prev.on.indexOf(key) >= 0;
                var state = step.on.indexOf(key) >= 0 ? 'now' : (was ? 'done' : 'idle');
                var rise = state === 'now' ? 9 * k.back(k.seg(t, 0.15, 0.85))
                    : (was ? 9 * (1 - k.ez(k.seg(t, 0, 0.5))) : 0);
                k.box(svg, {
                    cx: n.cx, cy: n.cy, hw: HW, hh: HH, body: BODY,
                    tone: n.tone, state: state, rise: rise
                });
                var lit = state !== 'idle';
                var y = n.cy - rise;
                k.icon(svg, {
                    x: n.cx, y: y - k.u(12), kind: n.icon, size: 13, op: lit ? 0.85 : 0.3
                });
                notes.push({
                    x: n.cx, y: y + k.u(11), text: n.name, size: 10.5, bold: true, dim: !lit
                });
                notes.push({
                    x: n.cx, y: n.cy < 0 ? n.cy - HH - 26 : n.cy + HH + BODY + 34, text: n.note,
                    size: 8.5, dim: !lit
                });
            });

            if (step.held) {
                k.mark(k.circle(svg, {
                    cx: NODES.CPU.cx + 44, cy: NODES.CPU.cy - 4, r: 3.6, tone: 'warn'
                }), 'held');
            }

            var sh = k.textW('가', 7.5) * 1.35, sw = 0;
            SAVED.forEach(function (one) {
                sw = Math.max(sw, k.textW(one, 7.5) + k.u(12));
            });
            for (var si = 0; si < step.stack; si++) {
                var sy = NODES.STACK.cy - sh + si * (sh + 3);
                k.cell(svg, {
                    x: SAVE_X - sw / 2, y: sy, w: sw, h: sh, r: 3, tone: 'calm', state: 'done'
                });
                var savedText = k.text(svg, {
                    x: SAVE_X, y: sy + sh / 2, text: SAVED[si], size: 7.5
                });
                if (!prev || si >= prev.stack) k.mark(savedText, 'label');
            }

            if (step.spot) {
                k.fx(svg, {
                    cx: NODES[step.spot].cx, cy: NODES[step.spot].cy, r: 22, kind: 'spot',
                    tone: 'warn'
                });
            }
            if (step.pop) {
                k.fx(svg, {
                    cx: NODES[step.pop].cx, cy: NODES[step.pop].cy, r: 14, kind: 'pop', tone: 'ok'
                });
            }
            if (step.moved) {
                k.fx(svg, {
                    cx: NODES[step.moved].cx, cy: NODES[step.moved].cy, r: 16, kind: 'moved',
                    tone: 'accent'
                });
            }

            step.flow.forEach(function (f) {
                var a = NODES[f[0]], b = NODES[f[1]];
                var p = port(a, b), q = port(b, a);
                var prog = k.ez(k.seg(t, f[4], f[5]));
                if (t < f[4]) return;
                k.link(svg, {
                    x1: p.x, y1: p.y, x2: q.x, y2: q.y, head: 9,
                    tone: f[3], w: 2.8, op: 0.92, t: prog, ring: f[3], ringR: 7
                });
                var vertical = Math.abs(q.x - p.x) < Math.abs(q.y - p.y);
                var side = a.cx > 100 ? -1 : 1;
                k.text(svg, {
                    x: vertical ? p.x + side * k.u(14) : (p.x + q.x) / 2,
                    y: vertical ? p.y + 0.65 * (q.y - p.y) : p.y - k.u(14),
                    anchor: vertical ? (side > 0 ? 'start' : 'end') : 'middle',
                    text: f[2], size: 9, bold: true, tone: f[3], plate: true, wrap: 110
                });
            });

            notes.forEach(function (nt) {
                k.text(svg, {
                    x: nt.x, y: nt.y, text: nt.text, size: nt.size,
                    bold: nt.bold, dim: nt.dim, plate: true, wrap: 170
                });
            });
        }
    });
})();