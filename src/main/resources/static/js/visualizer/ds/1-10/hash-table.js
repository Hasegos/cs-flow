/**
 * 해시 테이블 — 2.5D 시각화
 *
 * 버킷 일곱 개에 h(k) = k % 7 로 키를 넣는다. 앞 절반은 체이닝으로 충돌을 줄(연결 리스트)로 풀고,
 * 뒤 절반은 오픈 어드레싱으로 다음 빈 슬롯을 찾아 간다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var X = null;

    var GOALS = [
        '해시 함수가 키를 곧바로 버킷 번호로 바꾼다는 것',
        '충돌이 났을 때 체이닝이 줄을 늘려 푸는 방법',
        '오픈 어드레싱이 다음 빈 슬롯을 찾아 가는 방법',
        '삭제 자리에 묘비(Tombstone)를 남겨야 하는 이유'
    ];

    var STEPS = [
        {
            key: 'chain0', name: '체이닝 시작', kind: '원리', goal: 0,
            title: '비어 있는 버킷 일곱 개',
            body: '버킷이 7 개이고 해시 함수는 <code>h(k) = k % 7</code> 입니다. 키가 들어오면 이 식으로 '
                + '버킷 번호를 계산해 그 버킷으로 곧장 갑니다. 먼저 체이닝(Chaining)으로 봅니다.',
            mode: 'chain', phase: 'idle', b: [[], [], [], [], [], [], []], hot: [], tag: null,
            hud: [
                ['버킷', '7 개', ''],
                ['해시 함수', 'k % 7', ''],
                ['저장된 키', '0 개', '']
            ],
            wide: true
        },
        {
            key: 'chain1', name: '충돌 없는 삽입', kind: '원리', goal: 0,
            title: '계산한 번호의 버킷에 바로',
            body: '10 은 3 번, 22 는 1 번, 4 는 4 번 버킷입니다. 비어 있는 버킷은 노드를 바로 놓습니다. '
                + '번호 계산 한 번이면 끝이라 <code>O(1)</code> 입니다.',
            mode: 'chain', phase: 'inserted',
            b: [
                [],
                [{ k: '22', s: 'new' }],
                [],
                [{ k: '10', s: 'new' }],
                [{ k: '4', s: 'new' }],
                [],
                []
            ],
            hot: [[1, 0], [3, 0], [4, 0]],
            tag: { row: 3, text: 'h(10) = 10 % 7 = 3' },
            hud: [
                ['삽입한 키', '10 · 22 · 4', 'good'],
                ['충돌', '0 회', 'good'],
                ['저장된 키', '3 개', '']
            ],
            deltas: [
                ['+', '버킷 3: 10'],
                ['+', '버킷 1: 22'],
                ['+', '버킷 4: 4']
            ]
        },
        {
            key: 'chain2', name: '체이닝 충돌', kind: '트레이드오프', goal: 1,
            title: '같은 번호면 줄이 길어진다',
            body: '31 도 <code>31 % 7 = 3</code> 입니다. 3 번 버킷에는 이미 10 이 있으니 충돌입니다. 체이닝은 '
                + '연결 리스트 뒤에 31 을 붙입니다. 같은 버킷 안에 키가 둘 이상 줄을 섭니다.',
            mode: 'chain', phase: 'collision',
            b: [[], [{ k: '22', s: 'exist' }], [], [{ k: '10', s: 'exist' }, { k: '31', s: 'new' }],
                [{ k: '4', s: 'exist' }], [], []],
            hot: [[3, 1]],
            tag: { row: 3, text: 'h(31) = 3 → 이미 10 이 있다' },
            hud: [
                ['삽입한 키', '31', ''],
                ['충돌', '1 회', 'bad'],
                ['버킷 3 길이', '2', 'warn']
            ],
            deltas: [
                ['+', '버킷 3: 10 → 31'],
                ['-', '줄이 길수록 탐색이 느려짐']
            ]
        },
        {
            key: 'chain3', name: '체인 탐색', kind: '트레이드오프', goal: 1,
            title: '버킷 안은 차례로 비교',
            body: '31 을 찾으려면 번호 3 의 버킷으로 가서 줄을 처음부터 비교합니다. 10 은 아니고 다음 31 이 맞습니다. '
                + '평균은 <code>O(1)</code> 이지만 한 버킷에 몰리면 줄 길이만큼, 최악은 <code>O(n)</code> 입니다.',
            mode: 'chain', phase: 'search',
            b: [
                [],
                [{ k: '22', s: 'exist' }],
                [],
                [{ k: '10', s: 'search' }, { k: '31', s: 'found' }],
                [{ k: '4', s: 'exist' }],
                [],
                []
            ],
            hot: [[3, 0], [3, 1]],
            tag: { row: 3, text: '10 ≠ 31 → 다음, 31 = 31 발견' },
            hud: [
                ['찾는 키', '31', ''],
                ['비교', '2 회', 'warn'],
                ['탐색 비용', 'O(k)', 'warn']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: 'Java 의 HashMap 은 한 버킷의 줄이 8 개를 넘고 용량이 64 이상이면 줄을 Red-Black Tree 로 '
                    + '바꿉니다.'
            }
        },
        {
            key: 'open1', name: '선형 탐사', kind: '원리', goal: 2,
            title: '오픈 어드레싱: 다음 칸으로',
            body: '이번에는 줄을 만들지 않고 테이블 안에서 해결합니다. 31 의 번호 3 은 10 이 차지했으니 '
                + '<code>(h + i) % 7</code> 으로 다음 칸 4 를 봅니다. 비어 있어 31 이 들어갑니다. 이것이 선형 탐사입니다.',
            mode: 'open', phase: 'collision',
            s: [
                X, { k: '22', s: 'exist' }, X, { k: '10', s: 'probe' }, { k: '31', s: 'new' }, X, X
            ],
            probe: [3, 4], hot: [3, 4],
            tag: { at: 3, text: 'h(31) = 3 → 점유, 4 번으로' },
            hud: [
                ['삽입한 키', '31', ''],
                ['탐사', '3 → 4', 'warn'],
                ['충돌', '1 회', 'bad']
            ],
            deltas: [
                ['+', '슬롯 4: 31'],
                ['~', '시작 칸 3 은 점유, 한 칸 이동']
            ],
            wide: true
        },
        {
            key: 'open2', name: '클러스터링', kind: '함정', goal: 2,
            title: '연속으로 차면 탐사가 길어진다',
            body: '4 의 번호는 4 인데 31 이 차지하고 있어 5 로 밀립니다. 3, 4, 5 가 연달아 차서 덩어리가 생겼습니다. '
                + '덩어리에 떨어진 키는 끝까지 걸어야 해서 탐사가 점점 길어집니다. 이것이 클러스터링입니다.',
            mode: 'open', phase: 'collision',
            s: [
                X, { k: '22', s: 'exist' }, X, { k: '10', s: 'exist' }, { k: '31', s: 'probe' },
                { k: '4', s: 'new' }, X
            ],
            probe: [4, 5], hot: [4, 5],
            tag: { at: 4, text: 'h(4) = 4 → 점유, 5 번으로' },
            hud: [
                ['삽입한 키', '4', ''],
                ['탐사', '4 → 5', 'warn'],
                ['연속 점유', '3 칸', 'bad']
            ],
            deltas: [
                ['+', '슬롯 5: 4'],
                ['-', '3 ~ 5 번이 연달아 참']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '오픈 어드레싱은 테이블이 차오를수록 급격히 느려집니다. 부하율을 낮게 유지해야 합니다.'
            }
        },
        {
            key: 'open3', name: '삭제와 묘비', kind: '함정', goal: 3,
            title: '지우면 묘비를 세운다',
            body: '31 을 지우며 칸 4 를 그냥 비우면, 31 뒤로 이어져 있던 4 를 찾을 때 4 번 칸이 비어 있어 '
                + '탐사가 끊깁니다. 그래서 비우지 않고 묘비 <code>✝</code> 를 세워 "여기를 지나가라" 고 표시합니다.',
            mode: 'open', phase: 'delete',
            s: [
                X, { k: '22', s: 'exist' }, X, { k: '10', s: 'exist' }, { k: '✝', s: 'tomb' },
                { k: '4', s: 'exist' }, X
            ],
            probe: [3, 4], hot: [4], tag: { at: 4, text: '31 삭제 → ✝ 묘비' },
            hud: [
                ['지운 키', '31', 'warn'],
                ['슬롯 4', '묘비 ✝', 'warn'],
                ['탐사 사슬', '유지', 'good']
            ],
            deltas: [
                ['-', '31 삭제'],
                ['+', '슬롯 4 에 ✝']
            ]
        },
        {
            key: 'open4', name: '묘비 건너 탐색', kind: '원리', goal: 3,
            title: '묘비는 건너뛰고 계속',
            body: '4 를 찾습니다. 번호 4 는 묘비라서 건너뛰고 5 로 갑니다. 거기서 4 를 찾았습니다. '
                + '묘비 덕분에 탐사 사슬이 끊기지 않았습니다. 묘비가 쌓이면 다시 테이블을 짜 줍니다(rehash).',
            mode: 'open', phase: 'search',
            s: [
                X, { k: '22', s: 'exist' }, X, { k: '10', s: 'exist' }, { k: '✝', s: 'probe' },
                { k: '4', s: 'found' }, X
            ],
            probe: [4, 5], hot: [4, 5], tag: { at: 5, text: '✝ 건너뜀 → 4 발견' },
            hud: [
                ['찾는 키', '4', ''],
                ['탐사', '4 → 5', 'warn'],
                ['결과', '발견', 'good']
            ],
            deltas: [
                ['+', '4 는 슬롯 5 에서 발견'],
                ['-', '묘비도 탐사 거리에 포함됨']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '체이닝은 충돌을 줄로, 오픈 어드레싱은 빈 칸 찾기로 풉니다. 둘 다 평균 O(1) 이고 부하율이 성능을 정합니다.'
            }
        }
    ];

    var TONE = {
        new: 'ok', found: 'ok', probe: 'warn', search: 'warn', tomb: 'calm', exist: 'accent'
    };

    /**
     * 체이닝 버킷 i 의 자리. 세로 간격 56 은 블록과 그림자 높이 보다 커서 겹치지 않는다.
     *
     * @param i 버킷 번호
     * @returns 블록 자리 { cx, cy, hw, hh, body }
     */
    function bucket(i) {
        return { cx: -165, cy: -116 + i * 56, hw: 28, hh: 15, body: 9 };
    }

    /**
     * 버킷 i 의 줄에서 j 번째 노드 자리.
     *
     * @param i 버킷 번호
     * @param j 줄 안의 순서
     * @returns 블록 자리 { cx, cy, hw, hh, body }
     */
    function node(i, j) {
        return { cx: -90 + j * 70, cy: -116 + i * 56, hw: 26, hh: 15, body: 9 };
    }

    /**
     * 오픈 어드레싱 슬롯 i 의 자리. 가로 간격 60 은 블록 폭 54 보다 커서 겹치지 않는다.
     *
     * @param i 슬롯 번호
     * @returns 블록 자리 { cx, cy, hw, hh, body }
     */
    function slot(i) {
        return { cx: -180 + i * 60, cy: 10, hw: 27, hh: 17, body: 15 };
    }

    /**
     * 칸 하나를 그린다. 이번 단계에 짚는 칸은 솟아오르고, 키 글자는 나중에 나타난다.
     *
     * @param k 그리기 도구
     * @param svg 그릴 SVG
     * @param g 블록 자리
     * @param item { k(키), s(상태) }. 비어 있으면 null
     * @param isHot 이번 단계의 주인공 칸인지
     * @param t 0~1 진행도
     */
    function cellBox(k, svg, g, item, isHot, t) {
        var rise = isHot ? 7 * k.back(k.seg(t, 0.2, 0.9)) : 0;
        k.box(svg, {
            cx: g.cx, cy: g.cy, hw: g.hw, hh: g.hh, body: g.body,
            tone: item ? TONE[item.s] : 'accent',
            state: isHot ? 'now' : (item ? 'done' : 'idle'), rise: rise
        });
        if (item) {
            k.text(svg, {
                x: g.cx, y: g.cy - rise + 1, text: item.k, size: 11, bold: true,
                op: item.s === 'new' ? k.ez(k.seg(t, 0.45, 0.9)) : 1
            });
        } else {
            k.text(svg, { x: g.cx, y: g.cy + 1, text: '—', size: 9, dim: true });
        }
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '해시 테이블',
        pad: 16,
        aspect: 1.2,
        minW: 440,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'ok', text: '삽입 · 발견' },
            { tone: 'accent', text: '기존 항목' },
            { tone: 'warn', text: '충돌 · 탐사' },
            { tone: 'calm', text: '묘비 (Tombstone)' }
        ],

        /**
         * 체이닝 단계에서는 버킷 일곱 개와 오른쪽으로 이어진 노드 줄을, 오픈 어드레싱 단계에서는 슬롯 일곱 개와
         * 탐사 화살표를 그린다. 이번 단계에 놓이거나 읽히는 칸이 밝고, 충돌은 붉은 효과로 보인다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, j, g, a, b;
            var tagOp = k.ez(k.seg(t, 0.4, 0.85));
            var hit = null;

            if (step.mode === 'chain') {
                k.text(svg,
                    { x: -215, y: -162, text: 'CHAINING — h(k) = k % 7', size: 10.5, bold: true,
                    tone: 'accent', anchor: 'start' });
                for (i = 0; i < 7; i++) {
                    g = bucket(i);
                    var row = step.b[i];
                    for (j = 0; j < row.length; j++) {
                        a = j === 0 ? g : node(i, j - 1);
                        b = node(i, j);
                        k.link(svg, {
                            x1: a.cx + a.hw - 2, y1: a.cy, x2: b.cx - b.hw + 2, y2: b.cy,
                            tone: 'calm', op: 0.8, w: 2, head: 7
                        });
                    }
                }
                for (i = 0; i < 7; i++) {
                    g = bucket(i);
                    var occ = step.b[i].length > 0;
                    k.box(svg, {
                        cx: g.cx, cy: g.cy, hw: g.hw, hh: g.hh, body: g.body, tone: 'accent',
                        state: occ ? 'done' : 'idle'
                    });
                    k.text(svg, {
                        x: g.cx, y: g.cy + 1, text: '[' + i + ']', size: 10.5, bold: true, dim: !occ
                    });
                    for (j = 0; j < step.b[i].length; j++) {
                        var isHot = false;
                        for (var h = 0; h < step.hot.length; h++) {
                            if (step.hot[h][0] === i && step.hot[h][1] === j) isHot = true;
                        }
                        cellBox(k, svg, node(i, j), step.b[i][j], isHot, t);
                        if (isHot && !hit) hit = node(i, j);
                    }
                }
                if (step.tag) {
                    g = bucket(step.tag.row);
                    k.mark(k.text(svg, {
                        x: 36, y: g.cy + 2, text: step.tag.text, size: 10.5, bold: true,
                        tone: 'warn', plate: true,
                        anchor: 'start', wrap: 190, op: tagOp
                    }), 'label');
                }
            } else {
                k.text(svg,
                    { x: -215, y: -92, text: 'OPEN ADDRESSING — 선형 탐사 (h + i) % 7', size: 10.5,
                    bold: true, tone: 'accent', anchor: 'start' });
                for (i = 0; i < 6 && step.probe && i < step.probe.length - 1; i++) {
                    a = slot(step.probe[i]);
                    b = slot(step.probe[i + 1]);
                    k.link(svg, {
                        x1: a.cx, y1: a.cy - a.hh - 14, x2: b.cx, y2: b.cy - b.hh - 14,
                        tone: 'warn', op: 0.9, w: 2.2, head: 8
                    });
                }
                for (i = 0; i < 7; i++) {
                    g = slot(i);
                    var on = step.hot.indexOf(i) >= 0;
                    cellBox(k, svg, g, step.s[i], on, t);
                    k.text(svg, {
                        x: g.cx, y: g.cy + g.hh + g.body + 31, text: '[' + i + ']', size: 10.5,
                        dim: true
                    });
                    if (on && !hit) hit = g;
                }
                if (step.tag) {
                    g = slot(step.tag.at);
                    k.mark(k.text(svg, {
                        x: Math.max(-95, Math.min(95, g.cx)), y: g.cy - g.hh - 46,
                        text: step.tag.text, size: 10.5,
                        bold: true, tone: 'warn', plate: true, op: tagOp
                    }), 'label');
                }
            }

            if (hit) {
                if (step.phase === 'collision') {
                    k.fx(svg, { cx: hit.cx, cy: hit.cy, r: 20, kind: 'burst', tone: 'bad' });
                    k.fxCross(svg, { cx: hit.cx, cy: hit.cy, r: 7 });
                } else if (step.phase === 'inserted' || step.phase === 'search') {
                    k.fx(svg, { cx: hit.cx, cy: hit.cy, r: 22, kind: 'spot', tone: 'ok' });
                }
            }
        }
    });
})();