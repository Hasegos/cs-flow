/**
 * 커넥션 풀 — 2.5D 시각화
 *
 * 요청 · 풀의 연결 세 개 · DB 를 나란히 두고, 풀 없이 연결을 새로 맺는 비용에서 시작해
 * 연결을 빌리고 반납하고 재사용하다 풀이 가득 차 요청이 기다리는 과정을 따라간다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var REQ = { R1: -70, R2: 0, R3: -70, R4: 70, R5: 140 };
    var CONN_Y = [-70, 0, 70];
    var RX = -250, CX = 0, DB = { cx: 250, cy: 0, hw: 65, hh: 55 };
    var REQ_HW = 45, CONN_HW = 65, CELL_HH = 22;

    var GOALS = [
        '요청마다 DB 연결을 새로 맺으면 드는 비용',
        '풀이 연결을 빌려 주고 반납받아 재사용하는 방식',
        '풀 크기가 동시에 빌려 줄 수 있는 연결 수를 정하는 이유',
        '연결을 반납하지 않으면 풀이 고갈되는 이유'
    ];

    var STEPS = [
        {
            key: 'nopool', name: '풀 없이', kind: '함정', goal: 0,
            title: '요청마다 연결을 새로 맺습니다',
            body: 'DB 에 연결하려면 네트워크 연결을 맺고 인증과 세션 준비를 거쳐야 합니다. 풀이 없으면 요청마다 연결을 만들고 쿼리가 끝나면 닫습니다. '
                + '요청이 3개면 연결 생성과 종료도 3번 일어나고, 짧은 쿼리라면 쿼리보다 연결에 드는 시간이 더 클 수도 있습니다.',
            hot: ['DB'], reqs: ['R1', 'R2', 'R3'], nopool: true, busy: [false, false, false],
            use: {},
            hud: [
                ['연결 생성', '3번', 'bad'],
                ['풀', '없음', 'bad'],
                ['요청', '3개', '']
            ],
            deltas: [
                ['-', '요청 3개 = 연결 생성 3번'],
                ['-', '쿼리가 끝나면 연결도 닫음']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '연결을 미리 만들어 두고 빌려 쓰고 반납하게 하면 이 비용을 줄일 수 있습니다. 그것이 커넥션 풀입니다.'
            },
            wide: true
        },
        {
            key: 'prefill', name: '풀 채우기', kind: '원리', goal: 1,
            title: '연결 3개를 미리 만들어 둡니다',
            body: '풀은 연결을 만들어 열린 채로 보관합니다. 요청이 오면 이 중 놀고 있는 연결을 빌려 줍니다. '
                + '연결을 만드는 비용은 풀을 채울 때(그리고 오래된 연결을 교체할 때)만 듭니다.',
            hot: ['C1', 'C2', 'C3'], reqs: [], pool: true, busy: [false, false, false], use: {},
            hud: [
                ['풀 크기', '3', 'good'],
                ['놀고 있는 연결', '3개', 'good'],
                ['사용 중', '0개', '']
            ],
            deltas: [
                ['+', '연결 3개가 열린 채 대기(idle)'],
                ['+', '생성 비용은 풀을 채울 때 위주']
            ]
        },
        {
            key: 'borrow', name: '빌리기', kind: '원리', goal: 1,
            title: 'R1 과 R2 가 연결을 빌려 갑니다',
            body: '요청 R1 과 R2 가 풀에서 놀고 있는 연결을 하나씩 빌립니다. 새 연결을 만들 필요가 없으므로 바로 쿼리를 실행합니다.',
            hot: ['R1', 'R2'], reqs: ['R1', 'R2'], pool: true, busy: [true, true, false],
            use: { R1: 0, R2: 1 },
            hud: [
                ['풀 크기', '3', ''],
                ['놀고 있는 연결', '1개', ''],
                ['사용 중', '2개', 'warn']
            ],
            deltas: [
                ['~', 'R1 → 연결 C1 사용'],
                ['~', 'R2 → 연결 C2 사용'],
                ['+', '새 연결을 만들지 않음']
            ]
        },
        {
            key: 'return', name: '반납', kind: '원리', goal: 1,
            title: '쓴 연결은 닫지 않고 반납합니다',
            body: '요청이 끝나면 애플리케이션은 <code>close()</code> 를 호출하지만, 풀이 빌려 준 연결 객체의 close() 는 실제 연결을 '
                + '끊지 않고 풀에 반납합니다. 연결은 열린 채 다음 요청을 기다립니다.',
            hot: ['C1'], reqs: ['R1', 'R2'], pool: true, busy: [false, true, false], use: { R2: 1 },
            ret: 'R1',
            hud: [
                ['풀 크기', '3', ''],
                ['놀고 있는 연결', '2개', 'good'],
                ['사용 중', '1개', '']
            ],
            deltas: [
                ['~', 'R1 완료 · C1 반납'],
                ['+', '연결은 열린 채 재사용 대기']
            ],
            wide: true
        },
        {
            key: 'reuse', name: '재사용', kind: '원리', goal: 1,
            title: 'R3 이 반납된 연결을 받습니다',
            body: '새 요청 R3 이 R1 이 반납한 연결 C1 을 그대로 받아 씁니다. 연결을 새로 맺지 않으므로 연결 비용 없이 쿼리를 실행합니다. '
                + '풀 안의 연결 3개를 계속 돌려 씁니다.',
            hot: ['R3'], reqs: ['R2', 'R3'], pool: true, busy: [true, true, false],
            use: { R2: 1, R3: 0 },
            hud: [
                ['풀 크기', '3', ''],
                ['놀고 있는 연결', '1개', ''],
                ['사용 중', '2개', 'warn']
            ],
            deltas: [
                ['~', 'R3 → 연결 C1 재사용'],
                ['+', '연결 생성 0번']
            ]
        },
        {
            key: 'full', name: '풀이 가득 참', kind: '트레이드오프', goal: 2,
            title: '연결이 다 차면 나머지 요청은 기다립니다',
            body: '풀 크기가 3 인데 요청이 동시에 4개 이상 오면 R5 는 연결이 반납될 때까지 기다립니다. 풀이 요청을 줄 세워 DB 에 동시에 가는 쿼리 '
                + '수를 풀 크기로 제한하는 것입니다. 너무 오래 기다리면 시간 초과로 실패합니다(HikariCP 기본 30초).',
            hot: ['R5'], reqs: ['R2', 'R3', 'R4', 'R5'], pool: true, busy: [true, true, true],
            use: { R2: 1, R3: 0, R4: 2 }, wait: 'R5',
            hud: [
                ['풀 크기', '3', ''],
                ['놀고 있는 연결', '0개', 'bad'],
                ['대기 요청', '1개', 'warn']
            ],
            deltas: [
                ['-', 'R5: 빈 연결을 기다림'],
                ['+', 'DB 동시 쿼리 수가 풀 크기로 제한됨']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: 'close() 를 빠뜨려 반납하지 않으면 연결이 하나씩 줄어 풀이 고갈됩니다. try-with-resources 로 항상 반납하세요.'
            }
        },
        {
            key: 'rule', name: '정리', kind: '트레이드오프', goal: 3,
            title: '풀은 연결을 돌려 쓰고 개수를 제한합니다',
            body: '커넥션 풀은 DB 연결을 미리 만들어 두고 요청이 빌려 쓰고 반납하게 해 연결 생성 비용을 줄입니다. '
                + '풀을 무작정 키우면 DB 가 동시에 처리할 쿼리가 늘어 오히려 느려질 수 있어, 풀 크기는 DB 가 감당할 만큼으로 잡고 측정해 조정합니다.',
            hot: [], reqs: [], pool: true, busy: [false, false, false], use: {},
            hud: [
                ['연결 생성', '풀을 채울 때만', 'good'],
                ['동시 연결', '풀 크기 이하', 'good'],
                ['반납', '필수', 'warn']
            ],
            deltas: [
                ['+', '연결 생성과 종료 비용 감소'],
                ['-', '반납하지 않으면 풀 고갈']
            ]
        }
    ];

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '커넥션 풀',
        pad: 16,
        aspect: 1.62,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'ok', text: '놀고 있는 연결' },
            { tone: 'warn', text: '사용 중 · 대기' },
            { tone: 'bad', text: '매번 새로 맺는 연결' }
        ],

        /**
         * 왼쪽 요청 상자, 가운데 풀의 연결 세 개, 오른쪽 DB 를 그린다. 풀이 없는 단계는 요청이 DB 로
         * 직접 연결을 맺고, 풀이 있는 단계는 빌린 연결이 요청과 DB 를 잇는다. 기다리는 요청은 따로 표시한다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var hot = step.hot;
            var rEdge = RX + REQ_HW + 8, cL = CX - CONN_HW - 8, cR = CX + CONN_HW
                + 8, dL = DB.cx - DB.hw - 8;

            /**
             * 요청 상자의 y. 풀이 없는 단계는 세 요청을 위에서부터 차례로 놓는다.
             *
             * @param id 요청 이름
             * @returns y 좌표
             */
            function yOf(id) {
                return step.nopool ? CONN_Y[step.reqs.indexOf(id)] : REQ[id];
            }

            step.reqs.forEach(function (id) {
                var y = yOf(id);
                if (step.nopool) {
                    k.link(svg, {
                        x1: rEdge, y1: y, x2: dL, y2: y * 0.35, arrow: 'end', head: 9, tone: 'bad',
                        w: 2.4, op: 0.75, dash: '7 6'
                    });
                    return;
                }
                var c = step.use[id];
                if (c === undefined && step.wait !== id) return;
                if (c === undefined) {
                    k.link(svg, {
                        x1: rEdge, y1: y, x2: cL, y2: CONN_Y[2] + 30, arrow: 'end', head: 9,
                        tone: 'warn', w: 2, op: 0.55, dash: '5 6'
                    });
                    return;
                }
                k.link(svg, {
                    x1: rEdge, y1: y, x2: cL, y2: CONN_Y[c], arrow: 'end', head: 9, tone: 'warn',
                    w: 2.6, op: 0.9
                });
            });
            if (step.ret) {
                k.link(svg, {
                    x1: rEdge, y1: REQ[step.ret], x2: cL, y2: CONN_Y[0], arrow: 'end', head: 9,
                    tone: 'ok', w: 2.4, op: 0.9, dash: '5 5'
                });
                var returned = k.text(svg, {
                    x: (rEdge + cL) / 2, y: REQ[step.ret] - 42, text: 'close() = 반납', size: 8.5,
                    bold: true, tone: 'ok', plate: true
                });
                k.mark(returned, 'label');
            }
            if (step.nopool) {
                k.text(svg, {
                    x: -20, y: -118, text: '요청마다 연결 생성', size: 9, bold: true, tone: 'bad',
                    plate: true
                });
            }

            if (step.pool) {
                CONN_Y.forEach(function (y, i) {
                    var busy = step.busy[i];
                    k.link(svg, {
                        x1: cR, y1: y, x2: dL, y2: y * 0.35, arrow: 'end', head: 9,
                        tone: busy ? 'warn' : 'calm', w: busy ? 2.6 : 2, op: busy ? 0.9 : 0.35,
                        dash: busy ? null : '7 6'
                    });
                });
                CONN_Y.forEach(function (y, i) {
                    var id = 'C' + (i + 1);
                    var on = hot.indexOf(id) >= 0;
                    k.cell(svg, {
                        x: CX - CONN_HW, y: y - CELL_HH, w: CONN_HW * 2, h: CELL_HH * 2, r: 8,
                        tone: step.busy[i] ? 'warn' : 'ok', state: on ? 'now' : 'done'
                    });
                    var connText = k.text(svg, {
                        x: CX, y: y + 1, text: '연결 ' + (i + 1), size: 9.5, bold: true
                    });
                    if (on) k.mark(connText, 'label');
                });
                var poolTitle = k.text(svg, {
                    x: CX, y: -118, text: '커넥션 풀 (크기 3)', size: 9, bold: true, tone: 'accent',
                    plate: true
                });
                if (!prev || !prev.pool) k.mark(poolTitle, 'label');
            }

            step.reqs.forEach(function (id) {
                var on = hot.indexOf(id) >= 0;
                var waiting = step.wait === id;
                var tone = waiting ? 'warn' : (step.ret === id ? 'calm' : 'accent');
                k.cell(svg, {
                    x: RX - REQ_HW, y: yOf(id) - CELL_HH, w: REQ_HW * 2, h: CELL_HH * 2, r: 8,
                    tone: tone, state: on ? 'now' : 'done'
                });
                var reqText = k.text(svg, {
                    x: RX, y: yOf(id) + 1, text: id, size: 9.5, bold: true
                });
                if (on) k.mark(reqText, 'label');
                if (waiting) {
                    var w = k.text(svg, {
                        x: RX, y: REQ[id] + CELL_HH + 24, text: '대기 (연결 없음)', size: 8.5, bold: true,
                        tone: 'warn', plate: true
                    });
                    k.mark(w, 'wait');
                }
            });

            var dOn = hot.indexOf('DB') >= 0;
            k.cell(svg, {
                x: DB.cx - DB.hw, y: DB.cy - DB.hh, w: DB.hw * 2, h: DB.hh * 2, r: 10,
                tone: step.nopool ? 'bad' : 'calm', state: dOn ? 'now' : 'done'
            });
            k.icon(svg, { x: DB.cx, y: DB.cy - 16, kind: 'disk', size: 13, op: 0.85 });
            var dbText = k.text(svg, {
                x: DB.cx, y: DB.cy + 18, text: 'DB', size: 10.5, bold: true
            });
            if (dOn) k.mark(dbText, 'label');
            var used = step.busy.filter(function (b) {
                return b;
            }).length;
            var countLabel = k.text(svg, {
                x: DB.cx, y: DB.cy + DB.hh + 24,
                text: step.nopool ? '연결 생성 ×3' : '동시 연결 ' + used + ' / 3',
                size: 8.5, bold: true, tone: step.nopool ? 'bad' : undefined, plate: true
            });
            k.mark(countLabel, 'label');
            if (dOn) k.fx(svg, { cx: DB.cx, cy: DB.cy, r: 44, kind: 'burst', tone: 'bad' });
            if (step.wait) {
                k.fx(svg, { cx: RX, cy: REQ[step.wait], r: 44, kind: 'spot', tone: 'warn' });
            }
        }
    });
})();