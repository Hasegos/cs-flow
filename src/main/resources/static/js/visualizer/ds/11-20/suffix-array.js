/**
 * 접미사 배열 — 2.5D 시각화
 *
 * banana 의 접미사를 사전순으로 놓고 시작 인덱스만 모아 SA = [5, 3, 1, 0, 4, 2] 를 만든다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var STEPS = [
    {
        "layout": "build",
        "placed": 0,
        "lo": -1,
        "hi": -1,
        "mid": -1,
        "found": [],
        "pair": -1,
        "lcpAll": false,
        "cap": "",
        "cap2": "",
        "cap3": "",
        "log": "접미사 배열(suffix array)은 문자열의 모든 접미사를 사전순으로 정렬했을 때 각 접미사가 시작하는 인덱스를 차례로 적은 배열입니다. 문자열 \"banana\"의 접미사는 6개이고, 왼쪽이 시작 인덱스 순서 그대로입니다.",
        "key": "intro",
        "name": "원본 banana",
        "kind": "원리",
        "goal": 0,
        "title": "원본 banana",
        "body": "접미사 배열(suffix array)은 문자열의 모든 접미사를 사전순으로 정렬했을 때 각 접미사가 시작하는 인덱스를 차례로 적은 배열입니다. 문자열 \"banana\"의 접미사는 6개이고, 왼쪽이 시작 인덱스 순서 그대로입니다.",
        "hud": [
            [
                "현재 연산",
                "원본 banana",
                ""
            ],
            [
                "진행",
                "1 / 8",
                ""
            ],
            [
                "놓은 접미사",
                "0",
                ""
            ]
        ],
        "wide": true
    },
    {
        "layout": "build",
        "placed": 1,
        "lo": -1,
        "hi": -1,
        "mid": -1,
        "found": [],
        "pair": -1,
        "lcpAll": false,
        "cap": "사전순 1번째 · 시작 인덱스 5",
        "cap2": "SA = [5, ...]",
        "cap3": "",
        "log": "아직 놓지 않은 접미사 가운데 사전순으로 가장 앞선 것은 \"a\"(인덱스 5)입니다. 정렬 결과의 1번째 자리에 인덱스 5를 적습니다.",
        "key": "step-1",
        "name": "접미사 a",
        "kind": "원리",
        "goal": 0,
        "title": "접미사 a",
        "body": "아직 놓지 않은 접미사 가운데 사전순으로 가장 앞선 것은 \"a\"(인덱스 5)입니다. 정렬 결과의 1번째 자리에 인덱스 5를 적습니다.",
        "hud": [
            [
                "현재 연산",
                "접미사 a",
                ""
            ],
            [
                "진행",
                "2 / 8",
                ""
            ],
            [
                "놓은 접미사",
                "1",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "원본 banana → 접미사 a"
            ]
        ]
    },
    {
        "layout": "build",
        "placed": 2,
        "lo": -1,
        "hi": -1,
        "mid": -1,
        "found": [],
        "pair": -1,
        "lcpAll": false,
        "cap": "사전순 2번째 · 시작 인덱스 3",
        "cap2": "SA = [5, 3, ...]",
        "cap3": "",
        "log": "아직 놓지 않은 접미사 가운데 사전순으로 가장 앞선 것은 \"ana\"(인덱스 3)입니다. 정렬 결과의 2번째 자리에 인덱스 3을 적습니다.",
        "key": "step-2",
        "name": "접미사 ana",
        "kind": "원리",
        "goal": 0,
        "title": "접미사 ana",
        "body": "아직 놓지 않은 접미사 가운데 사전순으로 가장 앞선 것은 \"ana\"(인덱스 3)입니다. 정렬 결과의 2번째 자리에 인덱스 3을 적습니다.",
        "hud": [
            [
                "현재 연산",
                "접미사 ana",
                ""
            ],
            [
                "진행",
                "3 / 8",
                ""
            ],
            [
                "놓은 접미사",
                "2",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "접미사 a → 접미사 ana"
            ]
        ]
    },
    {
        "layout": "build",
        "placed": 3,
        "lo": -1,
        "hi": -1,
        "mid": -1,
        "found": [],
        "pair": -1,
        "lcpAll": false,
        "cap": "사전순 3번째 · 시작 인덱스 1",
        "cap2": "SA = [5, 3, 1, ...]",
        "cap3": "",
        "log": "아직 놓지 않은 접미사 가운데 사전순으로 가장 앞선 것은 \"anana\"(인덱스 1)입니다. 정렬 결과의 3번째 자리에 인덱스 1을 적습니다.",
        "key": "step-3",
        "name": "접미사 anana",
        "kind": "원리",
        "goal": 1,
        "title": "접미사 anana",
        "body": "아직 놓지 않은 접미사 가운데 사전순으로 가장 앞선 것은 \"anana\"(인덱스 1)입니다. 정렬 결과의 3번째 자리에 인덱스 1을 적습니다.",
        "hud": [
            [
                "현재 연산",
                "접미사 anana",
                ""
            ],
            [
                "진행",
                "4 / 8",
                ""
            ],
            [
                "놓은 접미사",
                "3",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "접미사 ana → 접미사 anana"
            ]
        ]
    },
    {
        "layout": "build",
        "placed": 4,
        "lo": -1,
        "hi": -1,
        "mid": -1,
        "found": [],
        "pair": -1,
        "lcpAll": false,
        "cap": "사전순 4번째 · 시작 인덱스 0",
        "cap2": "SA = [5, 3, 1, 0, ...]",
        "cap3": "",
        "log": "아직 놓지 않은 접미사 가운데 사전순으로 가장 앞선 것은 \"banana\"(인덱스 0)입니다. 정렬 결과의 4번째 자리에 인덱스 0을 적습니다.",
        "key": "step-4",
        "name": "접미사 banana",
        "kind": "원리",
        "goal": 1,
        "title": "접미사 banana",
        "body": "아직 놓지 않은 접미사 가운데 사전순으로 가장 앞선 것은 \"banana\"(인덱스 0)입니다. 정렬 결과의 4번째 자리에 인덱스 0을 적습니다.",
        "hud": [
            [
                "현재 연산",
                "접미사 banana",
                ""
            ],
            [
                "진행",
                "5 / 8",
                ""
            ],
            [
                "놓은 접미사",
                "4",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "접미사 anana → 접미사 banana"
            ]
        ]
    },
    {
        "layout": "build",
        "placed": 5,
        "lo": -1,
        "hi": -1,
        "mid": -1,
        "found": [],
        "pair": -1,
        "lcpAll": false,
        "cap": "사전순 5번째 · 시작 인덱스 4",
        "cap2": "SA = [5, 3, 1, 0, 4, ...]",
        "cap3": "",
        "log": "아직 놓지 않은 접미사 가운데 사전순으로 가장 앞선 것은 \"na\"(인덱스 4)입니다. 정렬 결과의 5번째 자리에 인덱스 4를 적습니다.",
        "key": "step-5",
        "name": "접미사 na",
        "kind": "원리",
        "goal": 1,
        "title": "접미사 na",
        "body": "아직 놓지 않은 접미사 가운데 사전순으로 가장 앞선 것은 \"na\"(인덱스 4)입니다. 정렬 결과의 5번째 자리에 인덱스 4를 적습니다.",
        "hud": [
            [
                "현재 연산",
                "접미사 na",
                ""
            ],
            [
                "진행",
                "6 / 8",
                ""
            ],
            [
                "놓은 접미사",
                "5",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "접미사 banana → 접미사 na"
            ]
        ]
    },
    {
        "layout": "build",
        "placed": 6,
        "lo": -1,
        "hi": -1,
        "mid": -1,
        "found": [],
        "pair": -1,
        "lcpAll": false,
        "cap": "사전순 6번째 · 시작 인덱스 2",
        "cap2": "SA = [5, 3, 1, 0, 4, 2]",
        "cap3": "",
        "log": "아직 놓지 않은 접미사 가운데 사전순으로 가장 앞선 것은 \"nana\"(인덱스 2)입니다. 정렬 결과의 6번째 자리에 인덱스 2를 적습니다.",
        "key": "step-6",
        "name": "접미사 nana",
        "kind": "원리",
        "goal": 2,
        "title": "접미사 nana",
        "body": "아직 놓지 않은 접미사 가운데 사전순으로 가장 앞선 것은 \"nana\"(인덱스 2)입니다. 정렬 결과의 6번째 자리에 인덱스 2를 적습니다.",
        "hud": [
            [
                "현재 연산",
                "접미사 nana",
                ""
            ],
            [
                "진행",
                "7 / 8",
                ""
            ],
            [
                "놓은 접미사",
                "6",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "접미사 na → 접미사 nana"
            ]
        ]
    },
    {
        "layout": "build",
        "placed": 6,
        "lo": -1,
        "hi": -1,
        "mid": -1,
        "found": [],
        "pair": -1,
        "lcpAll": false,
        "cap": "SA = [5, 3, 1, 0, 4, 2]",
        "cap2": "접미사 6개 · 원본 문자열은 그대로",
        "cap3": "",
        "log": "정리 — 접미사 배열은 [5, 3, 1, 0, 4, 2]입니다. 접미사 문자열을 모두 저장하지 않고 시작 인덱스만 저장하므로 결과 배열의 공간이 O(n)입니다. 단순하게 정렬해 만들면 비교 비용 때문에 O(n^2 log n)까지 걸릴 수 있어 실제로는 더 빠른 구축 알고리즘을 씁니다.",
        "key": "done",
        "name": "정렬 결과",
        "kind": "정리",
        "goal": 2,
        "title": "정렬 결과",
        "body": "정리 — 접미사 배열은 [5, 3, 1, 0, 4, 2]입니다. 접미사 문자열을 모두 저장하지 않고 시작 인덱스만 저장하므로 결과 배열의 공간이 O(n)입니다. 단순하게 정렬해 만들면 비교 비용 때문에 O(n^2 log n)까지 걸릴 수 있어 실제로는 더 빠른 구축 알고리즘을 씁니다.",
        "hud": [
            [
                "현재 연산",
                "정렬 결과",
                ""
            ],
            [
                "진행",
                "8 / 8",
                ""
            ],
            [
                "놓은 접미사",
                "6",
                ""
            ]
        ],
        "wide": true,
        "deltas": [
            [
                "~",
                "접미사 nana → 정렬 결과"
            ]
        ]
    }
];
    var FOCUS = '-240 -215 480 480';
    STEPS.forEach(function (st) { st.focus = FOCUS; });

    var SA = [5, 3, 1, 0, 4, 2];
    var WORD = 'banana';
    var LETTER_X = 70, LETTER_Y = -170;
    var LIST_X = -150, LIST_Y = -58, LIST_PITCH = 49;

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '접미사 배열 — 구축 과정',
        aspect: 1,
        minW: 0,
        goals: [
            '문자열의 각 위치에서 시작하는 접미사를 읽는다',
            '접미사를 사전순으로 놓는다',
            '문자열 대신 시작 인덱스를 결과 배열에 저장한다'
        ],
        steps: STEPS,
        legend: [{ tone: 'accent', text: '현재 원소' }, { tone: 'ok', text: '처리한 원소' }],
        /**
         * 위에는 banana 여섯 글자를 놓고, 아래에는 사전순으로 정한 접미사의 시작 인덱스를 위에서부터 쌓는다. 옆에 그 접미사 문자열을 적고, 방금 놓은 항목은 왼쪽에서 들어오며
         * 강조한다. 방금 놓은 접미사가 원본에서 어디부터인지 위쪽 글자가 같이 밝아진다.
         *
         * @param svg 그릴 SVG 루트
         * @param s 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, s, prev, t, k) {
            var cur = s.placed ? SA[s.placed - 1] : -1;
            for (var c = 0; c < 6; c++) {
                var cx = (c - 2.5) * LETTER_X;
                var inSuffix = cur >= 0 && c >= cur;
                k.box(svg, {
                    cx: cx, cy: LETTER_Y, hw: 26, hh: 17, body: 12, tone: inSuffix ? 'accent' : 'calm',
                    state: cur < 0 || inSuffix ? 'now' : 'idle'
                });
                k.text(svg, { x: cx, y: LETTER_Y + 1, text: WORD[c], size: 10, bold: true, dim: cur >= 0 && !inSuffix });
                k.text(svg, { x: cx, y: LETTER_Y + 52, text: '[' + c + ']', size: 10, dim: cur >= 0 && !inSuffix });
            }

            for (var i = 0; i < s.placed; i++) {
                var fresh = prev && i >= prev.placed;
                var y = LIST_Y + i * LIST_PITCH;
                var x = fresh ? k.lerp(-330, LIST_X, k.ez(t)) : LIST_X;
                var hot = i === s.placed - 1;
                k.box(svg, {
                    cx: x, cy: y, hw: 30, hh: 15, body: 9, tone: hot ? 'accent' : 'ok',
                    state: hot ? 'now' : 'done', rise: hot ? 5 * k.ez(t) : 0
                });
                k.text(svg, { x: x, y: y + 1 - (hot ? 5 * k.ez(t) : 0), text: String(SA[i]), size: 10, bold: true });
                var suffix = k.text(svg, {
                    x: x + 62, y: y, text: WORD.slice(SA[i]), size: 10, bold: hot, anchor: 'start', plate: true
                });
                if (hot) k.mark(suffix, 'label');
            }
            if (s.cap2) {
                k.text(svg, { x: 0, y: 232, text: s.cap2, size: 10, bold: true, tone: 'ok', plate: true });
            }
        }
    });
})();