/**
 * 전문 검색 — 2.5D 시각화
 *
 * 문서 여섯 개로 역색인을 만들고 단어 조회와 목록 교집합으로 검색한다. 같은 질문을 LIKE 로
 * 던졌을 때와 견주고, 아래 줄에서 문장이 토큰 · 불용어 · 어간 추출을 거쳐 tsvector 가 되는 과정을 본다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var DOCS = ['fat cat', 'fat rat', 'cat ate rat', 'big fat cat', 'dog ran', 'big dog'];
    var WORDS = ['ate', 'big', 'cat', 'dog', 'fat', 'ran', 'rat'];
    var COL_GAP = 28;
    var TOP = -110, PITCH = 36, CH = 30;

    var PIPE = [
        { name: '토큰', out: 'a · fat · cats' },
        { name: '불용어', out: 'fat · cats' },
        { name: '어간', out: 'fat · cat' },
        { name: 'tsvector', out: '\'cat\':3 \'fat\':2' }
    ];

    var HEAD_Y = -168, PIPE_Y = 232, PIPE_GAP = 34;

    var GOALS = [
        '역색인이 단어에서 문서 목록을 찾는 구조라는 것',
        '검색이 색인 조회와 목록 교집합으로 끝나는 과정',
        'LIKE 가 문서를 모두 훑는 것과의 차이',
        '토큰 · 불용어 · 어간 추출을 거쳐 tsvector 가 되는 과정'
    ];

    var STEPS = [
        {
            key: 'docs', name: '문서', kind: '원리', goal: 0,
            title: '문서 여섯 개가 있습니다',
            body: '역색인(inverted index)은 단어를 키로 하고 그 단어가 나오는 문서의 목록을 값으로 저장한 구조입니다. 전문 '
                + '검색(full-text search)은 이 구조 덕분에 문서를 하나씩 훑지 않고 단어가 든 문서를 찾습니다. 왼쪽의 짧은 문서 6개로 색인을 '
                + '만들어 봅니다. 내용은 설명을 위한 예시입니다.',
            hot: 'DOCS', idx: false, hl: [], docsHl: [], res: [],
            hud: [
                ['문서', '6개', ''],
                ['색인', '없음', ''],
                ['결과', '—', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '책 뒤의 찾아보기처럼 "단어 → 나온 쪽" 표를 미리 만들어 두는 것이 역색인입니다.'
            },
            wide: true
        },
        {
            key: 'build', name: '색인 만들기', kind: '원리', goal: 0,
            title: '단어마다 문서 목록을 모읍니다',
            body: '문서를 하나씩 읽으며 단어를 색인에 넣고 그 단어가 나온 문서 번호를 적습니다. 문서를 모두 처리하면 서로 다른 단어 7개마다 문서 목록이 '
                + '만들어집니다. 이 목록을 포스팅 리스트(posting list)라 하고, 단어는 정렬된 순서로 보관해 빠르게 찾습니다.',
            hot: 'INDEX', idx: true, hl: [], docsHl: [], res: [],
            hud: [
                ['문서', '6개 처리', 'good'],
                ['색인 단어', '7개', 'good'],
                ['포스팅 리스트', '단어마다 1개', '']
            ],
            deltas: [
                ['+', '색인에 단어 7개가 생김'],
                ['+', '단어마다 문서 번호 목록']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: 'PostgreSQL 에서는 tsvector 열에 GIN 인덱스를 만들면 이런 역색인이 만들어집니다.'
            },
            wide: true
        },
        {
            key: 'lookup', name: 'cat 검색', kind: '원리', goal: 1,
            title: '색인에서 단어를 한 번 찾습니다',
            body: '<code>cat</code> 이 든 문서를 찾으려면 색인에서 cat 을 찾아 목록 <code>D1 D3 D4</code> 를 바로 '
                + '얻습니다. 문서 6개를 모두 읽어 보지 않아도 됩니다.',
            hot: 'RESULT', idx: true, hl: ['cat'], docsHl: [1, 3, 4], res: [1, 3, 4],
            hud: [
                ['검색어', 'cat', ''],
                ['색인 조회', '1번', 'good'],
                ['결과 문서', 'D1 D3 D4', 'good']
            ],
            deltas: [
                ['~', '결과: 비어 있음 → D1 D3 D4'],
                ['+', '문서를 하나씩 훑지 않음']
            ]
        },
        {
            key: 'and', name: 'fat & cat', kind: '원리', goal: 1,
            title: '두 단어는 목록의 교집합입니다',
            body: '두 단어가 모두 든 문서는 두 목록의 교집합입니다. fat 의 목록 <code>1 2 4</code> 와 cat 의 목록 <code>1 3 '
                + '4</code> 에 모두 있는 <code>D1</code> 과 <code>D4</code> 가 결과입니다. 목록이 정렬되어 있어 합치기도 '
                + '빠릅니다.',
            hot: 'INDEX', idx: true, hl: ['fat', 'cat'], docsHl: [1, 4], res: [1, 4],
            hud: [
                ['검색어', 'fat & cat', ''],
                ['색인 조회', '2번', 'good'],
                ['결과 문서', 'D1 D4', 'good']
            ],
            deltas: [
                ['~', '결과: D1 D3 D4 → D1 D4'],
                ['+', '두 목록을 합쳐 처리']
            ]
        },
        {
            key: 'like', name: 'LIKE 와 비교', kind: '트레이드오프', goal: 2,
            title: "LIKE '%cat%' 은 문서를 모두 검사합니다",
            body: 'B-Tree 인덱스는 값을 정렬해 두므로 앞이 정해진 패턴은 쓸 수 있지만, <code>LIKE \'%cat%\'</code> 처럼 %로 '
                + '시작하면 정렬 순서를 쓸 수 없습니다. 그래서 문서를 하나씩 모두 검사하고, 전문 검색은 일치하는 문서 위주로 접근합니다. 문서가 많을수록 '
                + '차이가 커집니다.',
            hot: 'DOCS', idx: true, hl: [], docsHl: [], res: [1, 3, 4], scan: true,
            hud: [
                ['LIKE', '문서 6개 모두 검사', 'bad'],
                ['전문 검색', '문서 3개만 접근', 'good'],
                ['차이', '문서가 많을수록 커짐', 'warn']
            ],
            deltas: [
                ['-', "LIKE '%cat%': 앞이 % 라 B-Tree 를 못 씀"],
                ['+', '색인: 일치한 문서 위주']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '부분 문자열 검색을 빠르게 하려면 pg_trgm 같은 별도 인덱스를 씁니다.'
            }
        },
        {
            key: 'normalize', name: '정규화', kind: '원리', goal: 3,
            title: '문장을 정규화한 단어로 바꿉니다',
            body: '전문 검색은 글을 글자 그대로 저장하지 않습니다. 먼저 <code>토큰</code> 으로 나누고, a · on · it 처럼 흔한 '
                + '<code>불용어</code> 를 빼고, cats 를 cat 으로 맞추는 <code>어간 추출(stemming)</code> 을 합니다. '
                + '어떤 규칙을 쓸지는 텍스트 검색 설정에 따라 다릅니다.',
            hot: 'P2', pipe: 3, idx: true, hl: [], docsHl: [], res: [1, 4], dim: true,
            hud: [
                ['토큰', '3개', ''],
                ['불용어', 'a 제거', 'good'],
                ['어간 추출', 'cats → cat', 'good']
            ],
            deltas: [
                ['-', '불용어 a 를 색인에서 뺌'],
                ['~', 'cats → cat']
            ]
        },
        {
            key: 'tsvector', name: 'tsvector', kind: '원리', goal: 3,
            title: '단어와 위치의 목록이 tsvector 입니다',
            body: '정규화된 단어를 정렬해 모으고 단어마다 위치를 함께 적은 결과가 <code>tsvector</code> 입니다. 검색어도 같은 방식으로 '
                + '정규화해 <code>tsquery</code> 로 만들고, <code>tsvector @@ tsquery</code> 가 일치 여부를 '
                + '판단합니다. 이 문장은 fat 과 cat 이 모두 있어 결과가 참입니다.',
            hot: 'P3', pipe: 4, idx: true, hl: [], docsHl: [], res: [1, 4], dim: true,
            hud: [
                ['tsvector', "'cat':3 'fat':2", ''],
                ['tsquery', 'fat & cat', ''],
                ['@@ 결과', '참(t)', 'good']
            ],
            deltas: [
                ['+', '단어마다 위치를 함께 저장'],
                ['+', '검색어도 tsquery 로 정규화']
            ]
        },
        {
            key: 'rule', name: '정리', kind: '원리', goal: 3,
            title: '색인을 찾고 목록을 합치는 일',
            body: '전문 검색은 텍스트를 토큰으로 나누고 불용어를 빼고 어간을 추출해 tsvector 로 만들고, 검색어도 tsquery 로 정규화해 '
                + '일치시킵니다. 역색인 덕분에 모든 문서를 훑지 않고 일치하는 문서 위주로 접근합니다. LIKE 는 글자 그대로의 부분 일치라는 점이 다릅니다.',
            hot: null, pipe: 4, idx: true, hl: [], docsHl: [], res: [1, 4],
            hud: [
                ['검색', '색인 조회 + 목록 합치기', 'good'],
                ['정규화', '불용어 · 어간', ''],
                ['색인', 'GIN', '']
            ],
            deltas: [
                ['+', '일치하는 문서 위주로 접근'],
                ['+', '단어 단위 정규화와 순위']
            ]
        }
    ];

    /**
     * 단어가 나온 문서 번호 목록을 만든다.
     *
     * @param w 단어
     * @returns 문서 번호(1부터) 배열
     */
    function postings(w) {
        var out = [];
        DOCS.forEach(function (d, i) {
            if (d.split(' ').indexOf(w) >= 0) out.push(i + 1);
        });
        return out;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '전문 검색',
        pad: 16,
        aspect: 1.2,
        minW: 600,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'ok', text: '일치한 단어 · 문서' },
            { tone: 'warn', text: 'LIKE 가 훑는 문서' },
            { tone: 'accent', text: '정규화 단계' }
        ],

        /**
         * 문서 · 역색인 · 결과 세 열과 그 아래 정규화 줄(토큰 → 불용어 제거 → 어간 추출 → tsvector)을 그린다.
         * 찾는 단어의 색인 줄과 일치한 문서를 밝히고, LIKE 단계에서는 문서 전체를 훑는 표시를 한다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var dw = Math.ceil(k.textW('D4  big fat cat', 8.5)) + 24;
            var wordW = Math.ceil(k.textW('ate', 8.5)) + 24;
            var postW = Math.ceil(k.textW('D1 D3 D4', 8.5)) + 8;
            var idxW = wordW + 8 + postW;
            var COL = {
                docs: -(idxW / 2 + COL_GAP + dw / 2), idx: 0, res: idxW / 2 + COL_GAP + dw / 2
            };
            var cols = [
                { id: 'DOCS', cx: COL.docs, name: '문서 6개', tone: 'accent' },
                { id: 'INDEX', cx: COL.idx, name: '역색인', tone: 'ok' },
                { id: 'RESULT', cx: COL.res, name: '결과', tone: 'warn' }
            ];

            /**
             * 열 머리 상자의 상태. 지금 단계의 열이면 now, 흐려진 단계면 idle, 그 외는 done.
             *
             * @param id 열 이름 (DOCS · INDEX · RESULT)
             * @returns 상자 상태
             */
            var state = function (id) {
                return step.hot === id ? 'now' : (step.dim ? 'idle' : 'done');
            };
            cols.forEach(function (c) {
                k.box(svg, {
                    cx: c.cx, cy: HEAD_Y, hw: 80, hh: 24, body: 22, tone: c.tone, state: state(c.id)
                });
                k.text(svg, {
                    x: c.cx, y: HEAD_Y + 1, text: c.name, size: 10, bold: true, dim: step.dim
                });
            });

            DOCS.forEach(function (d, i) {
                var y = TOP + i * PITCH, hit = step.docsHl.indexOf(i + 1) >= 0;
                k.cell(svg, {
                    x: COL.docs - dw / 2, y: y, w: dw, h: CH, r: 4,
                    tone: step.scan ? 'warn' : (hit ? 'ok' : 'calm'),
                    state: step.scan || hit ? 'now' : 'done'
                });
                var dt = k.text(svg, {
                    x: COL.docs - dw / 2 + 12, y: y + CH / 2, text: 'D' + (i + 1) + '  ' + d,
                    size: 8.5, bold: true, anchor: 'start', dim: step.dim
                });
                if (hit && step.hot === 'RESULT') k.mark(dt, 'label');
            });
            if (step.scan) {
                k.text(svg, {
                    x: COL.docs, y: TOP + 6 * PITCH + 14, text: '6개 모두 검사',
                    size: 9, bold: true, tone: 'warn', plate: true
                });
            }

            var hlText = null;
            if (!step.idx) {
                k.text(svg, { x: COL.idx, y: TOP + 40, text: '아직 색인이 없다', size: 8.5, dim: true });
            } else {
                WORDS.forEach(function (w, i) {
                    var y = TOP + i * PITCH, hit = step.hl.indexOf(w) >= 0;
                    k.cell(svg, {
                        x: -idxW / 2, y: y, w: wordW, h: CH, r: 4, tone: hit ? 'ok' : 'calm',
                        state: hit ? 'now' : 'done'
                    });
                    k.text(svg, {
                        x: -idxW / 2 + wordW / 2, y: y + CH / 2, text: w, size: 8.5, bold: true,
                        dim: step.dim
                    });
                    var p = k.text(svg, {
                        x: -idxW / 2 + wordW + 8, y: y + CH / 2, anchor: 'start', size: 8.5,
                        bold: hit,
                        tone: hit ? 'ok' : undefined,
                        text: postings(w).map(function (n) {
                            return 'D' + n;
                        }).join(' '), dim: step.dim
                    });
                    if (hit && !hlText) hlText = p;
                });
            }

            var firstRes = null;
            step.res.forEach(function (n, i) {
                var y = TOP + i * PITCH;
                k.cell(svg, {
                    x: COL.res - dw / 2, y: y, w: dw, h: CH, r: 4, tone: 'ok',
                    state: step.dim ? 'idle' : 'now'
                });
                var r = k.text(svg, {
                    x: COL.res - dw / 2 + 12, y: y + CH / 2, text: 'D' + n + '  ' + DOCS[n - 1],
                    size: 8.5, bold: true, anchor: 'start', dim: step.dim
                });
                if (!firstRes) firstRes = r;
            });
            if (step.key === 'like') {
                var cmp = k.text(svg, {
                    x: COL.res, y: TOP + step.res.length * PITCH + 14, text: '색인으로 3개만 접근',
                    size: 9, bold: true, tone: 'ok', plate: true
                });
                k.mark(cmp, 'label');
            }
            if (step.hot === 'RESULT' && hlText) k.mark(hlText, 'label');
            if (step.hot === 'INDEX' && firstRes) k.mark(firstRes, 'label');

            if (!step.pipe) return;
            var hws = PIPE.map(function (p) {
                return Math.max(44, Math.ceil(k.textW(p.name, 9) / 2)
                    + 26, Math.ceil(k.textW(p.out, 8.5) / 2) + 8);
            });
            var px = [], total = 3 * PIPE_GAP, i;
            hws.forEach(function (h) {
                total += 2 * h;
            });
            var cur = -total / 2;
            for (i = 0; i < hws.length; i++) {
                px.push(cur + hws[i]);
                cur += 2 * hws[i] + PIPE_GAP;
            }
            k.text(svg, {
                x: 0, y: PIPE_Y - 54, text: "문장  'a fat cats'", size: 9, bold: true, plate: true
            });
            PIPE.forEach(function (p, i) {
                if (i >= step.pipe) return;
                var id = 'P' + i;
                k.box(svg, {
                    cx: px[i], cy: PIPE_Y, hw: hws[i], hh: 24, body: 20, tone: 'accent',
                    state: step.hot === id ? 'now' : 'done'
                });
                k.text(svg, { x: px[i], y: PIPE_Y + 1, text: p.name, size: 9, bold: true });
                var out = k.text(svg, {
                    x: px[i], y: PIPE_Y + 24 + 20 + 34, text: p.out, size: 8.5, bold: true,
                    tone: 'accent', plate: true
                });
                if (step.hot === id) k.mark(out, 'label');
                if (i > 0) {
                    k.link(svg, {
                        x1: px[i - 1] + hws[i - 1] + 3, y1: PIPE_Y + 8, x2: px[i] - hws[i] - 3,
                        y2: PIPE_Y + 8,
                        arrow: 'end', head: 8, tone: 'accent', w: 2, op: 0.8
                    });
                }
            });
            if (step.hot === 'P3') {
                var q = k.text(svg, {
                    x: 0, y: PIPE_Y + 24 + 20 + 76,
                    text: "to_tsquery('fat & cat') @@ tsvector  →  t",
                    size: 9, bold: true, tone: 'ok', plate: true
                });
                k.mark(q, 'label');
            }
        }
    });
})();