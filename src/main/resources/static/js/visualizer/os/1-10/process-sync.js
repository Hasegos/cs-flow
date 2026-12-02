/**
 * 프로세스 동기화 — 2.5D 시각화
 *
 * 위 줄의 스레드 셋이 가운데 보호 장치(뮤텍스 · 세마포어)를 거쳐 아래의 공유 자원에 닿는다.
 * 보호 장치가 없을 때의 경쟁 상태, 뮤텍스, 세마포어를 차례로 보여 주고 마지막에 견준다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NODES = {
        T1: { x: -155, y: -165, hw: 48, hh: 22, body: 22, tone: 'accent', name: 'T1' },
        T2: { x: 0, y: -165, hw: 48, hh: 22, body: 22, tone: 'ok', name: 'T2' },
        T3: { x: 155, y: -165, hw: 48, hh: 22, body: 22, tone: 'warn', name: 'T3' },
        GUARD: { x: 0, y: -15, hw: 88, hh: 24, body: 26, tone: 'calm', name: '' },
        MEM: { x: 0, y: 130, hw: 70, hh: 24, body: 26, tone: 'accent', name: '' }
    };

    var GOALS = [
        '락 없이 공유 변수를 갱신하면 갱신이 사라진다는 것',
        '뮤텍스가 임계 구역을 한 스레드에만 허용하는 방식',
        '세마포어가 동시 접근 수를 N 개로 제한하는 방식',
        '상황에 따라 동기화 도구를 고르는 기준'
    ];

    var STEPS = [
        {
            key: 'init', name: '공유 변수', kind: '원리', goal: 0,
            title: '두 스레드가 counter 를 함께 씁니다',
            body: '같은 프로세스의 두 스레드는 Heap 과 Data 영역을 공유합니다. 둘이 같은 변수 <code>counter</code> 에 '
                + '<code>counter++</code> 를 하면, 이 한 줄은 읽기 → 더하기 → 쓰기 세 동작이라 사이에 끼어들 틈이 있습니다.',
            now: ['MEM'], guard: null, t3: false, thr: ['READY', 'READY', ''], counter: 0,
            memName: 'counter', memInfo: 'counter = 0', flows: [],
            hud: [
                ['counter', '0', ''],
                ['보호 장치', '없음', 'warn'],
                ['스레드', '2 개', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '<code>counter++</code> 는 하나의 동작처럼 보여도 CPU 에서는 세 동작입니다.'
            },
            wide: true
        },
        {
            key: 'race-read', name: '둘 다 R=0', kind: '함정', goal: 0,
            title: '같은 값 0 을 둘 다 읽습니다',
            body: 'T1 이 counter 를 읽어 레지스터에 <code>R=0</code> 을 두었을 때 타임 퀀텀이 끝나 T2 로 전환됩니다. T1 은 '
                + 'TCB 에 R=0 을 저장해 둔 채 멈추고, T2 도 아직 쓰기 전의 counter 를 읽어 <code>R=0</code> 을 얻습니다.',
            now: ['T1', 'T2'], guard: null, t3: false,
            thr: ['READY · TCB 에 R=0', 'RUNNING · R=0', ''],
            counter: 0, memName: 'counter', memInfo: 'counter = 0',
            flows: [
                ['MEM', 'T1', '읽기 0', 'accent', 0, 0.42],
                ['MEM', 'T2', '읽기 0', 'ok', 0.5, 0.95]
            ],
            hud: [
                ['counter', '0', ''],
                ['T1 의 R', '0', 'warn'],
                ['T2 의 R', '0', 'warn']
            ],
            deltas: [
                ['~', 'T1: 읽기 후 컨텍스트 스위치'],
                ['!', 'T2 도 R=0']
            ]
        },
        {
            key: 'race-lost', name: '갱신 분실', kind: '함정', goal: 0,
            title: '둘이 더했는데 counter 는 1',
            body: 'T2 가 <code>R+1 = 1</code> 을 쓰고, 재개된 T1 도 저장해 둔 R=0 으로 <code>1</code> 을 씁니다. '
                + 'T2 의 쓰기가 덮어써져 두 번 더했는데 한 번만 반영됩니다. 갱신 분실(Lost Update)입니다.',
            now: ['MEM'], guard: null, t3: false, lost: true,
            thr: ['RUNNING · R=0', 'READY · 쓰기 끝', ''],
            counter: 1, memName: 'counter', memInfo: 'counter = 1  (기대 2)',
            flows: [
                ['T2', 'MEM', '쓰기 1', 'ok', 0, 0.45],
                ['T1', 'MEM', '쓰기 1', 'accent', 0.5, 0.95]
            ],
            hud: [
                ['counter', '1', 'bad'],
                ['기대값', '2', ''],
                ['결과', '갱신 분실', 'bad']
            ],
            deltas: [
                ['-', 'T2 의 쓰기가 T1 의 쓰기로 덮어써짐'],
                ['~', '실행 순서에 따라 결과가 달라진다']
            ],
            callout: {
                kind: 'warn',
                title: '경쟁 상태',
                body: '결과가 스레드 실행 순서에 따라 달라지는 버그입니다. 재현이 어려워 찾기 힘듭니다.'
            }
        },
        {
            key: 'mutex-lock', name: '뮤텍스 lock', kind: '원리', goal: 1,
            title: '뮤텍스를 잡은 쪽만 들어갑니다',
            body: 'T1 이 <code>mutex.lock()</code> 으로 잠금을 얻어 임계 구역에 들어갑니다. T2 도 lock 을 부르지만 이미 '
                + 'LOCKED 라 <code>Blocked</code> 로 잠들어 기다립니다. 한 번에 하나만 들어가는 상호 배제입니다.',
            now: ['GUARD', 'T1', 'T2'], guard: 'Mutex', t3: false,
            thr: ['RUNNING · 임계 구역', 'BLOCKED · lock 대기', ''],
            counter: 0, memName: 'counter', memInfo: 'counter = 0', guardInfo: 'LOCKED · 소유 T1',
            flows: [
                ['T1', 'GUARD', 'lock() 성공', 'ok', 0, 0.5],
                ['T2', 'GUARD', 'lock() 대기', 'bad', 0.5, 0.95]
            ],
            hud: [
                ['뮤텍스', 'LOCKED (T1)', 'warn'],
                ['T1', 'RUNNING', 'good'],
                ['T2', 'BLOCKED', 'bad']
            ],
            deltas: [
                ['+', 'T1 이 임계 구역 진입'],
                ['-', 'T2 는 lock 에서 대기']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '락을 잡은 스레드만 풀 수 있고, 한 번에 하나만 들어갑니다. 임계 구역은 짧을수록 좋습니다.'
            }
        },
        {
            key: 'mutex-done', name: '뮤텍스 unlock', kind: '원리', goal: 1,
            title: '차례대로 안전하게 더합니다',
            body: 'T1 이 임계 구역에서 <code>counter = 1</code> 로 만든 뒤 <code>unlock()</code> 하면, 기다리던 T2 '
                + '가 깨어나 잠금을 얻고 <code>counter = 2</code> 로 만듭니다. 읽기 · 더하기 · 쓰기가 끊기지 않아 기대값과 같습니다.',
            now: ['MEM', 'T2'], guard: 'Mutex', t3: false, ok: true,
            thr: ['READY · 완료', 'RUNNING · counter++', ''],
            counter: 2, memName: 'counter', memInfo: 'counter = 2  (기대 2)',
            guardInfo: 'LOCKED · 소유 T2',
            flows: [['T1', 'GUARD', 'unlock()', 'ok', 0, 0.35], [
                'GUARD', 'T2', 'T2 깨어남', 'ok', 0.4, 0.7
            ],
                ['GUARD', 'MEM', 'counter = 2', 'ok', 0.72, 0.97]],
            hud: [
                ['counter', '2', 'good'],
                ['기대값', '2', ''],
                ['결과', '정상', 'good']
            ],
            deltas: [
                ['+', '갱신 분실 없음'],
                ['~', 'T2 가 잠금을 이어받아 진입']
            ]
        },
        {
            key: 'sem-wait', name: '세마포어 wait', kind: '원리', goal: 2,
            title: '자리가 둘인 세마포어',
            body: '카운터 <code>S = 2</code> 인 세마포어는 동시에 두 스레드까지 받습니다. T1 · T2 가 <code>wait</code> 로 '
                + 'S 를 줄이며 들어가고, S 가 0 이 되자 T3 는 <code>Blocked</code> 되어 기다립니다.',
            now: ['GUARD', 'T1', 'T2'], guard: 'Semaphore', t3: true,
            thr: ['RUNNING · 사용 중', 'RUNNING · 사용 중', 'BLOCKED · wait 대기'],
            counter: 0, memName: '공유 자원', memInfo: '사용 중: T1 · T2', guardInfo: 'S = 0  (처음 2)',
            flows: [['T1', 'GUARD', 'wait → S=1', 'accent', 0, 0.3], [
                'T2', 'GUARD', 'wait → S=0', 'ok', 0.33, 0.62
            ],
                ['T3', 'GUARD', 'wait → 대기', 'bad', 0.66, 0.95]],
            hud: [
                ['S', '0', 'warn'],
                ['사용 중', '2 개', ''],
                ['대기', 'T3', 'bad']
            ],
            deltas: [
                ['~', 'S: 2 → 1 → 0'],
                ['-', 'T3 는 자리가 없어 대기']
            ]
        },
        {
            key: 'sem-signal', name: '세마포어 signal', kind: '원리', goal: 2,
            title: '반납하면 기다리던 쪽이 들어갑니다',
            body: 'T1 이 일을 마치고 <code>signal</code> 로 S 를 올리면 대기하던 T3 가 깨어나 자리를 이어받습니다. '
                + '동시에 쓰는 스레드는 늘 2 개를 넘지 않습니다.',
            now: ['T3', 'MEM'], guard: 'Semaphore', t3: true,
            thr: ['READY · 반납 완료', 'RUNNING · 사용 중', 'RUNNING · 사용 중'],
            counter: 0, memName: '공유 자원', memInfo: '사용 중: T2 · T3', guardInfo: 'S = 0',
            flows: [
                ['T1', 'GUARD', 'signal → S=1', 'accent', 0, 0.4],
                ['GUARD', 'T3', 'T3 진입 → S=0', 'ok', 0.45, 0.95]
            ],
            hud: [
                ['S', '0', ''],
                ['사용 중', '2 개', 'good'],
                ['대기', '없음', 'good']
            ],
            deltas: [
                ['+', 'T1 반납 → T3 진입'],
                ['~', '동시 접근 수 2 유지']
            ]
        },
        {
            key: 'summary', name: '정리', kind: '트레이드오프', goal: 3,
            title: '허용 인원에 맞는 도구를 고릅니다',
            body: '한 명만 들어가야 하면 <code>뮤텍스</code>, 정해진 N 명까지 허용하려면 <code>세마포어</code>(N=1 이면 뮤텍스와 '
                + '같은 효과)를 씁니다. 모두 끝나면 S 가 처음 값 2 로 돌아옵니다. 보호 장치가 없으면 경쟁 상태가 생깁니다.',
            now: [], guard: 'Semaphore', t3: true, thr: ['READY', 'READY', 'READY'], counter: 0,
            memName: '공유 자원', memInfo: '사용 중: 없음', guardInfo: 'S = 2 로 복원', flows: [],
            hud: [
                ['뮤텍스', '1 명 허용', ''],
                ['세마포어', 'N 명 허용', ''],
                ['없을 때', '경쟁 상태', 'bad']
            ],
            deltas: [
                ['~', '뮤텍스 = 허용 1 인 세마포어'],
                ['+', '임계 구역은 짧게 유지']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '락 순서를 잘못 잡으면 교착 상태가 됩니다. 락은 필요한 만큼만, 같은 순서로 잡으세요.'
            },
            wide: true
        }
    ];

    var FLOW_SIZE = 10;

    /**
     * 블록 a 에서 b 쪽으로 선이 나가는 자리. 아래로 나가는 선은 옆면 두께만큼 더 내린다.
     *
     * @param a 선이 나가는 노드
     * @param b 선이 향하는 노드
     * @returns 접점 { x, y }
     */
    function port(a, b) {
        var dx = b.x - a.x, dy = b.y - a.y;
        var s = 1.14 / (Math.abs(dx) / a.hw + Math.abs(dy) / a.hh);
        return { x: a.x + dx * s, y: a.y + dy * s + (dy > 0 ? a.body : 0) };
    }

    /**
     * 선 옆에 붙일 라벨의 중심. 라벨 상자가 선에 닿지 않도록 선의 바깥쪽(왼쪽 선은 왼쪽, 나머지는 오른쪽)으로 민다.
     *
     * @param k 그리기 도구
     * @param p 선 시작점
     * @param q 선 끝점
     * @param str 라벨 글자
     * @param size 글자 크기(화면 px)
     * @param at 선 위 위치(0 = 시작점, 1 = 끝점)
     * @returns 라벨 중심 { x, y }
     */
    function labelPos(k, p, q, str, size, at) {
        var dx = q.x - p.x, dy = q.y - p.y;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        var mx = p.x + dx * at, my = p.y + dy * at;
        var nx = -dy / len, ny = dx / len;
        if ((mx < -20) !== (nx < 0)) {
            nx = -nx;
            ny = -ny;
        }
        var d = Math.abs(nx) * k.textW(str, size) / 2 + Math.abs(ny) * k.u(size * 1.55) * 0.75
            + k.u(6);
        return { x: mx + nx * d, y: my + ny * d };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '프로세스 동기화',
        pad: 16,
        aspect: 1.2,
        minW: 440,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: 'T1' },
            { tone: 'ok', text: 'T2' },
            { tone: 'warn', text: 'T3' },
            { tone: 'calm', text: '뮤텍스 · 세마포어' }
        ],

        /**
         * 위 줄의 스레드, 가운데 보호 장치, 아래 공유 자원을 블록으로 놓고 스레드가 지나는 길을 화살표로 그린다.
         * 보호 장치는 단계에 따라 뮤텍스나 세마포어로 이름이 바뀌고, 막힌 스레드는 대기 표시가 붙는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var at = STEPS.indexOf(step);
            var keys = ['T1', 'T2'];
            if (step.t3) keys.push('T3');
            if (step.guard) keys.push('GUARD');
            keys.push('MEM');

            step.flows.forEach(function (f) {
                if (t < f[4]) return;
                var a = NODES[f[0]], b = NODES[f[1]];
                var p = port(a, b), q = port(b, a);
                var prog = k.ez(k.seg(t, f[4], f[5]));
                k.link(svg, {
                    x1: p.x, y1: p.y, x2: q.x, y2: q.y, head: 9, tone: f[3], w: 2.8, op: 0.92,
                    t: prog, ring: f[3], ringR: 7
                });
                var near = a.x === b.x ? 0.2 : 0.28;
                var pos = f[0].charAt(0) === 'T' ? near : (f[1].charAt(0) === 'T' ? 1 - near : 0.5);
                var lp = labelPos(k, p, q, f[2], FLOW_SIZE, pos);
                k.mark(k.text(svg, {
                    x: lp.x, y: lp.y, text: f[2], size: FLOW_SIZE, bold: true, tone: f[3],
                    plate: true
                }), 'label');
            });

            keys.forEach(function (key) {
                var n = NODES[key];
                var now = step.now.indexOf(key) >= 0;
                var seen = key === 'T1' || key === 'T2' || key === 'MEM' || at >= 3;
                var state = now ? 'now' : (seen ? 'done' : 'idle');
                var tone = n.tone;
                if (key === 'MEM') tone = step.lost ? 'bad' : (step.ok ? 'ok' : 'accent');
                var rise = now ? 8 * k.back(k.seg(t, 0.1, 0.7)) : 0;
                var name = key === 'GUARD' ? step.guard : (key === 'MEM' ? step.memName : n.name);
                k.box(svg, {
                    cx: n.x, cy: n.y, hw: n.hw, hh: n.hh, body: n.body, tone: tone, state: state,
                    rise: rise
                });
                k.text(svg, { x: n.x, y: n.y - rise, text: name, size: 12, bold: true });
                if (key.charAt(0) === 'T') {
                    var info = step.thr[Number(key.charAt(1)) - 1];
                    var parts = info.split(' · ');
                    var infoTone = info.indexOf('BLOCKED') === 0 ? 'bad' : undefined;
                    var infoLabel = k.text(svg, {
                        x: n.x, y: n.y - n.hh - 48 - rise, text: parts[0], size: 9.5, bold: true,
                        tone: infoTone, plate: true
                    });
                    if (parts[1]) {
                        var detail = k.text(svg, {
                            x: n.x, y: n.y - n.hh - 25 - rise, text: parts[1], size: 9.5,
                            tone: infoTone, plate: true
                        });
                        if (!prev || prev.thr[
                            Number(key.charAt(1)) - 1
                        ] !== info) k.mark(detail, 'label');
                    }
                    if (!prev || prev.thr[
                        Number(key.charAt(1))-1
                    ] !== info) k.mark(infoLabel, 'label');
                } else if (key === 'GUARD') {
                    k.text(svg, {
                        x: n.x + n.hw + 14, y: n.y + 22, text: step.guardInfo || '', size: 10.5,
                        bold: true,
                        anchor: 'start', plate: true
                    });
                } else {
                    var memoryLabel = k.text(svg, {
                        x: n.x, y: n.y + n.body + n.hh + k.u(28), text: step.memInfo, size: 11,
                        bold: true,
                        tone: step.lost ? 'bad' : (step.ok ? 'ok' : undefined), plate: true
                    });
                    if (!prev || prev.memInfo !== step.memInfo) k.mark(memoryLabel, 'label');
                }
            });

            if (step.lost) k.fx(svg, {
                kind: 'burst', cx: NODES.MEM.x, cy: NODES.MEM.y, r: 16, tone: 'bad'
            });
            if (step.ok) k.fx(svg, {
                kind: 'pop', cx: NODES.MEM.x, cy: NODES.MEM.y, r: 16, tone: 'ok'
            });
        }
    });
})();