/**
 * 정규화 — 2.5D 시각화
 *
 * 주문 표 하나를 열 머리 칸과 값 줄로 놓고, 1NF → 2NF → 3NF 로 쪼개 가며 위반한 열이 어디인지,
 * 어떻게 갈라지는지를 따라간다. 마지막에는 갈라진 표를 잇는 JOIN 선이 보인다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var HEAD = {
        order_id: ['order_', 'id'],
        product: ['product'],
        products: ['products'],
        user_name: ['user_', 'name'],
        user_grade: ['user_', 'grade']
    };

    var HY = -40;

    var TABLES = {
        raw: {
            title: '주문 (비정규형)', pk: ['order_id'],
            cols: ['order_id', 'user_name', 'user_grade', 'products'],
            rows: [['101', '김민준', 'VIP', '노트북, 마우스'], ['102', '이서연', '일반', '키보드']]
        },
        nf1: {
            title: '주문 (1NF)', pk: ['order_id', 'product'],
            cols: ['order_id', 'product', 'user_name', 'user_grade'],
            rows: [
                ['101', '노트북', '김민준', 'VIP'],
                ['101', '마우스', '김민준', 'VIP'],
                ['102', '키보드', '이서연', '일반']
            ]
        },
        ord2: {
            title: 'ORDERS (2NF)', pk: ['order_id'],
            cols: ['order_id', 'user_name', 'user_grade'],
            rows: [['101', '김민준', 'VIP'], ['102', '이서연', '일반']]
        },
        items: {
            title: 'ORDER_ITEMS', pk: ['order_id', 'product'],
            cols: ['order_id', 'product'],
            rows: [['101', '노트북'], ['101', '마우스'], ['102', '키보드']]
        },
        ord3: {
            title: 'ORDERS (3NF)', pk: ['order_id'],
            cols: ['order_id', 'user_name'],
            rows: [['101', '김민준'], ['102', '이서연']]
        },
        users: {
            title: 'USERS (3NF)', pk: ['user_name'],
            cols: ['user_name', 'user_grade'],
            rows: [['김민준', 'VIP'], ['이서연', '일반']]
        }
    };

    var GOALS = [
        '한 칸에는 값이 하나만 들어야 한다는 것(1NF)',
        '기본키 일부에만 종속되는 열을 떼어 내는 이유(2NF)',
        '이행 종속을 끊어 같은 사실을 한 곳에만 두는 것(3NF)',
        '정규화의 대가로 조회할 때 JOIN 이 늘어난다는 것'
    ];

    var STEPS = [
        {
            key: 'raw', name: '원본', kind: '원리', goal: 0,
            title: '정규화 전의 주문 표',
            body: '주문 번호, 사용자 이름과 등급, 상품이 한 표에 들어 있습니다. '
                + '<code>products</code> 열을 눈여겨보세요. 한 칸에 상품이 둘 들어 있는 행이 있습니다.',
            now: ['raw'], at: ['raw'], bad: [], tags: {},
            hud: [
                ['정규형', '비정규', 'bad'],
                ['테이블', '1 개', ''],
                ['행', '2', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '정규화는 반복되는 값을 없애 "하나만 고치면 되게" 만드는 과정입니다.'
            },
            wide: true
        },
        {
            key: 'violate1', name: '1NF 위반', kind: '함정', goal: 0,
            title: 'products 한 칸에 값이 둘',
            body: '<code>노트북, 마우스</code> 처럼 한 칸에 여러 값이 들어 있습니다. '
                + '한 칸에는 값 하나만 있어야 한다는 원자성 규칙(1NF) 을 어겼습니다.',
            now: ['raw.products'], at: ['raw'], bad: ['raw.products'],
            tags: { raw: ['✕ 한 칸에 값이 여러 개', 'bad'] },
            hud: [
                ['정규형', '비정규', 'bad'],
                ['위반', '한 칸에 여러 값', 'bad'],
                ['행', '2', '']
            ],
            deltas: [
                ['-', 'products 에 값이 둘인 행이 있음']
            ]
        },
        {
            key: 'nf1', name: '1NF', kind: '원리', goal: 0,
            title: '상품 하나에 한 행',
            body: 'products 를 쪼개 상품 하나당 한 행으로 나눴습니다(2행 → 3행). 모든 칸에 값이 하나뿐이라 '
                + '<code>1NF</code> 를 만족합니다. 기본키는 <code>(order_id, product)</code> 복합키입니다.',
            now: ['nf1'], at: ['nf1'], bad: [], tags: { nf1: ['✓ 1NF', 'ok'] },
            hud: [
                ['정규형', '1NF', 'good'],
                ['테이블', '1 개', ''],
                ['행', '3', 'warn']
            ],
            deltas: [
                ['~', '행: 2 → 3'],
                ['+', '기본키가 복합키로']
            ]
        },
        {
            key: 'violate2', name: '2NF 위반', kind: '함정', goal: 1,
            title: '키의 일부에만 매달린 열',
            body: '<code>user_name</code> 과 <code>user_grade</code> 는 product 와 상관없이 order_id 만으로 '
                + '정해집니다. 복합키의 일부에만 종속되는 <code>부분 함수 종속</code> 입니다. 그래서 김민준 · VIP 가 두 번 반복됩니다.',
            now: ['nf1.user_name', 'nf1.user_grade'], at: ['nf1'],
            bad: ['nf1.user_name', 'nf1.user_grade'], tags: { nf1: ['✕ 부분 함수 종속', 'bad'] },
            hud: [
                ['정규형', '1NF', 'warn'],
                ['위반', '부분 함수 종속', 'bad'],
                ['반복', '김민준 · VIP ×2', 'warn']
            ],
            deltas: [
                ['-', '김민준 · VIP 가 행마다 반복']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: '반복된 값은 고칠 때 한 곳만 바꾸면 서로 어긋납니다(갱신 이상).'
            }
        },
        {
            key: 'nf2', name: '2NF', kind: '원리', goal: 1,
            title: 'order_id 에만 의존하는 열을 분리',
            body: 'order_id 에만 의존하는 열을 <code>ORDERS</code> 로 떼어 냈습니다. <code>ORDER_ITEMS</code> 는 '
                + '주문과 상품의 관계만 담습니다. 이제 모든 일반 열이 각 표의 기본키 전체에 의존해 <code>2NF</code> 입니다.',
            now: ['ord2', 'items'], at: ['ord2', 'items'], bad: [],
            tags: { ord2: ['✓ 2NF', 'ok'], items: ['✓ 2NF', 'ok'] },
            hud: [
                ['정규형', '2NF', 'good'],
                ['테이블', '2 개', 'good'],
                ['반복', '해소', 'good']
            ],
            deltas: [
                ['+', 'ORDERS · ORDER_ITEMS 로 분리'],
                ['-', '김민준 · VIP 반복이 사라짐']
            ]
        },
        {
            key: 'violate3', name: '3NF 위반', kind: '함정', goal: 2,
            title: 'user_grade 는 사실 user_name 에 의존',
            body: '<code>user_grade</code> 는 주문이 아니라 사용자에 달린 값입니다. <code>order_id → user_name → '
                + 'user_grade</code> 로 돌아서 이어지는 <code>이행 종속</code> 입니다.',
            now: ['ord2.user_grade'], at: ['ord2', 'items'], bad: ['ord2.user_grade'],
            tags: { ord2: ['✕ 이행 종속', 'bad'] },
            hud: [
                ['정규형', '2NF', 'warn'],
                ['위반', '이행 종속', 'bad'],
                ['같은 사실', '주문마다 반복', 'warn']
            ],
            deltas: [
                ['-', '사용자 등급이 주문 표 안에 있음']
            ]
        },
        {
            key: 'nf3', name: '3NF', kind: '원리', goal: 2,
            title: '사용자 정보를 USERS 로 분리',
            body: '<code>ORDERS</code> 는 누가 주문했는지만, <code>USERS</code> 는 등급 정보를 담습니다. '
                + '모든 일반 열이 기본키에 직접 의존하니 <code>3NF</code> 입니다. 등급을 바꿀 때 한 곳만 고치면 됩니다.',
            now: ['users', 'ord3'], at: ['ord3', 'users', 'items'], bad: [],
            tags: { ord3: ['✓ 3NF', 'ok'], users: ['✓ 3NF', 'ok'] },
            hud: [
                ['정규형', '3NF', 'good'],
                ['테이블', '3 개', 'good'],
                ['등급 저장', '한 곳', 'good']
            ],
            deltas: [
                ['+', 'USERS 분리'],
                ['~', 'ORDERS 는 user_name 으로 참조']
            ]
        },
        {
            key: 'summary', name: '정리', kind: '트레이드오프', goal: 3,
            title: '대가는 JOIN',
            body: '표가 잘게 나뉠수록 같은 사실이 한 곳에만 남아 고치기 쉬워집니다. 대신 주문 한 건을 보려면 '
                + '<code>JOIN</code> 으로 표를 다시 이어야 합니다. 정규화와 조회 성능 사이의 트레이드오프입니다.',
            now: [], at: ['ord3', 'users', 'items'], bad: [], tags: {}, join: true,
            hud: [
                ['정규형', '3NF', 'good'],
                ['테이블', '3 개', ''],
                ['조회 시 JOIN', '2 번', 'warn']
            ],
            deltas: [
                ['+', '갱신 이상이 사라짐'],
                ['-', '조회할 때 JOIN 이 늘어남']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '읽기가 압도적으로 많은 화면은 일부러 정규화를 되돌리기도 합니다(반정규화).'
            },
            wide: true
        }
    ];

    /**
     * 블록이 이 단계에서 어떤 상태인지 정한다. 이번 단계의 주인공이면 now,
     * 앞 단계에서 주인공이었으면 done, 아니면 idle. 표 이름만 적어도 그 표의 모든 열이 해당된다.
     *
     * @param step 지금 단계
     * @param id 열 블록 이름 (표.열)
     * @returns now · done · idle
     */
    function stateOf(step, id) {
        var tbl = id.split('.')[0];

        /**
         * 단계 하나가 이 블록을 주인공으로 두었는지 본다.
         *
         * @param s 단계
         * @returns 주인공이면 true
         */
        function has(s) {
            return s.now.indexOf(id) >= 0 || s.now.indexOf(tbl) >= 0;
        }
        if (has(step)) return 'now';
        for (var i = 0; i < STEPS.indexOf(step); i++) {
            if (has(STEPS[i])) return 'done';
        }
        return 'idle';
    }

    /**
     * 열 하나의 반폭. 열 이름 두 줄과 값 가운데 가장 긴 글자에 맞춘다.
     *
     * @param k 그리기 도구
     * @param tbl 표 정의
     * @param i 열 번호
     * @returns 반폭
     */
    function colHalf(k, tbl, i) {
        var widths = HEAD[tbl.cols[i]].map(function (line) {
            return k.textW(line, 8.5);
        });
        tbl.rows.forEach(function (row) {
            widths.push(k.textW(row[i], 9));
        });
        return Math.max.apply(null, widths) / 2 + k.textW('가', 9) * 0.3;
    }

    /**
     * 표들을 왼쪽부터 나란히 놓고 전체를 가운데에 맞춘다.
     *
     * @param k 그리기 도구
     * @param names 표 이름 목록
     * @returns 표 이름마다 열의 { x(가운데), hw(반폭) } 목록
     */
    function layout(k, names) {
        var em = k.textW('가', 9), gap = em * 0.25, tableGap = em * 1.1;
        var x = 0, out = {};
        names.forEach(function (name, n) {
            if (n) x += tableGap - gap;
            out[name] = TABLES[name].cols.map(function (c, i) {
                var hw = colHalf(k, TABLES[name], i);
                var col = { x: x + hw, hw: hw };
                x += hw * 2 + gap;
                return col;
            });
        });
        names.forEach(function (name) {
            out[name].forEach(function (col) {
                col.x -= (x - gap) / 2;
            });
        });
        return out;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '정규화',
        pad: 16,
        aspect: 1.62,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '기본키(PK) 열' },
            { tone: 'bad', text: '위반한 열' },
            { tone: 'ok', text: '정규형을 만족' }
        ],

        /**
         * 표마다 열 머리를 칸으로, 값을 그 아래 줄로 그린다. 위반한 열은 빨갛게 되고 표 위에 판정이 붙는다.
         * 마지막 단계에서는 ORDERS · USERS · ORDER_ITEMS 사이에 JOIN 선이 나온다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var fade = k.ez(k.seg(t, 0.2, 0.8));
            var em = k.textW('가', 9);
            var HH = em * 1.5, rowH = em * 1.3;
            var top = HY - HH, row0 = HY + HH + em * 1.1;
            var xs = layout(k, step.at);

            step.at.forEach(function (name) {
                var tb = TABLES[name], cols = xs[name];
                var fresh = !prev || prev.at.indexOf(name) < 0;
                var op = fresh ? fade : 1;
                var left = cols[0].x - cols[0].hw;

                tb.cols.forEach(function (c, i) {
                    var id = name + '.' + c;
                    var bad = step.bad.indexOf(id) >= 0;
                    var tone = bad ? 'bad' : (tb.pk.indexOf(c) >= 0 ? 'accent' : 'calm');
                    var col = cols[i];
                    k.cell(svg, {
                        x: col.x - col.hw, y: top, w: col.hw * 2, h: HH * 2, r: 5,
                        tone: tone, state: stateOf(step, id)
                    });
                    HEAD[c].forEach(function (line, n) {
                        k.text(svg, {
                            x: col.x, y: HY + (n - (HEAD[c].length - 1) / 2) * em * 1.2,
                            text: line, size: 8.5, bold: true, op: op
                        });
                    });
                    tb.rows.forEach(function (row, r) {
                        k.text(svg, {
                            x: col.x, y: row0 + r * rowH, text: row[i], size: 9,
                            bold: bad, tone: bad ? 'bad' : undefined, op: op
                        });
                    });
                });

                k.text(svg, {
                    x: left, y: row0 + 3 * rowH + em * 0.6, text: tb.title, size: 9, bold: true,
                    anchor: 'start', plate: true
                });
                var tag = step.tags[name];
                if (tag) {
                    var warning = k.text(svg, {
                        x: left, y: top - em * 1.6, text: tag[0], size: 9, bold: true,
                        anchor: 'start',
                        tone: tag[1], plate: true
                    });
                    k.mark(warning, 'label');
                }
            });

            if (step.key === 'violate1') {
                k.fx(svg, { kind: 'spot', cx: xs.raw[3].x, cy: HY + HH, r: em * 3.2, tone: 'bad' });
            }
            if (step.key === 'violate3') {
                var uc = xs.ord2;
                k.link(svg, {
                    x1: uc[1].x, y1: top - em * 0.5, x2: uc[2].x, y2: top - em * 0.5,
                    tone: 'bad', w: 2.4, head: 8
                });
            }
            if (step.join) {
                join(xs.ord3[0].x, xs.items[0].x, top - em * 4.4, 'JOIN order_id');
                join(xs.ord3[1].x, xs.users[0].x, top - em * 2, 'JOIN user_name');
            }

            /**
             * 두 열의 머리를 위로 돌아 잇는 선과 그 위의 이름표를 그린다.
             *
             * @param x1 왼쪽 열 x
             * @param x2 오른쪽 열 x
             * @param y 가로선 y
             * @param text 이름표
             */
            function join(x1, x2, y, text) {
                [[x1, top, x1, y], [x1, y, x2, y], [x2, y, x2, top]].forEach(function (p) {
                    k.line(svg, { x1: p[0], y1: p[1], x2: p[2], y2: p[3], tone: 'warn', w: 2 });
                });
                k.text(svg, {
                    x: (x1 + x2) / 2, y: y - em * 0.8, text: text, size: 9, bold: true, tone: 'warn'
                });
            }
        }
    });
})();