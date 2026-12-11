/**
 * CPU 스케줄링 — 2.5D 시각화
 *
 * 프로세스 네 개를 위에 놓고, FCFS · SJF · RR 이 그것을 CPU 에 올리는 순서를 줄(간트) 세 개로 쌓는다.
 * 줄이 끝나면 오른쪽 결과 블록이 평균 대기 시간을 보여 주고, 마지막에 세 줄을 견준다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var X0 = -315, WIDTH = 630, MIN_GAP = 36;
    var HH = 22, BODY = 8;
    var LANE_Y = [36, 172, 308];
    var PROC_Y = -180;
    var HEAD = HH + 24;
    var TONES = ['accent', 'ok', 'warn', 'calm'];
    var DEFAULTS = { arrival: [0, 1, 2, 3], burst: [6, 3, 4, 2], q: [2] };

    var query = new URLSearchParams(window.location.search);

    /**
     * 주소의 쉼표 목록을 읽는다. 개수나 범위가 틀리면 기본값을 쓴다.
     *
     * @param name 주소 항목 이름
     * @param min 최솟값
     * @param max 최댓값
     * @returns 정수 배열
     */
    function read(name, min, max) {
        var list = (query.get(name) || '').split(',').map(Number);
        var ok = list.length === DEFAULTS[name].length && list.every(function (v) {
            return Number.isInteger(v) && v >= min && v <= max;
        });
        return ok ? list : DEFAULTS[name];
    }

    var arrival = read('arrival', 0, 6), burst = read('burst', 1, 8), Q = read('q', 1, 8)[0];
    var custom = [arrival, burst, Q].join() !== [DEFAULTS.arrival, DEFAULTS.burst, 2].join();

    var PROCS = TONES.map(function (tone, i) {
        return { id: 'P' + (i + 1), arrival: arrival[i], burst: burst[i], tone: tone };
    });

    /**
     * 한 규칙으로 CPU 를 나눠 준 조각을 구한다.
     *
     * @param kind 'fcfs' · 'sjf' · 'rr'
     * @returns [프로세스 번호, 시작, 끝] 배열
     */
    function schedule(kind) {
        var left = burst.slice(), queue = [], seen = [], slots = [], t = 0;
        var order = [0, 1, 2, 3].sort(function (a, b) {
            return arrival[a] - arrival[b];
        });

        /**
         * 지금까지 도착한 프로세스를 대기 줄에 넣는다.
         */
        function admit() {
            order.forEach(function (i) {
                if (!seen[i] && arrival[i] <= t) {
                    seen[i] = true;
                    queue.push(i);
                }
            });
        }

        /**
         * 남은 일이 있는지 본다.
         *
         * @returns 있으면 true
         */
        function busy() {
            return left.some(function (v) {
                return v > 0;
            });
        }

        admit();
        while (busy()) {
            if (!queue.length) {
                t++;
                admit();
                continue;
            }
            var at = 0;
            for (var j = 1; kind === 'sjf' && j < queue.length; j++) {
                if (left[queue[j]] < left[queue[at]]) at = j;
            }
            var i = queue.splice(at, 1)[0];
            var run = kind === 'rr' ? Math.min(Q, left[i]) : left[i];
            slots.push([i, t, t + run]);
            t += run;
            left[i] -= run;
            admit();
            if (left[i] > 0) queue.push(i);
        }
        return slots;
    }

    var LANES = [
        { name: 'FCFS', slots: schedule('fcfs') },
        { name: 'SJF', slots: schedule('sjf') },
        { name: 'RR (q=' + Q + ')', slots: schedule('rr') }
    ];

    var END = LANES[0].slots[LANES[0].slots.length - 1][2];
    var UNIT = WIDTH / END;

    var GOALS = [
        'FCFS는 먼저 온 긴 일 때문에 뒤가 오래 기다린다는 것',
        'SJF가 평균 대기를 가장 짧게 만드는 이유',
        'RR이 응답은 고르지만 평균 대기는 늘어나는 이유',
        '알고리즘마다 평균 대기 시간이 달라진다는 것'
    ];

    var STEPS = [
        {
            key: 'start', name: '프로세스', kind: '원리', goal: 0,
            title: '네 프로세스가 CPU를 기다립니다',
            body: 'P1~P4가 시각 0, 1, 2, 3에 차례로 도착합니다. 각자 CPU를 쓰는 시간(버스트)은 <code>6 · 3 · 4 · '
                + '2</code>입니다. 같은 네 프로세스를 세 가지 규칙으로 줄 세워 평균 대기 시간이 어떻게 달라지는지 봅니다.',
            lane: -1, phase: 'none',
            hud: [
                ['알고리즘', '0 / 3', ''],
                ['평균 대기', '-', ''],
                ['평균 반환', '-', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '스케줄러는 Ready Queue에서 다음에 CPU를 줄 프로세스를 고르는 규칙입니다.'
            }
        },
        {
            key: 'fcfs', name: 'FCFS', kind: '원리', goal: 0,
            title: 'FCFS: 도착 순서대로 끝까지',
            body: '먼저 온 프로세스가 끝날 때까지 CPU를 놓지 않습니다. P1이 <code>0~6</code>, P2가 <code>6~9</code>, '
                + 'P3가 <code>9~13</code>, P4가 <code>13~15</code>에 실행됩니다. 규칙이 단순하고 공평해 보이지만 선점은 '
                + '없습니다.',
            lane: 0, phase: 'run',
            hud: [
                ['알고리즘', 'FCFS', ''],
                ['평균 대기', '계산 중', ''],
                ['평균 반환', '계산 중', '']
            ],
            deltas: [
                ['+', 'T=0 P1 시작 → T=15 P4 완료'],
                ['-', '선점 없음']
            ]
        },
        {
            key: 'fcfs-result', name: 'FCFS 결과', kind: '함정', goal: 0,
            title: '짧은 P4가 10이나 기다렸습니다',
            body: '긴 P1이 앞에 있으니 뒤의 짧은 일이 줄줄이 기다립니다(호위 효과). 대기 시간은 P1 <code>0</code>, P2 '
                + '<code>5</code>, P3 <code>7</code>, P4 <code>10</code>이고, 평균은 <code>5.50</code>'
                + '입니다.',
            lane: 0, phase: 'res',
            hud: [
                ['알고리즘', 'FCFS', ''],
                ['평균 대기', '5.50', 'warn'],
                ['평균 반환', '9.25', 'warn']
            ],
            deltas: [
                ['~', '대기: 0 · 5 · 7 · 10'],
                ['-', '긴 작업이 앞에 있으면 뒤가 모두 밀린다']
            ],
            callout: {
                kind: 'warn',
                title: '호위 효과',
                body: '긴 프로세스 하나 뒤에 짧은 프로세스들이 줄줄이 기다리는 현상입니다.'
            }
        },
        {
            key: 'sjf', name: 'SJF', kind: '원리', goal: 1,
            title: 'SJF: 가장 짧은 일부터',
            body: '도착한 프로세스 중 버스트가 가장 짧은 것을 먼저 고릅니다. P1이 끝나는 <code>T=6</code>에 P2 · P3 · P4가 모두 '
                + '기다리고 있어 가장 짧은 P4를 먼저 실행합니다. 순서는 <code>P1 → P4 → P2 → P3</code>입니다.',
            lane: 1, phase: 'run',
            hud: [
                ['알고리즘', 'SJF', ''],
                ['평균 대기', '계산 중', ''],
                ['평균 반환', '계산 중', '']
            ],
            deltas: [
                ['+', 'T=6에서 P4(2) 선택'],
                ['~', '비선점: 실행 중인 P1은 끊지 않는다']
            ]
        },
        {
            key: 'sjf-result', name: 'SJF 결과', kind: '트레이드오프', goal: 1,
            title: '평균 대기가 가장 짧습니다',
            body: '대기 시간은 P1 <code>0</code>, P2 <code>7</code>, P3 <code>9</code>, P4 '
                + '<code>3</code>입니다. 평균 <code>4.75</code>로 세 방식 중 최소입니다. 단 버스트를 미리 알아야 하고, 긴 '
                + '프로세스는 계속 뒤로 밀리는 기아가 생길 수 있습니다.',
            lane: 1, phase: 'res',
            hud: [
                ['알고리즘', 'SJF', ''],
                ['평균 대기', '4.75', 'good'],
                ['평균 반환', '8.50', 'good']
            ],
            deltas: [
                ['~', '평균 대기: 5.50 → 4.75'],
                ['-', '긴 작업은 기아 위험']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '실제 시스템은 버스트를 모르므로 지난 실행 기록으로 추정합니다.'
            }
        },
        {
            key: 'rr', name: 'RR', kind: '원리', goal: 2,
            title: 'RR: 퀀텀 2씩 돌려 씁니다',
            body: '프로세스마다 최대 <code>2</code> 단위(퀀텀)만 실행하고, 안 끝났으면 Ready Queue 맨 뒤로 보냅니다. '
                + 'P1은 세 번에 걸쳐(0~2, 6~8, 13~15) 나눠 실행되어 8 개의 조각이 생깁니다.',
            lane: 2, phase: 'run',
            hud: [
                ['알고리즘', 'RR (q=2)', ''],
                ['평균 대기', '계산 중', ''],
                ['평균 반환', '계산 중', '']
            ],
            deltas: [
                ['+', '퀀텀 2마다 선점'],
                ['~', '안 끝난 프로세스는 큐 뒤로']
            ]
        },
        {
            key: 'rr-result', name: 'RR 결과', kind: '트레이드오프', goal: 2,
            title: '모두 빨리 시작하지만 평균은 늘어납니다',
            body: '대기 시간은 P1 <code>9</code>, P2 <code>7</code>, P3 <code>7</code>, P4 '
                + '<code>5</code>이고, 평균은 <code>7.00</code>입니다. 첫 실행까지는 모두 짧지만, 조각내 돌리다 보니 끝나는 시각이 '
                + '전체적으로 늦어집니다.',
            lane: 2, phase: 'res',
            hud: [
                ['알고리즘', 'RR (q=2)', ''],
                ['평균 대기', '7.00', 'bad'],
                ['평균 반환', '10.75', 'bad']
            ],
            deltas: [
                ['~', '평균 대기: 4.75 → 7.00'],
                ['+', '모든 프로세스가 일찍 한 번은 실행된다']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '퀀텀이 너무 작으면 문맥 교환 비용이, 너무 크면 FCFS와 같아집니다.'
            }
        },
        {
            key: 'summary', name: '정리', kind: '트레이드오프', goal: 3,
            title: '정답은 목표에 따라 다릅니다',
            body: '평균 대기만 보면 <code>SJF 4.75 &lt; FCFS 5.50 &lt; RR 7.00</code>입니다. 하지만 응답이 중요한 '
                + '대화형 시스템은 RR, 처리량이 중요한 배치 작업은 SJF 계열을 씁니다.',
            lane: 3, phase: 'none',
            hud: [
                ['가장 짧은 평균 대기', 'SJF', 'good'],
                ['가장 공평', 'RR', ''],
                ['가장 단순', 'FCFS', '']
            ],
            deltas: [
                ['~', '대기: SJF < FCFS < RR'],
                ['+', '목표에 맞는 규칙을 고른다']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '실제 OS는 이 규칙들을 섞은 다단계 피드백 큐를 씁니다.'
            }
        }
    ];

    /**
     * 한 줄에서 프로세스들의 평균 대기 시간을 구한다.
     *
     * @param lane 줄 번호
     * @returns 평균 대기 시간
     */
    function stats(lane) {
        var w = 0;
        waits(lane).forEach(function (v) {
            w += v;
        });
        return w / PROCS.length;
    }

    /**
     * 한 줄에서 프로세스마다의 대기 시간을 구한다.
     *
     * @param lane 줄 번호
     * @returns 대기 시간 배열
     */
    function waits(lane) {
        var finish = [0, 0, 0, 0];
        LANES[lane].slots.forEach(function (s) {
            finish[s[0]] = Math.max(finish[s[0]], s[2]);
        });
        return PROCS.map(function (p, i) {
            return finish[i] - p.arrival - p.burst;
        });
    }

    /**
     * 평균 대기가 짧은 순서로 세 규칙을 적는다.
     *
     * @returns 'SJF 4.75 < FCFS 5.50 < ...' 형태의 글
     */
    function ranking() {
        var list = LANES.map(function (lane, l) {
            return { name: lane.name.split(' ')[0], avg: stats(l) };
        }).sort(function (a, b) {
            return a.avg - b.avg;
        });
        return list.map(function (x, i) {
            var sign = i === 0 ? '' : (x.avg === list[i - 1].avg ? ' = ' : ' < ');
            return sign + x.name + ' ' + x.avg.toFixed(2);
        }).join('');
    }

    /**
     * 넣은 값이 기본값과 다르면 값이 들어간 해설로 바꾼다.
     */
    function rewrite() {
        var turn = burst.reduce(function (a, b) {
            return a + b;
        }) / PROCS.length;
        STEPS[0].body = 'P1~P4의 도착 시각은 <code>' + arrival.join(' · ') + '</code>, CPU를 쓰는 시간은 <code>'
            + burst.join(' · ') + '</code>입니다. 넣은 값으로 세 규칙을 계산합니다.';
        STEPS[5].title = 'RR: 퀀텀 ' + Q + '씩 돌려 씁니다';
        LANES.forEach(function (lane, l) {
            var run = STEPS[1 + l * 2], result = STEPS[2 + l * 2], avg = stats(l);
            run.body = '실행 순서는 ' + lane.slots.map(function (s) {
                return PROCS[s[0]].id + ' <code>' + s[1] + '~' + s[2] + '</code>';
            }).join(', ') + '입니다.';
            run.deltas = [['+', 'T=' + lane.slots[0][1] + ' 시작 → T=' + END + ' 완료']];
            result.title = lane.name + ': 평균 대기 ' + avg.toFixed(2);
            result.body = '대기 시간은 ' + waits(l).map(function (v, i) {
                return PROCS[i].id + ' <code>' + v + '</code>';
            }).join(', ') + '이고, 평균은 <code>' + avg.toFixed(2) + '</code>입니다.';
            result.hud = [
                ['알고리즘', lane.name, ''],
                ['평균 대기', avg.toFixed(2), ''],
                ['평균 반환', (avg + turn).toFixed(2), '']
            ];
            result.deltas = [['~', '대기: ' + waits(l).join(' · ')]];
            delete result.callout;
        });
        STEPS[7].body = '이 값에서 평균 대기는 <code>' + ranking().replace(/</g, '&lt;')
            + '</code>입니다. 값을 바꾸면 순서도 달라집니다.';
        STEPS[7].hud = LANES.map(function (lane, l) {
            return [lane.name, stats(l).toFixed(2), ''];
        });
        STEPS[7].deltas = [['~', ranking()]];
    }

    /**
     * 시각화 위에 값 입력 칸을 붙인다. 계산 단추는 값을 주소에 담아 다시 연다.
     */
    function addForm() {
        var form = document.createElement('form');
        form.className = 'viz-input';
        [['arrival', '도착', arrival, 0, 6], ['burst', '실행 시간', burst, 1, 8], ['q', '퀀텀', [Q], 1, 8]]
            .forEach(function (row) {
                var set = document.createElement('fieldset');
                var legend = document.createElement('legend');
                legend.textContent = row[1];
                set.appendChild(legend);
                row[2].forEach(function (value, i) {
                    var input = document.createElement('input');
                    input.type = 'number';
                    input.name = row[0];
                    input.value = value;
                    input.min = row[3];
                    input.max = row[4];
                    input.required = true;
                    input.setAttribute('aria-label', (row[0] === 'q' ? '' : 'P' + (i + 1) + ' ') + row[1]);
                    set.appendChild(input);
                });
                form.appendChild(set);
            });
        var button = document.createElement('button');
        button.textContent = '이 값으로 계산';
        form.appendChild(button);
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            var data = new FormData(form);
            window.location.href = window.location.pathname
                + '?arrival=' + data.getAll('arrival').join(',')
                + '&burst=' + data.getAll('burst').join(',')
                + '&q=' + data.get('q') + '#visualizer';
        });
        form.addEventListener('keydown', function (e) {
            e.stopPropagation();
        });
        mount.parentNode.insertBefore(form, mount);
    }

    if (custom) rewrite();
    addForm();

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'CPU 스케줄링',
        pad: 16,
        aspect: 1.05,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: 'P1' },
            { tone: 'ok', text: 'P2' },
            { tone: 'warn', text: 'P3' },
            { tone: 'calm', text: 'P4' }
        ],

        /**
         * 프로세스 네 블록과 알고리즘별 간트 줄 세 개, 줄 끝의 평균 대기 결과 블록을 그린다.
         * 줄의 조각은 실행 단계에서 차례로 떠오르고 결과 단계에서 평균 대기가 밝아진다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            PROCS.forEach(function (p, i) {
                var cx = -236 + i * 157;
                var now = step.key === 'start';
                var rise = now ? 8 * k.back(k.seg(t, 0.1 + i * 0.1, 0.7 + i * 0.1)) : 0;
                k.box(svg, {
                    cx: cx, cy: PROC_Y, hw: 50, hh: 26, body: 26, tone: p.tone,
                    state: now ? 'now' : 'done', rise: rise
                });
                k.text(svg, { x: cx, y: PROC_Y - rise, text: p.id, size: 11, bold: true });
                if (now) {
                    k.text(svg, { x: cx, y: PROC_Y + 86, text: '도착 ' + p.arrival, size: 10 });
                    k.text(svg, { x: cx, y: PROC_Y + 120, text: '버스트 ' + p.burst, size: 10 });
                }
            });

            LANES.forEach(function (lane, l) {
                var cy = LANE_Y[l];
                var tiles = l < step.lane ? 'done'
                    : (l === step.lane ? (step.phase === 'run' ? 'now' : 'done') : 'idle');
                var stat = l < step.lane ? 'done'
                    : (l === step.lane && step.phase === 'res' ? 'now' : 'idle');

                k.line(svg, {
                    x1: X0, y1: cy + HH + BODY + 3, x2: X0 + WIDTH, y2: cy + HH + BODY + 3,
                    w: 1, dash: '4 5', op: 0.35
                });
                k.text(svg, {
                    x: X0, y: cy - HEAD, text: lane.name, size: 10, bold: true,
                    anchor: 'start', dim: tiles === 'idle'
                });

                if (tiles !== 'idle') {
                    lane.slots.forEach(function (s, i) {
                        var cx = X0 + (s[1] + s[2]) / 2 * UNIT;
                        var rise = tiles === 'now'
                            ? 8 * k.back(k.seg(t, 0.05 + i * 0.07, 0.55 + i * 0.07)) : 0;
                        k.box(svg, {
                            cx: cx, cy: cy, hw: (s[2] - s[1]) * UNIT / 2 - 1.5, hh: HH, body: BODY,
                            tone: PROCS[s[0]].tone, state: tiles, rise: rise
                        });
                        if ((s[2] - s[1]) * UNIT >= MIN_GAP) {
                            k.text(svg, {
                                x: cx, y: cy - rise, text: PROCS[s[0]].id, size: 10, bold: true
                            });
                        }
                    });
                    var ticks = [lane.slots[0][1]];
                    lane.slots.forEach(function (s) {
                        if (s[1] !== ticks[ticks.length - 1]) ticks.push(s[1]);
                        ticks.push(s[2]);
                    });
                    var shown = -MIN_GAP;
                    ticks.forEach(function (tm) {
                        var near = tm !== END && (END - tm) * UNIT < MIN_GAP;
                        if (near || (tm !== END && tm * UNIT - shown < MIN_GAP)) return;
                        shown = tm * UNIT;
                        k.text(svg, {
                            x: X0 + tm * UNIT, y: cy + HH + BODY + 20, text: String(tm), size: 10,
                            dim: tiles === 'done'
                        });
                    });
                }

                var avg = stats(l);
                var endX = X0 + WIDTH;
                k.text(svg, {
                    x: endX, y: cy - HEAD, anchor: 'end', bold: true, size: 10,
                    text: '평균 대기 ' + (stat === 'idle' ? '?' : avg.toFixed(2)),
                    dim: stat === 'idle', tone: stat === 'idle' ? undefined : 'ok',
                    plate: stat !== 'idle'
                });
            });

            if (step.key === 'summary') {
                k.text(svg, {
                    x: X0 + WIDTH / 2, y: 392, text: ranking(),
                    size: 11, bold: true, tone: 'ok'
                });
            }
        }
    });
})();