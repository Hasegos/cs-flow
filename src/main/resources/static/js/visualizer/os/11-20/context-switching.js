/**
 * 컨텍스트 스위칭 — 2.5D 시각화
 *
 * CPU 와 PCB 사이의 저장·복원을 그리고, 전환 비용과 프로세스·스레드 비교는 별도 단계로 보여준다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var REGS = ['PC', 'SP', 'R0'];

    var VAL = {
        A: [0x4010, 0x7ff0, 5],
        B: [0x8200, 0x6ff0, 9]
    };

    var TONE = { A: 'accent', B: 'ok' };

    var SLICES = [
        { q: 2, useful: 22 },
        { q: 5, useful: 28 },
        { q: 10, useful: 30 }
    ];

    var ITEMS = [
        { name: '실행 상태 저장 · 복원', proc: true, thr: true },
        { name: '커널이 CPU 를 넘김', proc: true, thr: true },
        { name: '주소 공간 전환', proc: true, thr: false },
        { name: 'TLB 비우기 · 구분', proc: true, thr: false }
    ];

    var GOALS = [
        '전환할 때 무엇을 저장하고 복원하는지',
        '시간 조각이 짧으면 전환 비용이 왜 커지는지',
        '프로세스 전환이 스레드 전환보다 무거운 이유'
    ];

    var STEPS = [
        {
            key: 'runA', name: 'A 실행', kind: '원리', goal: 0,
            title: '프로세스 A 가 실행 중',
            body: 'CPU 레지스터에 A 의 실행 상태(<code>PC 0x4010</code>, <code>SP 0x7ff0</code>, '
                + '<code>R0 5</code>)가 '
                + '들어 있습니다. B 는 이전에 멈춘 상태가 PCB 에 저장돼 있습니다(값은 예시).',
            cpu: 'A', saved: false,
            hud: [
                ['실행 중', 'A', ''],
                ['CPU 의 PC', '0x4010', ''],
                ['대기', 'B (PCB 에 저장됨)', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: 'CPU 는 한 번에 한 작업만 실행합니다. 번갈아 실행하려면 멈추는 작업의 상태를 어딘가 적어 둬야 합니다.'
            }
        },
        {
            key: 'irq', name: '타이머 인터럽트', kind: '원리', goal: 0,
            title: '커널이 끼어듭니다',
            body: '타이머 인터럽트 — 할당된 시간이 끝났거나 A 가 입출력을 기다리게 되면 커널이 개입해 다른 프로세스로 '
                + '바꿀 준비를 합니다.',
            cpu: 'A', saved: false, kernel: true,
            hud: [
                ['실행 중', 'A (멈추는 중)', 'warn'],
                ['개입', '커널', ''],
                ['사용자 작업', '멈춤', 'bad']
            ],
            deltas: [
                ['~', 'A: 실행 → 인터럽트'],
                ['-', '이 사이 사용자 작업은 실행되지 못함']
            ]
        },
        {
            key: 'save', name: '저장', kind: '원리', goal: 0,
            title: 'CPU 레지스터를 A 의 PCB 에 저장',
            body: '커널이 CPU 레지스터의 현재 값을 A 의 PCB 에 저장합니다. 나중에 <code>PC 0x4010</code> 부터 이어서 '
                + '실행할 수 있어야 하기 때문입니다.',
            cpu: 'A', saved: true, kernel: true, link: 'save',
            hud: [
                ['PCB A', '저장됨', 'good'],
                ['저장한 PC', '0x4010', ''],
                ['CPU', '아직 A 의 값', '']
            ],
            deltas: [
                ['+', 'PCB A ← PC · SP · R0']
            ]
        },
        {
            key: 'restore', name: '복원', kind: '원리', goal: 0,
            title: 'B 의 PCB 에서 레지스터 복원',
            body: '다음에 실행할 B 의 PCB 에서 저장된 값을 꺼내 CPU 레지스터에 채웁니다. <code>PC</code> 가 '
                + '<code>0x8200</code> 으로 바뀝니다.',
            cpu: 'B', saved: true, kernel: true, link: 'restore',
            hud: [
                ['CPU 의 PC', '0x4010 → 0x8200', 'good'],
                ['복원', 'B 의 PCB', ''],
                ['실행 준비', 'B', '']
            ],
            deltas: [
                ['~', 'PC: 0x4010 → 0x8200'],
                ['~', 'R0: 5 → 9']
            ]
        },
        {
            key: 'runB', name: 'B 재개', kind: '원리', goal: 0,
            title: 'B 가 멈췄던 곳부터 이어서',
            body: 'B 가 멈췄던 지점(<code>PC 0x8200</code>)부터 이어서 실행합니다. A 도 나중에 PCB 의 값으로 같은 방식으로 '
                + '이어집니다.',
            cpu: 'B', saved: true,
            hud: [
                ['실행 중', 'B', 'good'],
                ['PCB A', '다음 차례를 기다림', ''],
                ['이 과정', '컨텍스트 스위칭', '']
            ],
            deltas: [
                ['+', 'B 실행 재개 (0x8200)']
            ]
        },
        {
            key: 'cost', name: '전환 비용', kind: '트레이드오프', goal: 1,
            title: '시간 조각이 짧으면 전환 비율이 커집니다',
            body: '전환 한 번에 시간 <code>1</code> 이 들고 그동안 사용자 작업이 멈춘다고 가정합니다(설명용 값). '
                + '시간 33 동안 사용자 작업 시간은 조각 2 에서 <code>22</code>(66.7%), 조각 5 에서 <code>28</code>'
                + '(84.8%), 조각 10 에서 <code>30</code>(90.9%) 입니다.',
            cpu: 'B', saved: true, mode: 'cost',
            hud: [
                ['조각 2', '66.7%', 'bad'],
                ['조각 5', '84.8%', 'warn'],
                ['조각 10', '90.9%', 'good']
            ],
            deltas: [
                ['~', '조각 2 → 10: 사용자 작업 66.7% → 90.9%']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '조각이 길면 비용은 줄지만 다른 작업이 기다리는 시간이 늘어 응답이 느려집니다.'
            }
        },
        {
            key: 'thread', name: '프로세스 vs 스레드', kind: '트레이드오프', goal: 2,
            title: '프로세스 전환이 더 무겁습니다',
            body: '다른 프로세스로 바꾸면 <code>페이지 테이블</code> 을 바꿔야 하고, 주소 공간이 바뀌어 이전 주소 변환 결과가 '
                + '맞지 않으니 TLB 도 비우거나 구분해야 합니다. 같은 프로세스의 스레드는 주소 공간을 공유해 필요 없습니다.',
            cpu: 'B', saved: true, mode: 'cmp',
            hud: [
                ['프로세스 전환', '할 일 4개', 'bad'],
                ['스레드 전환', '할 일 2개', 'good'],
                ['차이', '주소 공간 · TLB', '']
            ],
            deltas: [
                ['-', '프로세스: 주소 공간 전환 + TLB'],
                ['+', '스레드: 레지스터 저장 · 복원만']
            ]
        },
        {
            key: 'summary', name: '정리', kind: '원리', goal: 2,
            title: '저장하고 복원하는 일',
            body: '컨텍스트 스위칭은 실행 중이던 작업의 상태를 PCB(스레드는 보통 TCB)에 저장하고 다음 작업의 상태를 '
                + '복원하는 일입니다. 이 사이에는 사용자 작업이 실행되지 못해서, 자주 할수록 손해이고 스레드 전환이 '
                + '보통 더 가볍습니다.',
            cpu: 'B', saved: true, mode: 'cmp',
            hud: [
                ['저장 · 복원', 'PCB ↔ CPU', ''],
                ['전환 중', '사용자 작업 멈춤', 'warn'],
                ['더 가벼운 쪽', '스레드', 'good']
            ],
            deltas: [
                ['+', '전환 = 저장 + 복원'],
                ['-', '전환 중에는 일을 못 함']
            ],
            wide: true
        }
    ];

    /**
     * 십육진수 글자. 레지스터 값을 보기 좋게 적는다.
     *
     * @param i 레지스터 번호 (0 PC, 1 SP, 2 R0)
     * @param v 값
     * @returns 글자
     */
    function show(i, v) {
        return REGS[i] + '  ' + (i < 2 ? '0x' + v.toString(16) : v);
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '컨텍스트 스위칭',
        pad: 16,
        aspect: 1.62,
        readable: true,
        view: '-320 -266 640 532',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '프로세스 A · 공통으로 필요한 일' },
            { tone: 'ok', text: '프로세스 B · 사용자 작업 시간' },
            { tone: 'warn', text: '커널이 개입' },
            { tone: 'bad', text: '전환 시간 · 프로세스만 필요한 일' }
        ],

        /**
         * CPU 와 PCB 의 저장·복원 경로, 시간 조각별 비용, 전환 비교를 각 단계에서 읽을 크기로 그린다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, x, y, vals, tone;
            if (step.mode === 'cost') {
                k.text(svg, { x: 0, y: -224, text: '전환 비용 1 · 총 시간 33', size: 10, bold: true });
                for (i = 0; i < SLICES.length; i++) {
                    y = -134 + i * 148;
                    var useful = SLICES[i].useful, w = useful / 33 * 480;
                    k.text(svg, {
                        x: -240, y: y - 44, text: '시간 조각 ' + SLICES[i].q,
                        size: 10, anchor: 'start', bold: true
                    });
                    k.cell(svg, {
                        x: -240, y: y - 12, w: w, h: 34, r: 4, tone: 'ok', state: 'done'
                    });
                    k.cell(svg, {
                        x: -240 + w, y: y - 12, w: 480 - w, h: 34, r: 4, tone: 'bad', state: 'done'
                    });
                    k.text(svg, {
                        x: 0, y: y + 62, text: '사용자 작업 ' + (useful / 33 * 100).toFixed(1) + '%',
                        size: 9.5
                    });
                }
                return;
            }
            if (step.mode === 'cmp') {
                k.text(svg, { x: 60, y: -224, text: '프로세스', size: 10, bold: true, tone: 'bad' });
                k.text(svg, { x: 225, y: -224, text: '스레드', size: 10, bold: true, tone: 'ok' });
                var labels = ['상태 저장·복원', '커널 개입', '주소 공간 전환', 'TLB 구분·비우기'];
                for (i = 0; i < ITEMS.length; i++) {
                    y = -150 + i * 90;
                    k.text(svg, { x: -285, y: y, text: labels[i], size: 9.5, anchor: 'start' });
                    k.text(svg, { x: 60, y: y, text: '필요', size: 10, bold: true, tone: 'bad' });
                    k.text(svg, {
                        x: 225, y: y, text: ITEMS[i].thr ? '필요' : '공유',
                        size: 10, bold: true, tone: 'ok'
                    });
                }
                k.text(svg, {
                    x: 0, y: 200, text: '같은 프로세스의 스레드는 주소 공간을 공유합니다',
                    size: 9, wrap: 560, plate: true
                });
                return;
            }
            k.text(svg, {
                x: 0, y: -232, text: step.kernel ? '커널 개입 · 사용자 작업 멈춤' : step.cpu + ' 실행 중',
                size: 10, bold: true, tone: step.kernel ? 'bad' : TONE[step.cpu]
            });
            if (step.key === 'irq') {
                k.fx(svg, { kind: 'burst', cx: 0, cy: -150, r: 72, tone: 'bad' });
            }
            var names = ['CPU', 'PCB A', 'PCB B'];
            for (i = 0; i < 3; i++) {
                x = i === 0 ? 0 : (i === 1 ? -185 : 185);
                y = i === 0 ? -150 : -30;
                vals = i === 0 ? VAL[step.cpu] : (i === 1 ? (step.saved ? VAL.A : null) : VAL.B);
                tone = i === 1 ? TONE.A : (i === 2 ? TONE.B : TONE[step.cpu]);
                if ((i === 1 && step.link === 'save') || (i === 2 && step.link === 'restore')) {
                    var saving = step.link === 'save';
                    k.link(svg, {
                        x1: saving ? -90 : x, y1: saving ? -120 : -75,
                        x2: saving ? x : 90, y2: saving ? -75 : -120,
                        tone: tone, t: k.ez(t), ring: tone, op: 0.8
                    });
                }
                k.box(svg, {
                    cx: x, cy: y, hw: i === 0 ? 104 : 90, hh: 35, body: 38,
                    tone: tone, state: i === 0 ? 'now' : 'done'
                });
                k.text(svg, { x: x, y: y, text: names[i], size: 10, bold: true });
                for (var r = 0; r < 3; r++) {
                    k.text(svg, {
                        x: x, y: y + (i === 0 ? 110 : 114) + r * 34,
                        text: vals ? show(r, vals[r]) : REGS[r] + ' —',
                        size: 9, bold: !!vals, plate: true
                    });
                }
            }
            if (step.link) {
                k.text(svg, {
                    x: 0, y: 215,
                    text: step.link === 'save' ? 'CPU → PCB A 에 저장' : 'PCB B → CPU 로 복원',
                    size: 9.5, bold: true, tone: 'accent'
                });
            }
        }
    });
})();