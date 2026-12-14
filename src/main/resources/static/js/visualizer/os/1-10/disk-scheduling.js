/**
 * 디스크 스케줄링 — 2.5D 시각화
 *
 * 방문 순서를 세 열로 접어 트랙 번호와 화살표를 읽을 크기로 보여준다. 선은 거리 척도가 아니며,
 * 알고리즘별 총 이동 거리는 마지막 단계의 막대로 비교한다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var DEFAULTS = { head: 53, req: [98, 183, 37, 122, 14, 124, 65, 67] };
    var HEAD = DEFAULTS.head;
    var REQ = DEFAULTS.req.slice();
    var MAX = 199;
    var view;
    var COL = 200;
    var ROW = 125;
    var TOP = -185;
    var HH = 27;
    var BODY = 30;

    var ALGOS = [
        { name: 'FCFS', tone: 'accent', desc: '요청이 들어온 순서대로 처리' },
        { name: 'SSTF', tone: 'ok', desc: '지금 헤드에서 가장 가까운 트랙부터' },
        { name: 'SCAN', tone: 'warn', desc: '한 방향으로 끝까지 갔다가 되돌아오며 처리' },
        { name: 'C-SCAN', tone: 'calm', desc: '한 방향으로만 처리하고 끝에서 0으로 점프' }
    ];

    var GOALS = [
        '헤드 이동 거리가 곧 디스크 접근 시간을 키운다는 것',
        'FCFS와 SSTF가 경로를 고르는 기준의 차이',
        'SCAN과 C-SCAN이 끝까지 가는 이유',
        '알고리즘마다 총 이동 거리가 크게 달라진다는 것'
    ];

    var STEPS = [
        {
            key: 'start', name: '초기 상태', kind: '원리', goal: 0,
            title: '헤드는 53번 트랙, 요청은 여덟 개',
            body: '헤드가 트랙 <code>53</code>에 있고 요청 큐에는 <code>98, 183, 37, 122, 14, 124, 65, '
                + '67</code>이 들어 있습니다. 헤드가 움직인 거리만큼 시간이 들기 때문에, 어떤 순서로 처리하느냐가 성능을 가릅니다.',
            algo: -1,
            hud: [
                ['알고리즘', '-', ''],
                ['총 이동 거리', '0 트랙', ''],
                ['방문한 요청', '0 / 8', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '디스크 접근 시간의 대부분은 헤드를 옮기는 탐색 시간(seek)입니다.'
            },
            value: 0
        },
        {
            key: 'fcfs', name: 'FCFS', kind: '원리', goal: 1,
            title: 'FCFS: 들어온 순서 그대로',
            body: '큐의 순서대로 처리하니 헤드가 <code>53 → 98 → 183 → 37 → 122 → 14 …</code>로 안쪽과 바깥쪽을 오갑니다. '
                + '규칙은 공평하지만 긴 왕복이 반복되어 총 <code>640</code> 트랙을 움직입니다.',
            algo: 0,
            hud: [
                ['알고리즘', 'FCFS', ''],
                ['총 이동 거리', '640 트랙', 'bad'],
                ['방문한 요청', '8 / 8', '']
            ],
            deltas: [
                ['+', '순서가 단순하고 공평하다'],
                ['-', '183 → 37처럼 먼 왕복이 반복된다']
            ],
            value: 640
        },
        {
            key: 'sstf', name: 'SSTF', kind: '트레이드오프', goal: 1,
            title: 'SSTF: 가장 가까운 트랙부터',
            body: '매번 지금 위치에서 가장 가까운 요청을 고릅니다. <code>53 → 65 → 67 → 37 → 14 → 98 …</code>처럼 한 '
                + '구역을 먼저 정리하고 총 <code>236</code> 트랙만 움직입니다. 대신 먼 요청은 계속 밀려 굶을 수 있습니다.',
            algo: 1,
            hud: [
                ['알고리즘', 'SSTF', ''],
                ['총 이동 거리', '236 트랙', 'good'],
                ['방문한 요청', '8 / 8', '']
            ],
            deltas: [
                ['~', '총 이동 거리: 640 → 236'],
                ['-', '가까운 요청이 계속 오면 먼 요청이 굶는다']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '가까운 요청이 끊임없이 들어오면 먼 트랙의 요청은 영원히 처리되지 않을 수 있습니다.'
            },
            value: 236
        },
        {
            key: 'scan', name: 'SCAN', kind: '원리', goal: 2,
            title: 'SCAN: 엘리베이터처럼',
            body: '헤드가 한 방향(바깥쪽)으로 가며 만나는 요청을 모두 처리하고, 끝(<code>199</code>)에 닿으면 방향을 바꿔 돌아옵니다. '
                + '총 <code>331</code> 트랙이고 어떤 요청도 한 번 훑는 동안에는 반드시 만납니다.',
            algo: 2,
            hud: [
                ['알고리즘', 'SCAN', ''],
                ['총 이동 거리', '331 트랙', 'good'],
                ['방문한 요청', '8 / 8', '']
            ],
            deltas: [
                ['+', '굶는 요청이 없다'],
                ['~', '끝까지 갔다가 되돌아온다']
            ],
            value: 331
        },
        {
            key: 'cscan', name: 'C-SCAN', kind: '트레이드오프', goal: 2,
            title: 'C-SCAN: 한 방향으로만',
            body: '바깥쪽으로 갈 때만 처리하고, 끝에 닿으면 처리 없이 <code>0</code> 번으로 되돌아가 다시 같은 방향으로 훑습니다. '
                + '복귀 이동 199를 포함해 <code>382</code> 트랙이지만 트랙마다 기다리는 시간이 고릅니다.',
            algo: 3,
            hud: [
                ['알고리즘', 'C-SCAN', ''],
                ['총 이동 거리', '382 트랙', 'warn'],
                ['방문한 요청', '8 / 8', '']
            ],
            deltas: [
                ['+', '대기 시간이 트랙마다 고르다'],
                ['-', '되돌아가는 이동은 일을 하지 않는다']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '실제 OS는 끝까지 가지 않고 마지막 요청까지만 가는 LOOK · C-LOOK을 씁니다.'
            },
            value: 382
        },
        {
            key: 'compare', name: '비교', kind: '트레이드오프', goal: 3,
            title: '총 이동 거리를 견주면',
            body: '같은 요청을 처리하는 데 <code>FCFS 640</code>, <code>C-SCAN 382</code>, <code>SCAN '
                + '331</code>, <code>SSTF 236</code> 트랙이 듭니다. 가장 짧은 SSTF는 굶음 위험이 있어, 실제로는 SCAN '
                + '계열이 균형 잡힌 선택입니다.',
            algo: 4,
            hud: [
                ['가장 긴 이동', 'FCFS 640 트랙', 'bad'],
                ['가장 짧은 이동', '236 트랙 (SSTF)', 'good'],
                ['굶음 없음', 'SCAN 계열', '']
            ],
            deltas: [
                ['~', 'FCFS 640 → SSTF 236 (63% 감소)'],
                ['+', '굶음까지 막으려면 SCAN 계열']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '짧은 평균 이동과 공정성은 동시에 얻기 어려운 트레이드오프입니다.'
            },
            value: 236
        }
    ];

    /**
     * 알고리즘이 헤드를 방문시키는 트랙 순서를 만든다. 첫 값은 시작 위치다.
     *
     * @param i 알고리즘 번호 (0 FCFS, 1 SSTF, 2 SCAN, 3 C-SCAN)
     * @returns 방문 순서
     */
    function route(i) {
        var seq = [HEAD];
        var up = REQ.filter(function (v) {
            return v >= HEAD;
        }).sort(function (a, b) {
            return a - b;
        });
        var down = REQ.filter(function (v) {
            return v < HEAD;
        });
        if (i === 0) return seq.concat(REQ);
        if (i === 1) {
            var rest = REQ.slice(), cur = HEAD;
            while (rest.length) {
                var best = 0;
                rest.forEach(function (v, j) {
                    if (Math.abs(v - cur) < Math.abs(rest[best] - cur)) best = j;
                });
                cur = rest.splice(best, 1)[0];
                seq.push(cur);
            }
            return seq;
        }
        if (i === 2) return seq.concat(up, [MAX], down.sort(function (a, b) {
            return b - a;
        }));
        return seq.concat(up, [MAX, 0], down.sort(function (a, b) {
            return a - b;
        }));
    }

    var ORIGINAL = JSON.stringify(STEPS);

    /**
     * 방문 순서의 총 이동 거리를 구한다.
     *
     * @param seq 방문 순서 (첫 값은 시작 위치)
     * @returns 트랙 수
     */
    function distance(seq) {
        var sum = 0;
        for (var i = 1; i < seq.length; i++) sum += Math.abs(seq[i] - seq[i - 1]);
        return sum;
    }

    /**
     * 지금 값으로 네 알고리즘의 총 이동 거리를 구한다.
     *
     * @returns FCFS · SSTF · SCAN · C-SCAN 순서의 거리 배열
     */
    function totals() {
        return [0, 1, 2, 3].map(function (i) {
            return distance(route(i));
        });
    }

    /**
     * 넣은 값이 기본값과 다르면 값이 들어간 해설로 바꾼다.
     */
    function rewrite() {
        var total = totals();
        var most = Math.max.apply(null, total), least = Math.min.apply(null, total);
        var order = [0, 1, 2, 3].sort(function (a, b) {
            return total[b] - total[a];
        });
        STEPS[0].title = '헤드는 ' + HEAD + '번 트랙, 요청은 여덟 개';
        STEPS[0].body = '헤드가 트랙 <code>' + HEAD + '</code>에 있고 요청 큐에는 다음 값이 들어 있습니다: <code>'
            + REQ.join(', ') + '</code>. 헤드가 움직인 거리만큼 시간이 들기 때문에, 어떤 순서로 처리하느냐가 성능을 가릅니다.';
        [0, 1, 2, 3].forEach(function (i) {
            var step = STEPS[i + 1];
            var tone = total[i] === most ? 'bad' : total[i] === least ? 'good' : 'warn';
            step.value = total[i];
            step.hud[1] = ['총 이동 거리', total[i] + ' 트랙', tone];
        });
        STEPS[1].body = '큐의 순서대로 처리하니 헤드가 <code>' + route(0).slice(0, 6).join(' → ')
            + ' …</code>로 움직입니다. 총 <code>' + total[0] + '</code> 트랙을 움직입니다.';
        STEPS[1].deltas = [['+', '순서가 단순하고 공평하다'], ['-', '요청 순서에 따라 먼 트랙을 오가야 한다']];
        STEPS[2].body = '매번 지금 위치에서 가장 가까운 요청을 고릅니다. <code>' + route(1).slice(0, 6).join(' → ')
            + ' …</code>처럼 가까운 곳부터 정리하고 총 <code>' + total[1] + '</code> 트랙을 움직입니다. 대신 먼 요청은 계속 밀려 굶을 수 있습니다.';
        STEPS[2].deltas[0] = ['~', '총 이동 거리: ' + total[0] + ' → ' + total[1]];
        STEPS[3].body = '헤드가 한 방향(바깥쪽)으로 가며 만나는 요청을 모두 처리하고, 끝(<code>' + MAX
            + '</code>)에 닿으면 방향을 바꿔 돌아옵니다. 총 <code>' + total[2] + '</code> 트랙입니다.';
        STEPS[4].body = '바깥쪽으로 갈 때만 처리하고, 끝에 닿으면 처리 없이 <code>0</code>번으로 되돌아가 다시 같은 방향으로 훑습니다. '
            + '복귀 이동 ' + MAX + '를 포함해 <code>' + total[3] + '</code> 트랙입니다.';
        STEPS[5].body = '같은 요청을 처리하는 데 ' + order.map(function (i) {
            return '<code>' + ALGOS[i].name + ' ' + total[i] + '</code>';
        }).join(', ') + ' 트랙이 듭니다. 이 값에서 가장 짧은 것은 <code>' + ALGOS[order[3]].name
            + '</code>입니다. 굶음까지 막으려면 SCAN 계열이 균형 잡힌 선택입니다.';
        STEPS[5].hud = [
            ['가장 긴 이동', ALGOS[order[0]].name + ' ' + most + ' 트랙', 'bad'],
            ['가장 짧은 이동', least + ' 트랙 (' + ALGOS[order[3]].name + ')', 'good'],
            ['굶음 없음', 'SCAN 계열', '']
        ];
        STEPS[5].deltas = [
            ['~', ALGOS[order[0]].name + ' ' + most + ' → ' + ALGOS[order[3]].name + ' ' + least
                + (most ? ' (' + Math.round((most - least) / most * 100) + '% 감소)' : '')],
            ['+', '굶음까지 막으려면 SCAN 계열']
        ];
        STEPS[5].value = least;
    }

    /**
     * 시각화 위에 값 입력 칸을 붙인다. 계산 단추는 화면을 다시 열지 않고 그 자리에서 다시 그린다.
     */
    function addForm() {
        var form = document.createElement('form');
        form.className = 'viz-input';
        [['head', '헤드 위치', [HEAD]], ['req', '요청 트랙', REQ]].forEach(function (row) {
            var set = document.createElement('fieldset');
            var legend = document.createElement('legend');
            legend.textContent = row[1];
            set.appendChild(legend);
            row[2].forEach(function (value, i) {
                var input = document.createElement('input');
                input.type = 'number';
                input.name = row[0];
                input.value = value;
                input.min = 0;
                input.max = MAX;
                input.required = true;
                input.setAttribute('aria-label', row[0] === 'head' ? row[1] : row[1] + ' ' + (i + 1));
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
            HEAD = Number(data.get('head'));
            REQ = data.getAll('req').map(Number);
            JSON.parse(ORIGINAL).forEach(function (step, i) {
                STEPS[i] = step;
            });
            if ([HEAD].concat(REQ).join() !== [DEFAULTS.head].concat(DEFAULTS.req).join()) rewrite();
            view.refresh();
        });
        form.addEventListener('keydown', function (e) {
            e.stopPropagation();
        });
        mount.parentNode.insertBefore(form, mount);
    }

    addForm();

    view = window.CsFlow.viz25.stage({
        mount: mount,
        title: '디스크 스케줄링',
        pad: 16,
        aspect: 1.6,
        readable: true,
        view: '-320 -312 640 624',
        duration: 1800,
        goals: GOALS,
        steps: STEPS,
        countIndex: 1,
        countUnit: '트랙',
        legend: [
            { tone: 'accent', text: 'FCFS' },
            { tone: 'ok', text: 'SSTF' },
            { tone: 'warn', text: 'SCAN' },
            { tone: 'calm', text: 'C-SCAN' }
        ],

        /**
         * 세 열을 번갈아 잇는 화살표로 방문 순서를 보여주고, 마지막에는 총 이동 거리를 비교한다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, x, y;
            if (step.algo === 4) {
                var sums = totals();
                var scale = 192 / Math.max(1, Math.max.apply(null, sums));
                k.text(svg, { x: 0, y: -270, text: '같은 요청의 총 이동 거리', size: 10, bold: true });
                for (i = 0; i < 4; i++) {
                    y = -190 + i * 125;
                    k.text(svg, {
                        x: -260, y: y - 36, text: ALGOS[i].name, size: 10, bold: true,
                        anchor: 'start'
                    });
                    k.box(svg, {
                        cx: -260 + sums[i] * scale, cy: y + 20, hw: Math.max(2, sums[i] * scale), hh: 18,
                        body: 22,
                        tone: ALGOS[i].tone, state: 'done'
                    });
                    k.text(svg, {
                        x: 255, y: y + 20, text: String(sums[i]), size: 10, bold: true
                    });
                }
                return;
            }
            if (step.algo < 0) {
                k.text(svg, { x: 0, y: -250, text: '현재 헤드', size: 11, bold: true });
                k.box(svg, {
                    cx: 0, cy: -140, hw: 110, hh: 40, body: 44, tone: 'warn', state: 'done'
                });
                k.text(svg, { x: 0, y: -140, text: String(HEAD), size: 14, bold: true });
                k.text(svg, { x: 0, y: 0, text: '도착한 요청 8개', size: 10, bold: true });
                k.text(svg, { x: 0, y: 90, text: REQ.slice(0, 4).join(' · '), size: 10 });
                k.text(svg, { x: 0, y: 140, text: REQ.slice(4).join(' · '), size: 10 });
                k.text(svg, { x: 0, y: 235, text: '다음 단계에서 방문 순서를 비교합니다', size: 9, wrap: 550 });
                return;
            }
            var seq = route(step.algo), pts = [], algo = ALGOS[step.algo];
            k.text(svg, {
                x: 0, y: -283, text: algo.name + ' · 방문 순서', size: 11, bold: true, tone: algo.tone
            });
            k.text(svg, { x: 0, y: -238, text: '화살표는 처리 순서입니다', size: 8.5 });
            for (i = 0; i < seq.length; i++) {
                var row = Math.floor(i / 3), col = i % 3;
                x = ((row % 2 ? 2 - col : col) - 1) * COL;
                y = TOP + row * ROW;
                pts.push({ x: x, y: y });
                if (i) {
                    var a = pts[i - 1];
                    var jump = step.algo === 3 && seq[i - 1] === 199 && seq[i] === 0;
                    var right = x > a.x, vertical = x === a.x;
                    var progress = k.seg(t, (i - 1) / (seq.length - 1), i / (seq.length - 1));
                    k.link(svg, {
                        x1: vertical ? x : a.x + (right ? 75 : -75),
                        y1: vertical ? a.y + HH + BODY + 8 : a.y,
                        x2: vertical ? x : x + (right ? -75 : 75), y2: vertical ? y - HH - 7 : y,
                        tone: algo.tone, head: 13, op: progress > 0 ? 0.85 : 0.22,
                        dash: jump ? '6 5' : null,
                        t: progress > 0 && progress < 1 ? progress : undefined, ring: algo.tone
                    });
                }
            }
            for (i = 0; i < seq.length; i++) {
                x = pts[i].x;
                y = pts[i].y;
                k.box(svg, {
                    cx: x, cy: y, hw: 67, hh: HH, body: BODY, tone: i === 0 ? 'warn' : algo.tone,
                    state: 'done'
                });
                k.text(svg, { x: x, y: y, text: String(seq[i]), size: 10, bold: true });
            }
            k.text(svg, {
                x: 0, y: 294, text: '총 이동 ' + step.value + ' 트랙', size: 11, bold: true,
                tone: algo.tone
            });
        }
    });
})();