/**
 * 락 / 동시성 — 2.5D 시각화
 *
 * 행 두 개와 트랜잭션 둘을 놓고 공유락 · 배타락의 호환과 충돌, 대기, 데드락을 차례로 따라간다.
 * 선은 락 보유(실선) 와 락 요청(점선)이고, 블록이 단계마다 밝아지며 카메라가 따라간다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var POS = {
        A: { cx: -200, cy: 0, hw: 46, hh: 20, body: 26 },
        B: { cx: 200, cy: 0, hw: 46, hh: 20, body: 26 },
        r1: { cx: 0, cy: -66, hw: 62, hh: 22, body: 28 },
        r2: { cx: 0, cy: 66, hw: 62, hh: 22, body: 28 }
    };

    var ROW_NAME = { r1: '김민준 행', r2: '이서연 행' };

    var GOALS = [
        '공유락과 배타락이 각각 무엇을 위한 락인지',
        '어떤 락끼리 함께 쓸 수 있고 어떤 락끼리 충돌하는지',
        '충돌하면 한쪽이 대기했다가 순서대로 진행한다는 것',
        '서로 기다리는 데드락이 생기는 이유와 DB 가 푸는 방법'
    ];

    var STEPS = [
        {
            key: 'intro', name: '행과 락', kind: '원리', goal: 0,
            title: '행 하나, 트랜잭션 둘',
            body: '여러 트랜잭션이 같은 데이터를 동시에 건드리지 못하게 막는 장치가 <code>락(Lock)</code> 입니다. '
                + '김민준 행과 이서연 행을 두고 트랜잭션 A, B 가 어떻게 부딪히는지 봅니다.',
            now: ['r1'], h1: [], h2: [], w: [], stat: { A: '대기 전', B: '대기 전' },
            hud: [
                ['락 보유', '없음', ''],
                ['대기', '없음', ''],
                ['충돌', '없음', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '락은 읽기 락과 쓰기 락 두 종류로 나뉩니다. 어떤 짝이 충돌하는지가 동시성의 규칙입니다.'
            },
            wide: true
        },
        {
            key: 'shared', name: '공유락', kind: '원리', goal: 0,
            title: 'A 가 공유락(S)으로 읽습니다',
            body: '<code>SELECT … FOR SHARE</code> 는 공유락(Shared Lock, S) 을 겁니다. 읽기용 락이라 같은 행을 '
                + '다른 트랜잭션이 함께 읽어도 됩니다. 락 없는 일반 SELECT 는 MVCC 스냅샷을 읽습니다.',
            now: ['A'], h1: [['A', 'S']], h2: [], w: [], stat: { A: '읽는 중', B: '대기 전' },
            hud: [
                ['락 보유', 'A: S', 'good'],
                ['대기', '없음', ''],
                ['충돌', '없음', '']
            ],
            deltas: [
                ['+', '김민준 행에 S 락: A']
            ]
        },
        {
            key: 'compat', name: 'S 와 S', kind: '원리', goal: 1,
            title: 'B 도 S 락을 겁니다 — 호환',
            body: 'S 락끼리는 <code>호환</code> 됩니다. 읽기만 하는 트랜잭션이 여럿이어도 서로 방해하지 않아 '
                + '둘 다 곧바로 통과합니다.',
            now: ['B'], h1: [['A', 'S'], ['B', 'S']], h2: [], w: [], stat: { A: '읽는 중', B: '읽는 중' },
            hud: [
                ['락 보유', 'A: S, B: S', 'good'],
                ['대기', '없음', ''],
                ['충돌', '없음', '']
            ],
            deltas: [
                ['+', '김민준 행에 S 락: B (A 와 함께)']
            ]
        },
        {
            key: 'conflict', name: 'S 와 X 충돌', kind: '트레이드오프', goal: 1,
            title: '쓰기(X)는 누구와도 충돌합니다',
            body: 'B 가 읽기를 마쳐 S 락을 놓은 뒤 A 가 <code>UPDATE</code> 로 배타락(Exclusive Lock, X) 을 '
                + '잡습니다. 이제 B 가 다시 요청하면 읽기든 쓰기든 막혀 <code>대기</code> 합니다. '
                + 'S-X, X-S, X-X 는 모두 충돌입니다.',
            now: ['r1'], h1: [['A', 'X']], h2: [], w: [['B', 'r1']], stat: { A: '쓰는 중', B: '대기' },
            hud: [
                ['락 보유', 'A: X', 'warn'],
                ['대기', 'B', 'bad'],
                ['충돌', '1 건', 'bad']
            ],
            deltas: [
                ['-', 'B 의 S 락 해제 (읽기 끝)'],
                ['~', '김민준 행: S → X (A)'],
                ['+', 'B 의 새 요청은 락을 얻지 못하고 대기']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '쓰기가 하나라도 끼면 동시에 진행할 수 없습니다. 대기가 길어지면 응답이 느려집니다.'
            }
        },
        {
            key: 'release', name: '락 해제', kind: '원리', goal: 2,
            title: 'A 가 커밋하면 B 가 이어받습니다',
            body: 'A 의 <code>COMMIT</code> 으로 락이 풀리고, 기다리던 B 가 X 락을 얻어 <code>UPDATE</code> 를 '
                + '진행합니다. B 는 순서를 기다렸을 뿐 데이터는 꼬이지 않았습니다.',
            now: ['B'], h1: [['B', 'X']], h2: [], w: [], stat: { A: '커밋 완료', B: '쓰는 중' },
            hud: [
                ['락 보유', 'B: X', 'good'],
                ['대기', '없음', 'good'],
                ['충돌', '해소', 'good']
            ],
            deltas: [
                ['-', 'A 의 락 해제'],
                ['~', '김민준 행의 X 락: A → B']
            ]
        },
        {
            key: 'cross', name: '엇갈린 락', kind: '함정', goal: 3,
            title: '서로 다른 행을 하나씩 잠급니다',
            body: '이번에는 A 가 김민준 행에, B 가 이서연 행에 X 락을 겁니다. 서로 다른 행이라 충돌은 없습니다. '
                + '문제는 그다음 요청입니다.',
            now: ['r2'], h1: [['A', 'X']], h2: [['B', 'X']], w: [], stat: { A: '쓰는 중', B: '쓰는 중' },
            hud: [
                ['락 보유', 'A: 김민준, B: 이서연', 'warn'],
                ['대기', '없음', ''],
                ['충돌', '없음', '']
            ],
            deltas: [
                ['+', 'A 가 김민준 행 X 락'],
                ['+', 'B 가 이서연 행 X 락']
            ]
        },
        {
            key: 'deadlock', name: '데드락', kind: '함정', goal: 3,
            title: '서로의 행을 기다립니다 — 데드락',
            body: 'A 가 이서연 행을, B 가 김민준 행을 요청합니다. 각자 상대가 가진 락을 기다리니 어느 쪽도 '
                + '끝나지 못하는 <code>순환 대기</code> 입니다.',
            now: ['A', 'B'], h1: [['A', 'X']], h2: [['B', 'X']], w: [['A', 'r2'], ['B', 'r1']],
            stat: { A: '대기', B: '대기' },
            hud: [
                ['락 보유', 'A: 김민준, B: 이서연', 'warn'],
                ['대기', 'A, B', 'bad'],
                ['순환 대기', '발생', 'bad']
            ],
            deltas: [
                ['+', 'A → 이서연 행 요청'],
                ['+', 'B → 김민준 행 요청'],
                ['-', '영원히 멈춤']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: '락 순서를 트랜잭션마다 다르게 잡으면 데드락이 생깁니다. 같은 순서로 잠그면 피할 수 있습니다.'
            }
        },
        {
            key: 'victim', name: '희생자 롤백', kind: '원리', goal: 3,
            title: 'DB 가 한쪽을 롤백해 순환을 끊습니다',
            body: 'DB 가 데드락을 감지해 B 를 희생자(victim)로 골라 강제 <code>ROLLBACK</code> 합니다. '
                + 'B 의 락이 풀리면 A 가 이서연 행의 락을 얻어 계속 진행하고 커밋합니다.',
            now: ['B'], h1: [['A', 'X']], h2: [['A', 'X']], w: [], stat: { A: '계속 진행', B: '롤백' },
            hud: [
                ['락 보유', 'A: 두 행 모두', 'good'],
                ['대기', '없음', 'good'],
                ['희생자', 'B 롤백', 'bad']
            ],
            deltas: [
                ['-', 'B 롤백, 이서연 행 락 해제'],
                ['~', 'A 가 이서연 행 X 락을 얻음']
            ],
            wide: true
        }
    ];

    /**
     * 블록이 이 단계에서 어떤 상태인지 정한다. 이번 단계의 주인공이면 now,
     * 앞 단계에서 주인공이었으면 done, 아니면 idle.
     *
     * @param step 지금 단계
     * @param name 블록 이름 (A · B · r1 · r2)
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
     * 단계에 있는 선(보유 · 요청)을 한 줄 글로 풀어 돌려준다. 새로 생긴 선을 가려내는 데 쓴다.
     *
     * @param step 단계 (없으면 빈 목록)
     * @returns 선 이름 목록
     */
    function edgeKeys(step) {
        var out = [];
        if (!step) return out;
        step.h1.forEach(function (h) {
            out.push(h[0] + '>r1>' + h[1]);
        });
        step.h2.forEach(function (h) {
            out.push(h[0] + '>r2>' + h[1]);
        });
        step.w.forEach(function (w) {
            out.push(w[0] + '>' + w[1] + '>w');
        });
        return out;
    }

    /**
     * 행 위쪽(또는 아래쪽)에 적을 락 상태 글.
     *
     * @param holds 그 행의 락 목록 [[트랜잭션, 종류]]
     * @returns 락 상태 글
     */
    function holdText(holds) {
        if (!holds.length) return '락 없음';
        return holds.map(function (h) {
            return h[1] + ' 락 · ' + h[0];
        }).join(' + ');
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '락 / 동시성',
        pad: 16,
        aspect: 1.62,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '공유락(S) — 읽기용' },
            { tone: 'warn', text: '배타락(X) — 쓰기용' },
            { tone: 'bad', text: '대기 · 데드락' }
        ],

        /**
         * 김민준 · 이서연 행 두 개와 트랜잭션 A · B 를 놓고, 락 보유(실선) 와 락 요청(점선) 을 선으로 잇는다.
         * 대기 중인 트랜잭션은 빨갛게 되고 데드락 단계에서는 가운데에 터짐 효과가 난다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var old = edgeKeys(prev);
            var fade = k.ez(k.seg(t, 0.2, 0.75));

            /**
             * 트랜잭션에서 행으로 가는 선을 그린다. 새로 생긴 선은 서서히 나타난다.
             *
             * @param who 트랜잭션 이름 (A · B)
             * @param row 행 이름 (r1 · r2)
             * @param kind S · X · w(대기)
             */
            function edge(who, row, kind) {
                var a = POS[who], r = POS[row];
                var dir = who === 'A' ? 1 : -1;
                var key = who + '>' + row + '>' + kind;
                var op = old.indexOf(key) >= 0 ? 0.9 : 0.9 * fade;
                var wait = kind === 'w';
                k.link(svg, {
                    x1: a.cx + dir * (a.hw + 4), y1: a.cy + a.body / 2,
                    x2: r.cx - dir * (r.hw + 6), y2: r.cy + r.body / 2,
                    tone: wait ? 'bad' : (kind === 'S' ? 'accent' : 'warn'),
                    w: wait ? 2.2 : 3, op: op, dash: wait ? '6 5' : null
                });
            }

            step.h1.forEach(function (h) {
                edge(h[0], 'r1', h[1]);
            });
            step.h2.forEach(function (h) {
                edge(h[0], 'r2', h[1]);
            });
            step.w.forEach(function (w) {
                edge(w[0], w[1], 'w');
            });

            ['r1', 'r2'].forEach(function (id) {
                var p = POS[id];
                var holds = id === 'r1' ? step.h1 : step.h2;
                var hasX = holds.some(function (h) {
                    return h[1] === 'X';
                });
                var waited = step.w.some(function (w) {
                    return w[1] === id;
                });
                var st = stateOf(step, id);
                k.box(svg, {
                    cx: p.cx, cy: p.cy, hw: p.hw, hh: p.hh, body: p.body,
                    tone: waited ? 'bad' : (hasX ? 'warn' : (holds.length ? 'accent' : 'calm')),
                    state: st
                });
                k.text(svg, {
                    x: p.cx, y: p.cy + k.u(5), text: ROW_NAME[id], size: 11, bold: true
                });
                var above = id === 'r1';
                var lab = k.text(svg, {
                    x: p.cx, y: above ? p.cy - p.hh - k.u(16) : p.cy + p.hh + p.body + k.u(28),
                    text: holdText(holds), size: 10.5, bold: true,
                    tone: holds.length ? (hasX ? 'warn' : 'accent') : undefined, dim: !holds.length,
                    plate: true
                });
                if (prev
                    && holdText(holds) !== holdText(id === 'r1' ? prev.h1
                        : prev.h2)) k.mark(lab, 'label');
            });

            ['A', 'B'].forEach(function (id) {
                var p = POS[id];
                var wait = step.stat[id] === '대기';
                var dead = step.stat[id] === '롤백';
                k.box(svg, {
                    cx: p.cx, cy: p.cy, hw: p.hw, hh: p.hh, body: p.body,
                    tone: dead || wait ? 'bad' : (id === 'A' ? 'ok' : 'accent'),
                    state: stateOf(step, id)
                });
                k.text(svg, { x: p.cx, y: p.cy + k.u(5), text: 'Txn ' + id, size: 11, bold: true });
                var lab = k.text(svg, {
                    x: p.cx, y: p.cy + p.hh + p.body + k.u(28), text: step.stat[id], size: 10.5,
                    bold: true, tone: dead || wait ? 'bad' : undefined, plate: true
                });
                if (prev && prev.stat[id] !== step.stat[id]) k.mark(lab, 'label');
            });

            if (step.key === 'intro') k.fx(svg, {
                kind: 'spot', cx: 0, cy: POS.r1.cy + 12, r: 54, tone: 'accent'
            });
            if (step.key === 'conflict') k.fx(svg, {
                kind: 'burst', cx: POS.B.cx - 60, cy: POS.B.cy + 20, r: 18, tone: 'bad'
            });
            if (step.key === 'deadlock') k.fx(svg, {
                kind: 'burst', cx: 0, cy: 0, r: 26, tone: 'bad'
            });
            if (step.key === 'victim') k.fxCross(svg, { cx: POS.B.cx, cy: POS.B.cy + 20, r: 22 });
        }
    });
})();