/**
 * 명령어 사이클 — 2.5D 시각화
 *
 * 인출 · 해독 · 실행 블록을 삼각형으로 놓아 한 바퀴가 눈에 보이게 하고, 명령어 하나를 그 위로 돌린다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var PHASES = [
        { key: 'fetch',  name: '인출', note: '명령어를 가져온다',
            tone: 'accent', icon: 'file', cx: -168, cy: -66, hw: 66, hh: 32, body: 44 },
        { key: 'decode', name: '해독', note: '무엇을 할지 가른다',
            tone: 'warn',   icon: 'chip', cx: 168,  cy: -66, hw: 66, hh: 32, body: 44 },
        { key: 'exec',   name: '실행', note: '계산하거나 읽고 쓴다',
            tone: 'ok',     icon: 'bolt', cx: 0,    cy: 128, hw: 66, hh: 32, body: 44 }
    ];

    var EDGES = [
        { x1: -80, y1: -38, x2: 78,   y2: -38 },
        { x1: 150, y1: 20,  x2: 30,   y2: 76 },
        { x1: -30, y1: 76,  x2: -150, y2: 20 }
    ];

    var REGS = ['PC', 'MAR', 'MDR', 'IR', 'ACC'];

    var CELLS = [
        { addr: '0x00', val: 'LOAD  [0x05]',  tone: 'warn' },
        { addr: '0x01', val: 'ADD   [0x06]',  tone: 'warn' },
        { addr: '0x02', val: 'STORE [0x07]',  tone: 'warn' },
        { addr: '0x03', val: 'HALT',          tone: 'warn' },
        { addr: '0x05', val: '10',            tone: 'ok' },
        { addr: '0x06', val: '20',            tone: 'ok' },
        { addr: '0x07', val: '?',             tone: 'ok' }
    ];

    var GOALS = [
        '인출 → 해독 → 실행이 끝없이 반복된다는 것',
        'PC · MAR · MDR · IR 이 인출에서 하는 일',
        'CU 가 명령어를 가르는 해독 단계',
        '실행이 끝난 뒤 다음 사이클로 넘어가는 지점'
    ];

    var STEPS = [
        {
            key: 'cycle', name: '사이클', kind: '원리', goal: 0,
            title: '명령어 하나를 처리하는 세 단계',
            body: 'CPU 는 인출 → 해독 → 실행을 끊임없이 반복합니다. 이 반복이 프로그램이 실행된다는 말의 '
                + '실제 내용입니다.',
            at: null, edge: null, cell: -1,
            regs: { PC: '0x00', MAR: '—', MDR: '—', IR: '—', ACC: '—' },
            hud: [
                ['지금 단계', '시작 전', ''],
                ['IR', '—', ''],
                ['끝낸 명령어', '0 개', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '세 단계라는 구분은 설명을 위한 것입니다. 교재에 따라 피연산자 인출과 결과 저장을 '
                    + '떼어 네다섯 단계로 나누기도 합니다.'
            },
            value: 0
        },
        {
            key: 'fetch-addr', name: '주소', kind: '원리', goal: 1,
            title: 'PC 의 주소를 메모리에 보냅니다',
            body: 'PC 가 가리키는 주소 <code>0x00</code> 이 MAR 로 옮겨 가고, 주소 버스를 타고 메모리에 '
                + '전해집니다. 메모리에 접근하는 모든 길은 MAR 에서 시작합니다.',
            at: 'fetch', edge: null, cell: 0, dir: 'out', reg: 1, carry: '0x00',
            regs: { PC: '0x00', MAR: '0x00', MDR: '—', IR: '—', ACC: '—' },
            hud: [
                ['지금 단계', '인출', 'good'],
                ['IR', '—', ''],
                ['끝낸 명령어', '0 개', '']
            ],
            deltas: [
                ['~', 'MAR: — → 0x00']
            ],
            value: 0
        },
        {
            key: 'fetch-get', name: '명령어', kind: '원리', goal: 1,
            title: '명령어를 받아 IR 에 담습니다',
            body: '메모리 <code>0x00</code> 칸의 <code>LOAD [0x05]</code> 가 MDR 을 거쳐 IR 로 들어옵니다. '
                + '명령어를 읽는 즉시 PC 는 다음 명령어를 가리킵니다.',
            at: 'fetch', edge: null, cell: 0, dir: 'in', reg: 2, carry: 'LOAD',
            regs: { PC: '0x01', MAR: '0x00', MDR: 'LOAD', IR: 'LOAD', ACC: '—' },
            hud: [
                ['지금 단계', '인출', 'good'],
                ['IR', 'LOAD', 'good'],
                ['끝낸 명령어', '0 개', '']
            ],
            deltas: [
                ['~', 'PC: 0x00 → 0x01'],
                ['~', 'IR: — → LOAD']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: 'PC 가 1 씩 늘어나는 것은 명령어 하나가 주소 한 칸을 쓰는 단순 모델이라서입니다. '
                    + '실제로는 방금 읽은 명령어의 길이만큼 늘어납니다.'
            },
            value: 0
        },
        {
            key: 'decode', name: '해독', kind: '원리', goal: 2,
            title: 'CU 가 명령어를 가릅니다',
            body: '제어 장치가 IR 의 값에서 연산 코드 <code>LOAD</code> 와 피연산자 주소 <code>0x05</code> 를 '
                + '가릅니다. 무엇을 할지가 여기서 정해집니다.',
            at: 'decode', edge: 0, cell: 0,
            regs: { PC: '0x01', MAR: '0x00', MDR: 'LOAD', IR: 'LOAD', ACC: '—' },
            hud: [
                ['지금 단계', '해독', 'good'],
                ['IR', 'LOAD', 'good'],
                ['끝낸 명령어', '0 개', '']
            ],
            deltas: [
                ['+', '연산 코드와 피연산자 주소를 나눴습니다']
            ],
            value: 0
        },
        {
            key: 'execute', name: '실행', kind: '원리', goal: 3,
            title: '피연산자를 읽어 ACC 에 넣습니다',
            body: '피연산자 주소 <code>0x05</code> 를 MAR 에 싣고, 그 칸의 값 <code>10</code> 을 MDR 로 받아 '
                + 'ACC 에 넣습니다. 명령어 하나가 끝났습니다.',
            at: 'exec', edge: 1, cell: 4, dir: 'in', reg: 2, carry: '10',
            regs: { PC: '0x01', MAR: '0x05', MDR: '10', IR: 'LOAD', ACC: '10' },
            hud: [
                ['지금 단계', '실행', 'good'],
                ['IR', 'LOAD', ''],
                ['끝낸 명령어', '1 개', 'good']
            ],
            deltas: [
                ['~', 'MAR: 0x00 → 0x05'],
                ['~', 'ACC: — → 10']
            ],
            value: 1
        },
        {
            key: 'again', name: '반복', kind: '원리', goal: 3,
            title: '다음 명령어로 돌아갑니다',
            body: 'PC 가 가리키는 <code>0x01</code> 의 <code>ADD [0x06]</code> 도 같은 세 단계를 거치고, '
                + 'ACC 는 <code>30</code> 이 됩니다. 사이클은 <code>HALT</code> 를 만날 때까지 돕니다.',
            at: 'fetch', edge: 2, cell: 5, dir: 'in', reg: 2, carry: '20',
            regs: { PC: '0x02', MAR: '0x06', MDR: '20', IR: 'ADD', ACC: '30' },
            hud: [
                ['지금 단계', '인출로 되돌아감', 'good'],
                ['IR', 'ADD', 'good'],
                ['끝낸 명령어', '2 개', 'good']
            ],
            deltas: [
                ['~', 'ACC: 10 → 30'],
                ['+', '같은 세 단계를 다시 한 바퀴']
            ],
            value: 2
        },
        {
            key: 'interrupt', name: '인터럽트', kind: '정리', goal: 3,
            title: '한 바퀴가 끝나면 확인합니다',
            body: '실행이 끝난 뒤 인터럽트 요청이 있으면 지금 상태를 저장하고 ISR 로 넘어갑니다. '
                + '명령어와 명령어 사이에서 확인하기 때문에, 저장되는 상태는 늘 깔끔합니다.',
            at: 'exec', edge: null, cell: -1, isr: true,
            regs: { PC: '0x02', MAR: '0x06', MDR: '20', IR: 'ADD', ACC: '30' },
            hud: [
                ['지금 단계', '사이클 사이', 'warn'],
                ['IR', 'ADD', ''],
                ['끝낸 명령어', '2 개', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '순차 실행했을 때와 같은 상태를 저장하는 인터럽트를 정밀 인터럽트라고 부릅니다.'
            },
            value: 2
        }
    ];

    /**
     * 레지스터 칸 i 의 왼쪽 x. 다섯 칸을 가운데에 맞춰 늘어놓는다.
     *
     * @param i 레지스터 칸 번호
     * @returns 왼쪽 x
     */
    function regX(i) {
        return -200 + i * 82;
    }

    /**
     * 메모리 칸 하나의 높이. 글자 크기를 따라간다. 폰에서는 글자에 최소 크기가 걸려
     * k.u 보다 커지므로, 글자 폭(textW)으로 잰다.
     *
     * @param k 그리기 도구 묶음(kit)
     * @returns 높이
     */
    function cellH(k) {
        return k.textW('가', 8) * 1.4;
    }

    /**
     * 레지스터 칸의 높이.
     *
     * @param k 그리기 도구 묶음(kit)
     * @returns 높이
     */
    function regH(k) {
        return k.textW('가', 9) * 1.45;
    }

    /**
     * 메모리 칸 i 의 위쪽 y.
     *
     * @param k 그리기 도구 묶음(kit)
     * @param i 메모리 칸 번호
     * @returns 위쪽 y
     */
    function cellY(k, i) {
        return -100 + i * (cellH(k) + 4);
    }

    /**
     * 레지스터 칸과 메모리 칸을 잇는 길. 모든 메모리 접근이 이 길을 지난다.
     *
     * @param k 그리기 도구 묶음(kit)
     * @param regIdx 레지스터 칸 번호
     * @param cellIdx 메모리 칸 번호
     * @param dir out 이면 레지스터에서 메모리로, in 이면 반대로 간다
     * @returns 꺾이는 점 목록 [[x, y], …]
     */
    function railPath(k, regIdx, cellIdx, dir) {
        var x = regX(regIdx) + 36, y = cellY(k, cellIdx) + cellH(k) / 2;
        var top = -134 + regH(k) + 6;
        var pts = [[x, top], [x, top + 6], [232, top + 6], [232, y], [246, y]];
        return dir === 'in' ? pts.slice().reverse() : pts;
    }

    /**
     * 꺾인 길 위에서 0~1 지점의 좌표.
     *
     * @param pts 꺾이는 점 목록 [[x, y], …]
     * @param p 길 전체에서의 비율 0~1
     * @returns 그 자리의 점 { x, y }
     */
    function along(pts, p) {
        var total = 0, i, len;
        for (i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[
            i - 1
        ][0], pts[i][1] - pts[i - 1][1]);
        var d = p * total;
        for (i = 1; i < pts.length; i++) {
            len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
            if (d <= len || i === pts.length - 1) {
                var q = len > 0 ? Math.min(1, d / len) : 1;
                return {
                    x: pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * q,
                    y: pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * q
                };
            }
            d -= len;
        }
        return { x: pts[pts.length - 1][0], y: pts[pts.length - 1][1] };
    }

    /**
     * 길을 타고 가는 값. 둥근 칸 안에 짧은 값만 넣는다.
     *
     * @param svg 그릴 부모 요소
     * @param k 그리기 도구 묶음(kit)
     * @param x 가운데 x
     * @param y 가운데 y
     * @param label 칸 안의 글
     * @param tone 톤
     * @param op 투명도. 없으면 그대로
     * @returns 만든 그룹
     */
    function chip(svg, k, x, y, label, tone, op) {
        var g = k.el('g', op === undefined ? {} : { opacity: op });
        var h = regH(k);
        var w = k.textW(label, 9) + h * 0.9;
        k.cell(g, { x: x - w / 2, y: y - h / 2, w: w, h: h, r: h / 2, tone: tone, state: 'now' });
        k.text(g, { x: x, y: y, text: label, size: 9, bold: true });
        svg.appendChild(g);
        return g;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '명령어 사이클',
        pad: 16,
        aspect: 1.64,
        goals: GOALS,
        steps: STEPS,
        countIndex: 2,
        countUnit: '개',
        legend: [
            { tone: 'accent', text: '인출 — 가져오기' },
            { tone: 'warn', text: '해독 — 명령어' },
            { tone: 'ok', text: '실행 — 데이터' },
            { tone: 'calm', text: '아직 지나지 않은 길' }
        ],

        /**
         * 인출 · 해독 · 실행 삼각형과 레지스터, 메모리 칸을 그린다.
         * 명령어 하나가 현재 단계에서 부품 사이를 오가고, 인터럽트 단계는 ISR 로 빠지는 길을 보인다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var cur = -1;
            PHASES.forEach(function (P, i) {
                if (P.key === step.at) cur = i;
            });

            EDGES.forEach(function (E, i) {
                var on = step.edge === i;
                k.link(svg, {
                    x1: E.x1, y1: E.y1, x2: E.x2, y2: E.y2,
                    tone: on ? 'accent' : 'calm',
                    w: on ? 3 : 1.8, op: on ? 0.92 : 0.3,
                    dash: on ? null : '7 6', arrow: 'end', head: 10,
                    t: on ? k.ez(k.seg(t, 0.1, 0.9)) : null, ring: 'accent', ringR: 5
                });
            });
            k.text(svg, {
                x: -100, y: 62, text: 'PC+1 · 다음 명령어', size: 9, plate: true, minStage: 480,
                bold: step.edge === 2, tone: step.edge === 2 ? 'accent' : null, dim: step.edge !== 2
            });

            REGS.forEach(function (key, i) {
                var hit = step.reg === i || (key === 'IR' && step.at === 'decode');
                var rh = regH(k);
                k.cell(svg, {
                    x: regX(i), y: -134, w: 72, h: rh, r: 5,
                    tone: hit ? 'accent' : 'calm', state: hit ? 'now' : 'done'
                });
                k.text(svg, {
                    x: regX(i) + 36, y: -134 - k.textW('가', 8.5) * 0.75, text: key, size: 8.5,
                    bold: true, dim: !hit
                });
                var registerText = k.text(svg, {
                    x: regX(i) + 36, y: -134 + rh / 2, text: step.regs[key], size: 9, bold: hit
                });
                if (prev && prev.regs[key] !== step.regs[key]) k.mark(registerText, 'label');
            });
            k.text(svg, {
                x: 0, y: -134 - k.textW('가', 8.5) * 2.2, text: 'CPU 안의 레지스터', size: 8.5, dim: true
            });

            PHASES.forEach(function (P, i) {
                var state = cur < 0 ? 'idle' : (i === cur ? 'now' : (i < cur ? 'done' : 'idle'));
                var was = prev && prev.at === P.key;
                var rise = state === 'now' ? 10 * k.back(k.seg(t, 0.15, 0.85))
                    : (was ? 10 * (1 - k.ez(k.seg(t, 0, 0.5))) : 0);
                k.box(svg, {
                    cx: P.cx, cy: P.cy, hw: P.hw, hh: P.hh, body: P.body,
                    tone: P.tone, state: state, rise: rise
                });
                var lit = cur < 0 || state !== 'idle';
                var y = P.cy - rise;
                k.icon(svg, {
                    x: P.cx, y: y - k.u(13), kind: P.icon, size: 14, op: lit ? 0.85 : 0.3
                });
                k.text(svg, {
                    x: P.cx, y: y + k.u(12), text: P.name, size: 12, bold: true, dim: !lit
                });
                k.text(svg, {
                    x: P.cx, y: P.cy + P.hh + P.body + 32,
                    text: P.note, size: 8.5, dim: !lit, plate: true, wrap: 200, minStage: 480
                });
            });

            k.text(svg, {
                x: 246, y: -116, anchor: 'start', text: '메모리 — 명령어와 데이터', size: 8.5, dim: true
            });
            var ch = cellH(k), cpad = k.u(5), cgap = k.u(15), caw = 0, cvw = 0;
            CELLS.forEach(function (C) {
                caw = Math.max(caw, k.textW(C.addr, 8));
                cvw = Math.max(cvw, k.textW(C.val, 8));
            });
            var ccw = cpad * 2 + caw + cgap + cvw;
            CELLS.forEach(function (C, i) {
                var hit = step.cell === i;
                var cy = cellY(k, i);
                k.cell(svg, {
                    x: 246, y: cy, w: ccw, h: ch, r: 4, tone: C.tone, state: hit ? 'now' : 'done'
                });
                k.text(svg, {
                    x: 246 + cpad, y: cy + ch / 2, text: C.addr, size: 8,
                    anchor: 'start', bold: true, dim: !hit
                });
                k.text(svg, {
                    x: 246 + ccw - cpad, y: cy + ch / 2, text: C.val, size: 8, anchor: 'end',
                    bold: hit
                });
            });
            k.line(svg, {
                x1: 246, y1: cellY(k, 4) - 2, x2: 246 + ccw, y2: cellY(k, 4) - 2,
                w: 1, dash: '3 4', op: 0.5
            });

            if (step.cell >= 0 && step.reg !== undefined) {
                var pts = railPath(k, step.reg, step.cell, step.dir);
                var tone = step.dir === 'in' ? 'ok' : 'accent';
                for (var r = 1; r < pts.length; r++) {
                    k.link(svg, {
                        x1: pts[r - 1][0], y1: pts[r - 1][1], x2: pts[r][0], y2: pts[r][1],
                        tone: tone, w: 2.2, op: 0.8,
                        arrow: r === pts.length - 1 ? 'end' : 'none', head: 8
                    });
                }
                var p = k.ez(k.seg(t, 0.08, 0.92));
                var at = along(pts, p);
                chip(svg, k, at.x, at.y, step.carry, tone, 1 - k.ez(k.seg(t, 0.84, 1)));
                if (p > 0.96) {
                    k.fx(svg, { cx: at.x, cy: at.y, r: 14, kind: 'pop', tone: tone });
                }
            }

            if (step.isr) {
                var op = k.ez(k.seg(t, 0.2, 0.9));
                k.link(svg, {
                    x1: 70, y1: 132, x2: 196, y2: 132,
                    tone: 'warn', w: 2.4, op: op * 0.9, dash: '8 5', arrow: 'end', head: 9
                });
                k.text(svg, {
                    x: 136, y: 118, text: 'ISR 로', size: 9.5, bold: true, tone: 'warn', op: op
                });
                k.mark(k.circle(svg, {
                    cx: 70, cy: 132, r: 5, tone: 'warn', w: 1.6, op: op
                }), 'wait');
            }
        }
    });
})();