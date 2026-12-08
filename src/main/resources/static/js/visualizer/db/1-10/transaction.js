/**
 * 트랜잭션 — 2.5D 시각화
 *
 * 두 계좌 사이의 20,000원 송금을 한 트랜잭션으로 묶고, 위쪽 사슬(BEGIN → UPDATE → COMMIT · ROLLBACK)을
 * 따라가며 중간 상태, 실패와 되돌림, 커밋, 정전 뒤의 디스크를 ACID 네 성질로 읽는다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var ACC = {
        A: { cx: -125, name: '김민준' },
        B: { cx: 125, name: '이서연' },
        hw: 56, hh: 24, body: 30
    };

    var AIR = { x: 0, y: -50 };

    var RAIL = [
        { id: 'r0', cx: -150, cy: -170, name: 'BEGIN', tone: 'accent' },
        { id: 'r1', cx: 0, cy: -170, name: 'UPDATE ①', tone: 'accent' },
        { id: 'r2', cx: 150, cy: -170, name: 'UPDATE ②', tone: 'accent' },
        { id: 'rc', cx: 150, cy: -110, name: 'COMMIT', tone: 'ok' },
        { id: 'rr', cx: 0, cy: -110, name: 'ROLLBACK', tone: 'bad' }
    ];

    var RAIL_HW = 66, RAIL_HH = 18, RAIL_BODY = 18;
    var READER = { cx: 0, cy: 165 };
    var DISK = { cx: 0, cy: 160 };

    var LETTERS = [
        ['A', '원자성'],
        ['C', '일관성'],
        ['I', '고립성'],
        ['D', '지속성']
    ];

    var GOALS = [
        '트랜잭션이 SQL 여러 개를 한 묶음으로 다루는 것',
        '커밋 전의 중간 상태는 다른 트랜잭션에 보이지 않는다는 것(고립성)',
        '중간에 실패하면 이미 한 일도 전부 되돌아간다는 것(원자성)',
        '커밋하면 합계가 지켜지고(일관성) 정전에도 남는다는 것(지속성)'
    ];

    var STEPS = [
        {
            key: 'begin', name: 'BEGIN', kind: '원리', goal: 0,
            title: '송금 하나를 트랜잭션으로 묶습니다',
            body: '김민준이 이서연에게 20,000원을 보냅니다. <code>BEGIN</code> 으로 트랜잭션을 시작합니다. '
                + '이 시점부터 <code>COMMIT</code> 전까지의 변경은 임시 상태입니다.',
            now: ['r0'], bal: [50000, 30000], temp: [false, false], tok: null,
            hud: [
                ['김민준', '50,000', ''],
                ['이서연', '30,000', ''],
                ['합계', '80,000', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '여러 SQL 문을 하나의 작업 단위로 묶은 것이 트랜잭션입니다. 지켜야 할 성질이 ACID 입니다.'
            },
            wide: true
        },
        {
            key: 'debit', name: '출금', kind: '원리', goal: 0,
            title: '출금만 끝난 중간 상태',
            body: '<code>UPDATE</code> 로 김민준 잔액이 50,000 에서 30,000 으로 줄었습니다(임시 반영). '
                + '빠진 20,000원은 아직 누구의 잔액도 아니라 공중에 떠 있습니다.',
            now: ['A', 'r1'], bal: [30000, 30000], temp: [true, false],
            tok: { from: 'A', to: 'AIR' },
            hud: [
                ['김민준', '30,000 (임시)', 'warn'],
                ['이서연', '30,000', ''],
                ['공중의 돈', '20,000', 'warn']
            ],
            deltas: [
                ['~', '김민준: 50,000 → 30,000 (임시)'],
                ['+', '20,000원이 공중에 뜸']
            ]
        },
        {
            key: 'isolation', name: '고립', kind: '원리', goal: 1,
            title: '다른 트랜잭션은 중간 상태를 못 봅니다',
            body: '이때 다른 트랜잭션 B 가 김민준 잔액을 읽으면 임시값 30,000 이 아니라 '
                + '<code>커밋된 값 50,000</code> 이 보입니다. 이것이 고립성(Isolation) 입니다.',
            now: ['rd'], bal: [30000, 30000], temp: [true, false], tok: { from: 'AIR', to: 'AIR' },
            reader: true,
            hud: [
                ['김민준 (A 의 시점)', '30,000 (임시)', 'warn'],
                ['김민준 (B 가 읽음)', '50,000', 'good'],
                ['공중의 돈', '20,000', 'warn']
            ],
            deltas: [
                ['+', 'B 가 읽은 값: 50,000'],
                ['-', '커밋 전 값은 보이지 않음']
            ]
        },
        {
            key: 'fail', name: '입금 실패', kind: '함정', goal: 2,
            title: '두 번째 UPDATE 가 실패합니다',
            body: '이서연의 계좌가 정지 상태라 입금할 수 없습니다. 첫 번째 UPDATE 는 이미 반영됐는데 '
                + '돈이 갈 곳이 없어졌습니다. 이대로 끝내면 20,000원이 사라집니다.',
            now: ['B', 'r2'], fail: true, bal: [30000, 30000], temp: [true, false],
            tok: { from: 'AIR', to: 'AIR' },
            hud: [
                ['김민준', '30,000 (임시)', 'warn'],
                ['이서연', '정지', 'bad'],
                ['공중의 돈', '20,000', 'bad']
            ],
            deltas: [
                ['-', 'UPDATE ② 실패: 계좌 정지'],
                ['-', '20,000원이 갈 곳을 잃음']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: '트랜잭션이 없으면 앞의 UPDATE 만 남아 돈이 사라집니다. 전부 성공하거나 전부 취소돼야 합니다.'
            }
        },
        {
            key: 'rollback', name: 'ROLLBACK', kind: '원리', goal: 2,
            title: 'ROLLBACK — 이미 한 일도 되돌립니다',
            body: '<code>ROLLBACK</code> 으로 김민준의 변경도 전부 취소합니다. 잔액은 시작 전과 같습니다. '
                + '이것이 원자성(Atomicity) 입니다.',
            now: ['A', 'rr'], fail: true, bal: [50000, 30000], temp: [false, false],
            tok: { from: 'AIR', to: 'A' }, undo: true,
            hud: [
                ['김민준', '50,000', 'good'],
                ['이서연', '30,000', ''],
                ['합계', '80,000', 'good']
            ],
            deltas: [
                ['~', '김민준: 30,000 → 50,000'],
                ['-', '공중의 20,000원이 돌아옴']
            ]
        },
        {
            key: 'commit', name: 'COMMIT', kind: '원리', goal: 3,
            title: '정상 계좌로 다시 하면 COMMIT',
            body: '계좌가 풀린 뒤 같은 송금을 다시 하면 두 UPDATE 가 모두 성공하고 <code>COMMIT</code> 으로 확정됩니다. '
                + '합계는 송금 전과 같은 80,000 이라 규칙이 지켜집니다(일관성).',
            now: ['B', 'rc'], committed: true, bal: [30000, 50000], temp: [false, false],
            tok: { from: 'A', to: 'B' },
            hud: [
                ['김민준', '30,000 (확정)', 'good'],
                ['이서연', '50,000 (확정)', 'good'],
                ['합계', '80,000', 'good']
            ],
            deltas: [
                ['~', '김민준: 50,000 → 30,000'],
                ['~', '이서연: 30,000 → 50,000'],
                ['+', '합계 80,000 유지']
            ],
            wide: true
        },
        {
            key: 'durable', name: '정전', kind: '원리', goal: 3,
            title: '정전이 나도 커밋은 남습니다',
            body: '커밋이 끝난 뒤 시스템이 내려가 메모리의 잔액이 사라져도, 커밋된 결과는 디스크에 기록돼 있어 '
                + '다시 올리면 그대로 복구됩니다. 지속성(Durability) 입니다.',
            now: ['disk'], committed: true, lost: true, bal: [30000, 50000], temp: [false, false],
            tok: null,
            hud: [
                ['메모리', '사라짐', 'bad'],
                ['디스크', '30,000 · 50,000', 'good'],
                ['복구', '가능', 'good']
            ],
            deltas: [
                ['-', '메모리 잔액: 정전으로 사라짐'],
                ['+', '디스크에 커밋 기록 남음']
            ]
        },
        {
            key: 'summary', name: '정리', kind: '원리', goal: 3,
            title: '네 글자가 ACID',
            body: '전부 아니면 전무(<code>원자성</code>), 규칙 유지(<code>일관성</code>), 중간 상태 '
                + '감춤(<code>고립성</code>), 커밋 뒤 영구 보존(<code>지속성</code>). 송금 하나에 네 성질이 모두 들어 있습니다.',
            now: [], committed: true, bal: [30000, 50000], temp: [false, false], tok: null,
            letters: true,
            hud: [
                ['성질', '4 가지', 'good'],
                ['커밋', '확정', 'good'],
                ['합계', '80,000', 'good']
            ],
            deltas: [
                ['+', 'A · C · I · D 가 함께 지켜져야 안전한 송금']
            ],
            wide: true
        }
    ];

    /**
     * 블록이 이 단계에서 어떤 상태인지 정한다. 이번 단계의 주인공이면 now,
     * 앞 단계에서 주인공이었으면 done, 아니면 idle.
     *
     * @param step 지금 단계
     * @param name 블록 이름
     * @returns now · done · idle
     */
    function stateOf(step, name) {
        if (step.now.indexOf(name) >= 0) return 'now';
        for (var i = 0; i < STEPS.indexOf(step); i++) {
            if (STEPS[i].now.indexOf(name) >= 0) return 'done';
        }
        return 'idle';
    }

    /**
     * 돈 표시 글.
     *
     * @param n 금액
     * @returns 천 단위 쉼표를 넣은 글
     */
    function fmt(n) {
        return Math.round(n).toLocaleString('ko-KR');
    }

    /**
     * 계좌 아래에 적는 상태 글.
     *
     * @param s 단계
     * @param who A · B
     * @returns 상태 글
     */
    function statusOf(s, who) {
        if (s.lost) return '사라짐';
        if (s.committed) return '확정';
        if (s.key === 'fail' && who === 'B') return '입금 실패';
        if (s.undo && who === 'A') return '되돌림';
        return s.temp[who === 'A' ? 0 : 1] ? '임시' : '';
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '트랜잭션',
        pad: 40,
        aspect: 1.1,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'warn', text: '임시 — 커밋 전 중간 상태' },
            { tone: 'ok', text: '확정 — COMMIT 된 값' },
            { tone: 'bad', text: '실패 · ROLLBACK · 정전' }
        ],

        /**
         * 위쪽에 BEGIN → UPDATE → COMMIT · ROLLBACK 사슬을, 가운데에 두 계좌와 20,000원 토큰을,
         * 아래쪽에 디스크를 그린다. 읽는 쪽 트랜잭션(디스크 자리에 대신 그림)과 ACID 네 글자는 필요한 단계에서만 나온다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var e = k.ez(k.seg(t, 0.15, 0.85));
            var from = prev || step;

            var chain = [[0, 1], [1, 2]];
            chain.forEach(function (c) {
                var a = RAIL[c[0]], b = RAIL[c[1]];
                k.line(svg, {
                    x1: a.cx + RAIL_HW + 2, y1: a.cy + 8, x2: b.cx - RAIL_HW - 2, y2: b.cy + 8,
                    tone: 'calm', w: 1.6, dash: '4 4', op: 0.6
                });
            });
            var fork = RAIL[2].cy + RAIL_HH + RAIL_BODY + 6, forkTo = RAIL[3].cy - RAIL_HH - 4;
            var mid = (fork + forkTo) / 2;
            var branch = [
                [150, fork, 150, forkTo],
                [150, mid, 0, mid],
                [0, mid, 0, forkTo]
            ];
            branch.forEach(function (b) {
                k.line(svg, {
                    x1: b[0], y1: b[1], x2: b[2], y2: b[3], tone: 'calm', w: 1.6, dash: '4 4',
                    op: 0.6
                });
            });
            RAIL.forEach(function (r) {
                var bad = r.id === 'r2' && step.fail;
                k.box(svg, {
                    cx: r.cx, cy: r.cy, hw: RAIL_HW, hh: RAIL_HH, body: RAIL_BODY,
                    tone: bad ? 'bad' : r.tone, state: stateOf(step, r.id)
                });
                k.text(svg, { x: r.cx, y: r.cy + k.u(3), text: r.name, size: 8.5, bold: true });
            });

            if (!step.reader) {
                var diskDone = step.key === 'durable' || step.key === 'summary';
                var diskVals = diskDone ? '30,000 · 50,000 확정' : '50,000 · 30,000 이전 값';
                k.box(svg, {
                    cx: DISK.cx, cy: DISK.cy, hw: 74, hh: 20, body: 24,
                    tone: diskDone ? 'ok' : 'calm', state: stateOf(step, 'disk')
                });
                k.icon(svg, { kind: 'disk', x: DISK.cx - 44, y: DISK.cy + k.u(8), size: 12 });
                k.text(svg, {
                    x: DISK.cx + 10, y: DISK.cy + k.u(8), text: '디스크', size: 9, bold: true
                });
                k.text(svg, {
                    x: DISK.cx, y: DISK.cy + 20 + 24 + k.u(26), text: diskVals, size: 8.5,
                    tone: diskDone ? 'ok' : undefined, dim: !diskDone, plate: true
                });
            }

            ['A', 'B'].forEach(function (who) {
                var a = ACC[who];
                var i = who === 'A' ? 0 : 1;
                var failed = step.fail && who === 'B';
                var tone = failed ? 'bad'
                    : (step.committed ? 'ok'
                        : (step.temp[i] ? 'warn' : (who === 'A' ? 'accent' : 'calm')));
                var bal = k.lerp(from.bal[i], step.bal[i], e);
                k.box(svg, {
                    cx: a.cx, cy: 0, hw: ACC.hw, hh: ACC.hh, body: ACC.body, tone: tone,
                    state: stateOf(step, who)
                });
                k.text(svg, { x: a.cx, y: k.u(5), text: a.name, size: 10.5, bold: true });
                var bl = k.text(svg, {
                    x: a.cx, y: ACC.hh + ACC.body + 34, text: step.lost ? '—' : fmt(bal) + '원',
                    size: 10, bold: true,
                    tone: tone === 'calm' || tone === 'accent' ? undefined : tone, plate: true
                });
                var sl = k.text(svg, {
                    x: a.cx, y: ACC.hh + ACC.body + 60, text: statusOf(step, who) || ' ', size: 8.5,
                    tone: failed || step.lost ? 'bad' : (step.committed ? 'ok' : 'warn'),
                    plate: !!statusOf(step, who)
                });
                if (prev && step.bal[i] !== prev.bal[i]) k.mark(bl, 'label');
                if (prev && statusOf(prev, who) !== statusOf(step, who)) k.mark(sl, 'label');
            });

            var tok = step.tok;
            if (tok && (tok.to === 'AIR' || t < 0.9)) {
                var pt = { A: { x: ACC.A.cx, y: -22 }, B: { x: ACC.B.cx, y: -22 }, AIR: AIR };
                var a0 = pt[tok.from], a1 = pt[tok.to];
                var px, py;
                if (tok.from === 'A' && tok.to === 'B') {
                    var half = e < 0.5;
                    var p0 = half ? a0 : AIR, p1 = half ? AIR : a1;
                    var u = half ? e * 2 : (e - 0.5) * 2;
                    px = k.lerp(p0.x, p1.x, u);
                    py = k.lerp(p0.y, p1.y, u);
                } else {
                    px = k.lerp(a0.x, a1.x, e);
                    py = k.lerp(a0.y, a1.y, e);
                }
                var tw = k.textW('20,000', 9) + k.u(16);
                k.cell(svg, {
                    x: px - tw / 2, y: py - k.u(10), w: tw, h: k.u(20), r: 8,
                    tone: step.fail ? 'bad' : 'warn', state: 'now', size: 9
                });
                k.text(svg, { x: px, y: py, text: '20,000', size: 9, bold: true });
            }

            if (step.reader) {
                k.box(svg, {
                    cx: READER.cx, cy: READER.cy, hw: 70, hh: 22, body: 24, tone: 'accent',
                    state: stateOf(step, 'rd')
                });
                k.text(svg, {
                    x: READER.cx, y: READER.cy + k.u(3), text: 'Txn B', size: 9.5, bold: true
                });
                k.text(svg, {
                    x: READER.cx, y: READER.cy + 22 + 24 + k.u(24), text: '읽은 값: 50,000',
                    size: 9.5, bold: true,
                    tone: 'ok', plate: true
                });
                k.text(svg, {
                    x: READER.cx, y: READER.cy + 22 + 24 + k.u(48), text: '커밋 전 값은 안 보임', size: 8.5,
                    tone: 'bad', plate: true
                });
            }

            if (step.letters) {
                LETTERS.forEach(function (l, i) {
                    var lx = -165 + i * 110;
                    k.cell(svg, {
                        x: lx - 51, y: 258, w: 102, h: 26, r: 6, tone: 'ok', state: 'now'
                    });
                    k.text(svg, { x: lx, y: 271, text: l[0] + ' ' + l[1], size: 9.5, bold: true });
                });
            }

            if (step.key === 'fail') k.fx(svg, {
                kind: 'burst', cx: ACC.B.cx, cy: -22, r: 22, tone: 'bad'
            });
            if (step.key === 'rollback') k.fxCross(svg, {
                cx: RAIL[4].cx, cy: RAIL[4].cy + 8, r: 12
            });
            if (step.key === 'commit') k.fx(svg, {
                kind: 'pop', cx: RAIL[3].cx, cy: RAIL[3].cy + 8, r: 40, tone: 'ok'
            });
            if (step.key === 'durable') k.fx(svg, {
                kind: 'burst', cx: 0, cy: 100, r: 20, tone: 'bad'
            });
        }
    });
})();