/**
 * 프로시저와 트리거 — 2.5D 시각화
 *
 * 계좌 이체를 예로, CALL 로 명시적으로 실행하는 프로시저와 UPDATE 에 걸려 저절로 실행되는
 * 트리거(감사 로그)가 시작점과 롤백 범위에서 어떻게 다른지 따라간다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NODES = [
        ['애플리케이션', -220, 0, ['CALL transfer(100)'], ['애플리케이션', 'CALL transfer(100)']],
        ['계좌', 0, -80, ['A: 1000', 'B: 500'], ['계좌', 'A: 1000', 'B: 500', 'A: 900', 'B: 600']],
        ['감사 로그', 220, 100, [], ['감사 로그', 'UPDATE A: -100', 'UPDATE B: +100', '롤백: 기록 없음']]
    ];

    var GOALS = [
        '명시적 CALL의 실행 경로',
        'UPDATE가 트리거를 실행하는 시점',
        '실패 시 함께 롤백되는 변경'
    ];

    var STEPS = [
        {
            key: 'intro', name: '명시적 호출', kind: '원리', goal: 0,
            title: '명시적 호출',
            body: '프로시저는 CALL로 명시적으로 실행합니다.',
            hot: 0, records: {}, edges: [[0, 1]], visited: [], flow: 'CALL',
            hud: [
                ['잔액 A · B', '1000 · 500', ''],
                ['대상', '애플리케이션', ''],
                ['감사 로그', '없음', '']
            ],
            wide: true
        },
        {
            key: 'debit', name: '차감', kind: '원리', goal: 0,
            title: '차감',
            body: '같은 트랜잭션에서 A 계좌를 100 차감합니다.',
            hot: 1, records: { '1': ['A: 900', 'B: 500'] }, edges: [[0, 1]], visited: [0],
            flow: 'A -100',
            hud: [
                ['잔액 A · B', '900 · 500', ''],
                ['대상', '계좌', ''],
                ['감사 로그', '없음', '']
            ],
            wide: false
        },
        {
            key: 'credit', name: '입금', kind: '원리', goal: 1,
            title: '입금',
            body: 'B 계좌를 100 늘립니다. 오류가 나면 전체 이체를 롤백해야 합니다.',
            hot: 1, records: { '1': ['A: 900', 'B: 600'] }, edges: [], visited: [0, 1],
            flow: 'B +100',
            hud: [
                ['잔액 A · B', '900 · 600', ''],
                ['대상', '계좌', ''],
                ['감사 로그', '없음', '']
            ],
            wide: false
        },
        {
            key: 'trigger', name: '변경 이벤트', kind: '원리', goal: 1,
            title: '변경 이벤트',
            body: 'UPDATE에 연결된 트리거는 애플리케이션이 따로 호출하지 않아도 실행됩니다.',
            hot: 2,
            records: { '1': ['A: 900', 'B: 600'], '2': ['UPDATE A: -100', 'UPDATE B: +100'] },
            edges: [[1, 2]], visited: [0, 1], flow: 'AFTER UPDATE',
            hud: [
                ['잔액 A · B', '900 · 600', ''],
                ['대상', '감사 로그', ''],
                ['감사 로그', '2 건', 'good']
            ],
            wide: false
        },
        {
            key: 'rollback', name: '실패 경로', kind: '원리', goal: 2,
            title: '실패 경로',
            body: '일반적인 같은 트랜잭션의 감사 INSERT도 원본 변경과 함께 롤백됩니다.',
            hot: 1,
            records: { '1': ['A: 1000', 'B: 500'], '2': ['롤백: 기록 없음'] },
            edges: [], visited: [0, 1, 2], flow: 'ROLLBACK',
            hud: [
                ['잔액 A · B', '1000 · 500 (롤백)', 'warn'],
                ['대상', '계좌', ''],
                ['감사 로그', '롤백되어 기록 없음', 'bad']
            ],
            wide: false
        },
        {
            key: 'done', name: '호출과 자동 실행', kind: '원리', goal: 2,
            title: '호출과 자동 실행',
            body: '프로시저는 명시적 호출, 트리거는 테이블 이벤트가 시작점입니다. 숨은 부작용과 실행 비용을 확인합니다.',
            hot: 0,
            records: { '1': ['A: 900', 'B: 600'], '2': ['UPDATE A: -100', 'UPDATE B: +100'] },
            edges: [[0, 1], [1, 2]], visited: [0, 1, 2], flow: '실행 경로',
            hud: [
                ['잔액 A · B', '900 · 600', ''],
                ['대상', '애플리케이션', ''],
                ['감사 로그', '2 건', '']
            ],
            wide: true
        }
    ];

    var ROUTES = [
        [0, 1],
        [1, 2]
    ];

    /**
     * 상자 이름과 아래 행 가운데 가장 긴 글자에 맞춘 상자의 반폭.
     *
     * @param k 그리기 도구
     * @param node 상자 [이름, x, y, 첫 행, 폭을 잴 글자]
     * @returns 반폭
     */
    function halfW(k, node) {
        var w = Math.max(72, k.textW(node[0], 11) / 2 + 12);
        for (var i = 0; i < node[4].length; i++) w = Math.max(w, k.textW(node[4][i], 11) / 2 + 12);
        return w;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '프로시저와 트리거',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '이번 단계의 처리 대상' },
            { tone: 'calm', text: '다른 데이터' }
        ],

        /**
         * 애플리케이션 · 계좌 · 감사 로그 세 상자를 입체 블록으로 그리고, 각 상자 아래에 잔액과 로그 행을 적는다.
         * 호출과 변경 이벤트가 전달되는 경로는 선으로 잇는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, e, a, b, node, rows, row, x, y, w, hot, label, rise, progress, px, py, active,
                x1,
                x2;
            for (i = 0; i < ROUTES.length; i++) {
                e = ROUTES[i];
                active = JSON.stringify(step.edges).indexOf(JSON.stringify(e)) >= 0;
                a = NODES[e[0]];
                b = NODES[e[1]];
                x1 = a[1] + halfW(k, a);
                x2 = b[1] - halfW(k, b);
                k.link(svg, { x1: x1, y1: a[2], x2: x2, y2: b[2],
                    tone: active ? 'accent' : 'calm', t: active ? k.ez(k.seg(t, 0.08, 0.92)) : null,
                    op: active ? 0.8 : 0.22, dash: active ? null : '5 5' });
                if (active && t < 1) {
                    progress = k.ez(k.seg(t, 0.08, 0.92));
                    px = k.lerp(x1, x2, progress);
                    py = k.lerp(a[2], b[2], progress) - 20;
                    k.text(svg, { x: px, y: py, text: step.flow, size: 11, bold: true, plate: true,
                        op: 1 - k.ez(k.seg(t, 0.82, 1)) });
                }
            }
            var rowGap = k.textW('가', 11) * 1.3;
            for (i = 0; i < NODES.length; i++) {
                node = NODES[i];
                x = node[1];
                y = node[2];
                rows = step.records[i] || node[3];
                hot = step.hot === i;
                w = halfW(k, node);
                rise = hot ? 10 * k.back(k.seg(t, 0.15, 0.85)) : 0;
                k.box(svg, { cx: x, cy: y, hw: w, hh: 22, body: 30,
                    tone: hot ? 'accent' : 'calm',
                    state: hot ? 'now' : (step.visited.indexOf(i) >= 0 ? 'done' : 'idle'),
                    rise: rise });
                k.text(svg, { x: x, y: y + 3 - rise, text: node[0], size: 11, bold: true });
                for (row = 0; row < rows.length; row++) {
                    label = k.text(svg, {
                        x: x, y: y + 78 + row * rowGap, text: rows[row], size: 11, plate: true
                    });
                    var was = prev && (prev.records[i] || node[3]);
                    if (hot || (prev && JSON.stringify(rows) !== JSON.stringify(was))) {
                        k.mark(label, 'label');
                    }
                }
            }
        }
    });
})();