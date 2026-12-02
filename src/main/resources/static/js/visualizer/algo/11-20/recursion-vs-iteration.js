/**
 * 재귀 vs 반복 — 2.5D 시각화
 *
 * 5! 를 두 방식으로 계산한다. 왼쪽에는 호출마다 쌓이는 재귀 프레임을, 오른쪽에는 변수 i 와 result 만 쓰는
 * 반복문을 놓아 사용하는 공간을 견준다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if(!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var STEPS=[
    {
        "kind": "원리",
        "frames": [],
        "iter": {
            "i": "?",
            "result": "1",
            "pre": true
        },
        "cap": "fact(5) = 5 × fact(4)",
        "cap2": "재귀는 호출마다 프레임이 스택에 쌓입니다",
        "cap3": "",
        "log": "5!를 두 가지 방식으로 계산합니다. 재귀 fact(n)은 n × fact(n - 1)을 호출하다가 fact(1)에서 멈추고, 반복문은 result에 1부터 N까지 곱합니다. 왼쪽은 호출 스택, 오른쪽은 반복문의 변수입니다.",
        "key": "intro",
        "name": "두 계산 방식",
        "goal": 0,
        "title": "fact(5) = 5 × fact(4)",
        "body": "5!를 두 가지 방식으로 계산합니다. 재귀 fact(n)은 n × fact(n - 1)을 호출하다가 fact(1)에서 멈추고, 반복문은 result에 1부터 N까지 곱합니다. 왼쪽은 호출 스택, 오른쪽은 반복문의 변수입니다.",
        "hud": [
            [
                "현재 연산",
                "두 계산 방식",
                ""
            ],
            [
                "진행",
                "1 / 8",
                ""
            ],
            [
                "스택 프레임",
                "0",
                ""
            ]
        ],
        "wide": true
    },
    {
        "kind": "원리",
        "frames": [
            {
                "t": "fact(5)",
                "note": "5 × ?",
                "hot": false
            },
            {
                "t": "fact(4)",
                "note": "4 × ?",
                "hot": true
            }
        ],
        "iter": {
            "i": "?",
            "result": "1",
            "pre": true
        },
        "cap": "호출: fact(4)",
        "cap2": "fact(3)의 결과를 기다리며 프레임이 쌓임",
        "cap3": "스택 깊이 2",
        "log": "fact(4)를 호출합니다. fact(5)는 5 × fact(4)의 결과를 기다려야 하므로 프레임이 스택에 남습니다. 스택 깊이는 2입니다.",
        "key": "step-1",
        "name": "프레임 push",
        "goal": 0,
        "title": "호출: fact(4)",
        "body": "fact(5)를 호출합니다. 첫 프레임이 스택에 생기고 스택 깊이는 1입니다.<br>fact(4)를 호출합니다. fact(5)는 5 × fact(4)의 결과를 기다려야 하므로 프레임이 스택에 남습니다. 스택 깊이는 2입니다.",
        "hud": [
            [
                "현재 연산",
                "프레임 push",
                ""
            ],
            [
                "진행",
                "2 / 8",
                ""
            ],
            [
                "스택 프레임",
                "2",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "fact(5) = 5 × fact(4) → 호출: fact(4)"
            ]
        ]
    },
    {
        "kind": "원리",
        "frames": [
            {
                "t": "fact(5)",
                "note": "5 × ?",
                "hot": false
            },
            {
                "t": "fact(4)",
                "note": "4 × ?",
                "hot": false
            },
            {
                "t": "fact(3)",
                "note": "3 × ?",
                "hot": true
            }
        ],
        "iter": {
            "i": "?",
            "result": "1",
            "pre": true
        },
        "cap": "호출: fact(3)",
        "cap2": "fact(2)의 결과를 기다리며 프레임이 쌓임",
        "cap3": "스택 깊이 3",
        "log": "fact(3)을 호출합니다. fact(4)는 4 × fact(3)의 결과를 기다려야 하므로 프레임이 스택에 남습니다. 스택 깊이는 3입니다.",
        "key": "step-2",
        "name": "재귀 하강",
        "goal": 0,
        "title": "호출: fact(3)",
        "body": "fact(3)을 호출합니다. fact(4)는 4 × fact(3)의 결과를 기다려야 하므로 프레임이 스택에 남습니다. 스택 깊이는 3입니다.",
        "hud": [
            [
                "현재 연산",
                "재귀 하강",
                ""
            ],
            [
                "진행",
                "3 / 8",
                ""
            ],
            [
                "스택 프레임",
                "3",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "호출: fact(4) → 호출: fact(3)"
            ]
        ]
    },
    {
        "kind": "원리",
        "frames": [
            {
                "t": "fact(5)",
                "note": "5 × ?",
                "hot": false
            },
            {
                "t": "fact(4)",
                "note": "4 × ?",
                "hot": false
            },
            {
                "t": "fact(3)",
                "note": "3 × ?",
                "hot": false
            },
            {
                "t": "fact(2)",
                "note": "2 × ?",
                "hot": false
            },
            {
                "t": "fact(1)",
                "note": "return 1",
                "hot": true
            }
        ],
        "iter": {
            "i": "?",
            "result": "1",
            "pre": true
        },
        "cap": "호출: fact(1)",
        "cap2": "기저 사례: 더 호출하지 않고 1을 돌려줌",
        "cap3": "스택 깊이 5",
        "log": "fact(1)은 기저 사례라 재귀 호출 없이 1을 돌려줍니다. 지금 스택에는 fact(5)부터 fact(1)까지 프레임 5개가 쌓여 있습니다. 반복문은 아직 곱셈을 시작하지 않았고 변수는 2개뿐입니다.",
        "key": "step-3",
        "name": "기저 사례",
        "goal": 1,
        "title": "호출: fact(1)",
        "body": "fact(2)를 호출합니다. fact(3)은 3 × fact(2)의 결과를 기다려야 하므로 프레임이 스택에 남습니다. 스택 깊이는 4입니다.<br>fact(1)은 기저 사례라 재귀 호출 없이 1을 돌려줍니다. 지금 스택에는 fact(5)부터 fact(1)까지 프레임 5개가 쌓여 있습니다. 반복문은 아직 곱셈을 시작하지 않았고 변수는 2개뿐입니다.",
        "hud": [
            [
                "현재 연산",
                "기저 사례",
                ""
            ],
            [
                "진행",
                "4 / 8",
                ""
            ],
            [
                "스택 프레임",
                "5",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "호출: fact(3) → 호출: fact(1)"
            ]
        ]
    },
    {
        "kind": "원리",
        "frames": [
            {
                "t": "fact(5)",
                "note": "5 × ?",
                "hot": false,
                "ret": false
            },
            {
                "t": "fact(4)",
                "note": "4 × ?",
                "hot": false,
                "ret": false
            },
            {
                "t": "fact(3)",
                "note": "3 × ?",
                "hot": false,
                "ret": false
            },
            {
                "t": "fact(2)",
                "note": "2 × ?",
                "hot": false,
                "ret": false
            },
            {
                "t": "fact(1)",
                "note": "return 1",
                "hot": true,
                "ret": true
            }
        ],
        "iter": {
            "i": "1",
            "result": "1",
            "pre": false
        },
        "cap": "fact(1) 반환 = 1",
        "cap2": "프레임을 꺼내며 결과를 위로 전달",
        "cap3": "스택 깊이 5 · 반복문 result = 1",
        "log": "fact(1)이 1을 돌려줍니다. 맨 위의 이 프레임은 반환과 함께 스택에서 빠집니다. 반복문에서 i = 1일 때 result = 1과 같은 값입니다.",
        "key": "step-4",
        "name": "반환 시작",
        "goal": 1,
        "title": "fact(1) 반환 = 1",
        "body": "fact(1)이 1을 돌려줍니다. 맨 위의 이 프레임은 반환과 함께 스택에서 빠집니다. 반복문에서 i = 1일 때 result = 1과 같은 값입니다.",
        "hud": [
            [
                "현재 연산",
                "반환 시작",
                ""
            ],
            [
                "진행",
                "5 / 8",
                ""
            ],
            [
                "스택 프레임",
                "5",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "호출: fact(1) → fact(1) 반환 = 1"
            ]
        ]
    },
    {
        "kind": "원리",
        "frames": [
            {
                "t": "fact(5)",
                "note": "5 × ?",
                "hot": false,
                "ret": false
            },
            {
                "t": "fact(4)",
                "note": "4 × ?",
                "hot": false,
                "ret": false
            },
            {
                "t": "fact(3)",
                "note": "3 × 2 = 6",
                "hot": true,
                "ret": true
            }
        ],
        "iter": {
            "i": "3",
            "result": "6",
            "pre": false
        },
        "cap": "fact(3) 반환 = 6",
        "cap2": "프레임을 꺼내며 결과를 위로 전달",
        "cap3": "스택 깊이 3 · 반복문 result = 6",
        "log": "fact(3)이 3 × 2 = 6을 돌려줍니다. 반복문에서 i = 3일 때 result = 6과 같은 값이며, 반복문은 프레임 없이 변수 두 개만 갱신했습니다.",
        "key": "step-5",
        "name": "곱셈 결과 전달",
        "goal": 1,
        "title": "fact(3) 반환 = 6",
        "body": "fact(2)가 2 × 1 = 2를 돌려줍니다. 반복문에서 i = 2일 때 result = 2와 같은 값이며, 반복문은 프레임 없이 변수 두 개만 갱신했습니다.<br>fact(3)이 3 × 2 = 6을 돌려줍니다. 반복문에서 i = 3일 때 result = 6과 같은 값이며, 반복문은 프레임 없이 변수 두 개만 갱신했습니다.",
        "hud": [
            [
                "현재 연산",
                "곱셈 결과 전달",
                ""
            ],
            [
                "진행",
                "6 / 8",
                ""
            ],
            [
                "스택 프레임",
                "3",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "fact(1) 반환 = 1 → fact(3) 반환 = 6"
            ]
        ]
    },
    {
        "kind": "원리",
        "frames": [
            {
                "t": "fact(5)",
                "note": "5 × ?",
                "hot": false,
                "ret": false
            },
            {
                "t": "fact(4)",
                "note": "4 × 6 = 24",
                "hot": true,
                "ret": true
            }
        ],
        "iter": {
            "i": "4",
            "result": "24",
            "pre": false
        },
        "cap": "fact(4) 반환 = 24",
        "cap2": "프레임을 꺼내며 결과를 위로 전달",
        "cap3": "스택 깊이 2 · 반복문 result = 24",
        "log": "fact(4)가 4 × 6 = 24를 돌려줍니다. 반복문에서 i = 4일 때 result = 24와 같은 값이며, 반복문은 프레임 없이 변수 두 개만 갱신했습니다.",
        "key": "step-6",
        "name": "스택 pop",
        "goal": 2,
        "title": "fact(4) 반환 = 24",
        "body": "fact(4)가 4 × 6 = 24를 돌려줍니다. 반복문에서 i = 4일 때 result = 24와 같은 값이며, 반복문은 프레임 없이 변수 두 개만 갱신했습니다.",
        "hud": [
            [
                "현재 연산",
                "스택 pop",
                ""
            ],
            [
                "진행",
                "7 / 8",
                ""
            ],
            [
                "스택 프레임",
                "2",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "fact(3) 반환 = 6 → fact(4) 반환 = 24"
            ]
        ]
    },
    {
        "kind": "정리",
        "frames": [],
        "iter": {
            "i": "5",
            "result": "120",
            "pre": false
        },
        "cap": "fact(5) = 120",
        "cap2": "재귀: 프레임 최대 5개 · 반복: 변수 2개",
        "cap3": "깊이 n에 비례하는 O(n) 대 O(1)",
        "log": "정리 — 두 방식 모두 120을 얻습니다. 재귀는 깊이 5만큼 스택 프레임을 썼고, 반복문은 변수 두 개로 끝났습니다. 깊이가 매우 큰 입력에서는 스택이 가득 차 스택 오버플로우가 날 수 있습니다.",
        "key": "done",
        "name": "공간 비교",
        "goal": 2,
        "title": "정리",
        "body": "fact(5)가 5 × 24 = 120을 돌려줍니다. 반복문에서 i = 5일 때 result = 120과 같은 값이며, 반복문은 프레임 없이 변수 두 개만 갱신했습니다.<br>정리 — 두 방식 모두 120을 얻습니다. 재귀는 깊이 5만큼 스택 프레임을 썼고, 반복문은 변수 두 개로 끝났습니다. 깊이가 매우 큰 입력에서는 스택이 가득 차 스택 오버플로우가 날 수 있습니다.",
        "hud": [
            [
                "현재 연산",
                "공간 비교",
                ""
            ],
            [
                "진행",
                "8 / 8",
                ""
            ],
            [
                "스택 프레임",
                "0",
                ""
            ]
        ],
        "wide": true,
        "deltas": [
            [
                "~",
                "fact(4) 반환 = 24 → 정리"
            ]
        ]
    }
];
    window.CsFlow.viz25.stage({mount:mount,title:"재귀 vs 반복",goals:["재귀 호출이 스택 프레임을 쌓는 것을 본다", "기저 사례에서 돌아오며 결과를 전달한다", "반복과 재귀가 사용하는 저장 공간을 비교한다"],steps:STEPS,legend:[{tone:'accent',text:'현재 원소'},{tone:'ok',text:'처리한 원소'}],
    /**
     * 왼쪽에 fact 호출 프레임을 아래에서 위로 쌓고 프레임 옆에 계산 상태를 적는다. 프레임이 줄면 맨 위에서
     * 아래 프레임으로 반환 선이 이어진다. 오른쪽에는 반복문의 i 와 result 값을 적는다.
     *
     * @param svg 그릴 SVG 루트
     * @param s 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 (box · text · link ...)
     */
    scene:function(svg,s,prev,t,k){
/**
         * 호출 프레임 하나를 입체 블록으로 그린다. 지금 실행 중인 프레임은 떠오른다.
         *
         * @param p 중심 좌표 [x, y]
         * @param value 블록에 적을 값
         * @param hot 지금 실행 중인 프레임인지 여부
         * @param done 처리를 마친 블록인지 여부 (이 토픽에서는 항상 false)
         */
        function node(p, value, hot, done) {
            var hw = boxHalf(value), rise = hot ? 5 * k.ez(t) : 0;
            k.box(svg, {
                cx: p[0], cy: p[1], hw: hw, hh: 22, body: 22, tone: done ? 'ok' : 'accent',
                state: hot ? 'now' : done ? 'done' : 'idle', rise: rise
            });
            k.text(svg, { x: p[0], y: p[1] - rise, text: String(value), size: 10, bold: true });
        }
        /**
         * 마름모 윗면 안에 글자가 들어가는 상자 반폭을 구한다.
         *
         * @param value 블록에 적을 값
         * @returns 상자 반폭
         */
        function boxHalf(value) { return Math.max(30, k.textW(String(value), 10) / 2 + 26); }
        /**
         * 받침을 깐 글자를 적는다. 프레임 옆 계산 상태와 반복문의 i, result 표시에 쓴다.
         *
         * @param x 정렬 기준 x
         * @param y 중심 y
         * @param value 적을 글자
         * @param anchor 가로 정렬 (없으면 가운데)
         */
        function label(x, y, value, anchor) {
            k.text(svg, { x: x, y: y, text: value, size: 10, plate: true, anchor: anchor });
        }

        var i, f, y, top, low;
        for (i = 0; i < s.frames.length; i++) {
            f = s.frames[i];
            y = 160 - i * 90;
            if (prev && i >= prev.frames.length) {
                y = k.lerp(160 - Math.max(0, prev.frames.length - 1) * 90, y, k.ez(t));
            }
            node([-190, y], f.t, f.hot, false);
            label(-190 + boxHalf(f.t) + 22, y, f.note, 'start');
        }
        node([280, -60], '반복', true, false);
        label(280, 25, 'i = ' + s.iter.i);
        label(280, 80, 'result = ' + s.iter.result);
        if (prev && s.frames.length < prev.frames.length && t < 1) {
            top = 160 - (prev.frames.length - 1) * 90;
            low = 160 - (s.frames.length - 1) * 90;
            k.link(svg, { x1: -190, y1: top, x2: -190, y2: low - 26, tone: 'ok', ring: 'ok', t: t });
        }
    }});
})();