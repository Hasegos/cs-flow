/**
 * SQL JOIN — 2.5D 시각화
 *
 * USERS 와 ORDERS 두 표의 행을 user_id 로 잇고, 아래 결과 표에 INNER · LEFT · CROSS 결과가
 * 어떻게 쌓이는지 본다. 마지막에 세 JOIN 의 결과 행 수를 막대로 비교한다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var USERS = ['1 | 민준', '2 | 서연', '3 | 지우'];
    var ORDERS = ['101 | user 1', '102 | user 1', '103 | user 2'];

    var MATCH = [
        [0, 0],
        [0, 1],
        [1, 2]
    ];

    var NAMES = ['민준', '서연', '지우'];
    var IDS = [101, 102, 103];
    var RH = 30, PITCH = 34, LINK_GAP = 80;
    var TOP = -120, RES_Y = 70;
    var NULL_ROW = '지우 | NULL';
    var INNER_ROWS = ['민준 | 101', '민준 | 102', '서연 | 103'];
    var GOALS = [
        '사용자 키와 주문 키의 대응',
        'INNER와 LEFT의 결과 차이',
        '1:N 중복과 CROSS의 행 수'
    ];

    var STEPS = [
        {
            key: 'intro', name: '키로 연결', kind: '원리', goal: 0,
            title: '키로 연결',
            body: '<code>USERS.id = ORDERS.user_id</code> 조건으로 두 표의 행을 연결합니다.',
            users: ['done', 'done', 'done'], orders: ['done', 'done', 'done'], links: [0, 1, 2],
            hotLinks: [], rows: [], rowsNew: 0, resultState: 'idle',
            caption: 'ON users.id = orders.user_id', head: '결과 (아직 비어 있음)',
            hud: [
                ['연결 조건', 'USERS.id = ORDERS.user_id', ''],
                ['대상', 'USERS · ORDERS', ''],
                ['결과 행', '—', '']
            ],
            wide: true
        },
        {
            key: 'match', name: '첫 사용자', kind: '원리', goal: 0,
            title: '첫 사용자',
            body: '민준은 주문 101과 102에 대응하여 결과에 두 번 등장합니다.',
            users: ['now', 'idle', 'idle'], orders: ['now', 'now', 'idle'], links: [0, 1, 2],
            hotLinks: [0, 1], rows: [], rowsNew: 0, resultState: 'idle',
            caption: 'id=1 → 주문 101, 102 두 건', head: '결과 (아직 비어 있음)',
            hud: [
                ['연결 조건', 'id=1 → 주문 101, 102', ''],
                ['대상', '민준', ''],
                ['결과 행', '—', '']
            ]
        },
        {
            key: 'inner', name: 'INNER JOIN', kind: '원리', goal: 1,
            title: 'INNER JOIN',
            body: '대응하는 행만 남겨 민준 두 행과 서연 한 행을 얻습니다.',
            users: ['done', 'done', 'idle'], orders: ['done', 'done', 'done'], links: [0, 1, 2],
            hotLinks: [0, 1, 2], rows: INNER_ROWS, rowsNew: 0, resultState: 'now',
            caption: 'INNER JOIN — 짝이 있는 행만', head: '결과 3행', note: '지우는 짝이 없어 빠짐',
            hud: [
                ['조인', 'INNER', ''],
                ['대상', '결과', ''],
                ['결과 행', '3', 'good']
            ]
        },
        {
            key: 'left', name: 'LEFT JOIN', kind: '원리', goal: 1,
            title: 'LEFT JOIN',
            body: '주문 없는 지우도 보존하며 오른쪽 값은 NULL입니다.',
            users: ['done', 'done', 'now'], orders: ['done', 'done', 'done'], links: [0, 1, 2],
            hotLinks: [], rows: INNER_ROWS.concat([NULL_ROW]), rowsNew: 3, resultState: 'done',
            caption: 'LEFT JOIN — 왼쪽 행은 모두 남김', head: '결과 4행', note: '짝이 없으면 NULL',
            hud: [
                ['조인', 'LEFT', ''],
                ['대상', '결과', ''],
                ['결과 행', '4', 'good']
            ]
        },
        {
            key: 'cross', name: 'CROSS JOIN', kind: '원리', goal: 2,
            title: 'CROSS JOIN',
            body: '조건 없이 3 × 3 = 9개 조합을 만듭니다. 키로 연결한 결과와 다릅니다.',
            users: ['done', 'done', 'done'], orders: ['done', 'done', 'done'], links: [],
            hotLinks: [], cross: true, rows: [], rowsNew: 0, resultState: 'now',
            caption: 'CROSS JOIN — 조건 없이 모든 조합', head: '결과 9행 (3 × 3)',
            hud: [
                ['조인', 'CROSS', ''],
                ['대상', '결과', ''],
                ['결과 행', '9 (3 × 3)', 'warn']
            ]
        },
        {
            key: 'done', name: '결과 행 수', kind: '원리', goal: 2,
            title: '결과 행 수',
            body: 'JOIN은 집합처럼 사용자 한 행만 남기는 연산이 아닙니다. 1:N 관계는 부모 행을 반복합니다.',
            users: ['done', 'done', 'done'], orders: ['done', 'done', 'done'], links: [0, 1, 2],
            hotLinks: [], rows: [], rowsNew: 0, resultState: 'done', bars: true,
            caption: 'JOIN 종류마다 결과 행 수가 다릅니다', head: '결과 행 수 비교',
            hud: [
                ['조인', 'INNER 3 · LEFT 4 · CROSS 9', ''],
                ['대상', '결과', ''],
                ['1:N', '부모 행이 반복됨', 'warn']
            ],
            wide: true
        }
    ];

    /**
     * 표의 i 번째 행의 위쪽 y. 머리글 아래부터 쌓는다.
     *
     * @param i 행 번호
     * @returns 위쪽 y
     */
    function rowY(i) {
        return TOP + RH + 6 + i * PITCH;
    }

    /**
     * 표 한 칸을 그린다. 평면 상자와 왼쪽 정렬 글자.
     *
     * @param svg 그릴 부모 요소
     * @param k 그리기 도구 묶음(kit)
     * @param x 왼쪽 x
     * @param y 위쪽 y
     * @param w 폭
     * @param str 칸 안의 글
     * @param state now · done · idle
     * @param o 추가 옵션 { head(머리글 여부), tone(칸 톤), textTone(글자 톤) }
     * @returns 그린 글자 요소
     */
    function slot(svg, k, x, y, w, str, state, o) {
        k.cell(svg, { x: x, y: y, w: w, h: RH, r: 5, tone: o.tone || 'calm', state: state });
        return k.text(svg, {
            x: x + 10, y: y + RH / 2, anchor: 'start', text: str, size: 10, bold: !!o.head,
            tone: o.textTone, dim: state === 'idle'
        });
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'SQL JOIN',
        aspect: 1.5,
        minW: 540,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '이번 단계의 처리 대상' },
            { tone: 'warn', text: 'NULL · 조건 없는 조합' },
            { tone: 'calm', text: '다른 데이터' }
        ],

        /**
         * 위쪽에 USERS · ORDERS 표를 놓고 user_id 가 같은 행끼리 선으로 잇는다. 아래 결과 표는
         * 단계마다 INNER · LEFT 의 행, CROSS 의 9칸 격자, JOIN 별 행 수 막대 중 하나를 보인다.
         *
         * @param svg 그릴 SVG 루트
         * @param s 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, s, prev, t, k) {
            var e = k.ez(t);
            var TW = k.textW('101 | user 1', 10) + 28;
            var UX = -LINK_GAP / 2 - TW, OX = LINK_GAP / 2;
            var RES_W = Math.max(270, k.textW('결과 (아직 비어 있음)', 10) + 28);
            var RES_X = -RES_W / 2;
            var midU = UX + TW;

            MATCH.forEach(function (m, idx) {
                if (s.links.indexOf(idx) < 0) return;
                var hot = s.hotLinks.indexOf(idx) >= 0;
                k.link(svg, {
                    x1: midU + 4, y1: rowY(m[0]) + RH / 2, x2: OX - 4, y2: rowY(m[1]) + RH / 2,
                    tone: hot ? 'accent' : 'calm', op: hot ? 0.9 : 0.35,
                    arrow: hot ? 'end' : 'none',
                    t: hot && t < 1 ? e : null, ring: 'accent'
                });
            });
            if (s.cross) {
                [0, 1, 2].forEach(function (u) {
                    [0, 1, 2].forEach(function (o) {
                        k.link(svg, {
                            x1: midU + 4, y1: rowY(u) + RH / 2, x2: OX - 4, y2: rowY(o) + RH / 2,
                            tone: 'warn', op: 0.7 * e, arrow: 'none', w: 1.6
                        });
                    });
                });
            }

            slot(svg, k, UX, TOP, TW, 'USERS', 'done', { head: true });
            slot(svg, k, OX, TOP, TW, 'ORDERS', 'done', { head: true });
            USERS.forEach(function (u, i) {
                slot(svg, k, UX, rowY(i), TW, u, s.users[i], {
                    tone: s.users[i] === 'now' ? 'accent' : 'calm'
                });
            });
            ORDERS.forEach(function (o, i) {
                slot(svg, k, OX, rowY(i), TW, o, s.orders[i], {
                    tone: s.orders[i] === 'now' ? 'accent' : 'calm'
                });
            });

            var cap = k.text(svg, {
                x: 0, y: RES_Y - 28, text: s.caption, size: 10, bold: true, tone: 'accent',
                plate: true
            });
            k.mark(cap, 'label');

            slot(svg, k, RES_X, RES_Y, RES_W, s.head, s.resultState === 'idle' ? 'idle' : 'done',
                { head: true, tone: s.cross ? 'warn' : 'calm' });
            s.rows.forEach(function (row, i) {
                var fresh = i >= s.rowsNew;
                var isNull = row === NULL_ROW;
                var made = slot(svg, k, RES_X, RES_Y + RH + 6 + i * PITCH, RES_W, row,
                    fresh && s.resultState === 'now' ? 'now' : (isNull ? 'now' : 'done'),
                    {
                        tone: isNull ? 'warn' : (fresh ? 'accent' : 'calm'),
                        textTone: isNull ? 'warn' : undefined
                    });
                if (fresh || isNull) k.mark(made, 'label');
            });
            if (s.note) {
                k.text(svg, {
                    x: 0, y: RES_Y + RH + 6 + s.rows.length * PITCH + 12,
                    text: s.note, size: 10, bold: true, tone: 'warn', plate: true
                });
            }
            if (s.cross) {
                var gap = 4, gw = Math.max(82, k.textW('서연 · 101', 9) + 16);
                NAMES.forEach(function (name, u) {
                    IDS.forEach(function (id, o) {
                        var x = -(3 * gw + 2 * gap) / 2 + o * (gw + gap);
                        var y = RES_Y + RH + 6 + u * PITCH;
                        k.cell(svg, { x: x, y: y, w: gw, h: RH, r: 5, tone: 'warn', state: 'now' });
                        k.mark(k.text(svg, {
                            x: x + gw / 2, y: y + RH / 2, text: name + ' · ' + id, size: 9,
                            bold: true
                        }), 'label');
                    });
                });
            }
            if (s.bars) {
                [
                    ['INNER', 3, 'ok'],
                    ['LEFT', 4, 'accent'],
                    ['CROSS', 9, 'warn']
                ].forEach(function (b, i) {
                    var y = RES_Y + RH + 6 + i * PITCH;
                    k.text(svg, {
                        x: RES_X + 4, y: y + RH / 2, anchor: 'start', text: b[0], size: 10,
                        bold: true
                    });
                    var w = b[1] * 14 * e;
                    var bx = RES_X + k.textW('CROSS', 10) + 16;
                    k.cell(svg, {
                        x: bx, y: y + 4, w: w, h: RH - 8, r: 4, tone: b[2], state: 'done'
                    });
                    k.text(svg, {
                        x: bx + w + 8, y: y + RH / 2, anchor: 'start', text: b[1] + '행',
                        size: 10, bold: true, tone: b[2]
                    });
                });
            }
        }
    });
})();