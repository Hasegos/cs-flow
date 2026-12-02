/**
 * 그리디 — 2.5D 시각화
 *
 * 860원을 큰 동전부터 거슬러 주는 과정을 보여준다. 위 줄에 동전 종류 넷을 놓고,
 * 아래 줄에 지금까지 고른 동전을 차례로 쌓으며 남은 금액을 적는다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if(!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var STEPS=[
    {
        "type": "intro",
        "remaining": 860,
        "picked": [],
        "coin": null,
        "log": "860원을 큰 동전부터 그리디하게 거슬러 주는 과정을 따라갑니다.",
        "key": "intro",
        "name": "860원 시작",
        "kind": "원리",
        "goal": 0,
        "title": "860원 시작",
        "body": "860원을 큰 동전부터 그리디하게 거슬러 주는 과정을 따라갑니다.",
        "hud": [
            [
                "현재 연산",
                "860원 시작",
                ""
            ],
            [
                "진행",
                "1 / 7",
                ""
            ],
            [
                "남은 금액",
                "860",
                ""
            ]
        ],
        "wide": true
    },
    {
        "type": "pick",
        "coin": 500,
        "remaining": 360,
        "picked": [
            500
        ],
        "log": "500원 동전을 하나 사용합니다 → 남은 금액 360원",
        "key": "pick",
        "name": "500원 선택",
        "kind": "원리",
        "goal": 0,
        "title": "500원 선택",
        "body": "500원 동전을 하나 사용합니다 → 남은 금액 360원.",
        "hud": [
            [
                "현재 연산",
                "500원 선택",
                ""
            ],
            [
                "진행",
                "2 / 7",
                ""
            ],
            [
                "남은 금액",
                "360",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "860원 시작 → 500원 선택"
            ]
        ]
    },
    {
        "type": "pick",
        "coin": 100,
        "remaining": 260,
        "picked": [
            500,
            100
        ],
        "log": "100원 동전을 하나 사용합니다 → 남은 금액 260원",
        "key": "pick",
        "name": "100원 선택",
        "kind": "원리",
        "goal": 0,
        "title": "100원 선택",
        "body": "100원 동전을 하나 사용합니다 → 남은 금액 260원.",
        "hud": [
            [
                "현재 연산",
                "100원 선택",
                ""
            ],
            [
                "진행",
                "3 / 7",
                ""
            ],
            [
                "남은 금액",
                "260",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "500원 선택 → 100원 선택"
            ]
        ]
    },
    {
        "type": "pick",
        "coin": 100,
        "remaining": 160,
        "picked": [
            500,
            100,
            100
        ],
        "log": "100원 동전을 하나 사용합니다 → 남은 금액 160원",
        "key": "pick",
        "name": "100원 추가",
        "kind": "원리",
        "goal": 1,
        "title": "100원 추가",
        "body": "100원 동전을 하나 사용합니다 → 남은 금액 160원.",
        "hud": [
            [
                "현재 연산",
                "100원 추가",
                ""
            ],
            [
                "진행",
                "4 / 7",
                ""
            ],
            [
                "남은 금액",
                "160",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "100원 선택 → 100원 추가"
            ]
        ]
    },
    {
        "type": "pick",
        "coin": 100,
        "remaining": 60,
        "picked": [
            500,
            100,
            100,
            100
        ],
        "log": "100원 동전을 하나 사용합니다 → 남은 금액 60원",
        "key": "pick",
        "name": "100원 추가",
        "kind": "원리",
        "goal": 1,
        "title": "100원 추가",
        "body": "100원 동전을 하나 사용합니다 → 남은 금액 60원.",
        "hud": [
            [
                "현재 연산",
                "100원 추가",
                ""
            ],
            [
                "진행",
                "5 / 7",
                ""
            ],
            [
                "남은 금액",
                "60",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "100원 추가 → 100원 추가"
            ]
        ]
    },
    {
        "type": "pick",
        "coin": 50,
        "remaining": 10,
        "picked": [
            500,
            100,
            100,
            100,
            50
        ],
        "log": "50원 동전을 하나 사용합니다 → 남은 금액 10원",
        "key": "pick",
        "name": "50원 선택",
        "kind": "원리",
        "goal": 2,
        "title": "50원 선택",
        "body": "50원 동전을 하나 사용합니다 → 남은 금액 10원.",
        "hud": [
            [
                "현재 연산",
                "50원 선택",
                ""
            ],
            [
                "진행",
                "6 / 7",
                ""
            ],
            [
                "남은 금액",
                "10",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "100원 추가 → 50원 선택"
            ]
        ]
    },
    {
        "type": "done",
        "coin": 10,
        "remaining": 0,
        "picked": [
            500,
            100,
            100,
            100,
            50,
            10
        ],
        "log": "10원 동전을 하나 사용합니다 → 남은 금액 0원 — 다 거슬러줬습니다! 총 6개의 동전(500, 100, 100, 100, 50, 10)을 사용했습니다. 한국 동전처럼 큰 단위가 작은 단위의 배수일 때는, 매번 \"지금 쓸 수 있는 가장 큰 동전\"만 골라도 항상 최소 개수가 됩니다.",
        "key": "done",
        "name": "10원·완료",
        "kind": "정리",
        "goal": 2,
        "title": "10원·완료",
        "body": "10원 동전을 하나 사용합니다 → 남은 금액 0원 — 다 거슬러줬습니다! 총 6개의 동전(500, 100, 100, 100, 50, 10)을 사용했습니다. 한국 동전처럼 큰 단위가 작은 단위의 배수일 때는, 매번 \"지금 쓸 수 있는 가장 큰 동전\"만 골라도 항상 최소 개수가 됩니다.",
        "hud": [
            [
                "현재 연산",
                "10원·완료",
                ""
            ],
            [
                "진행",
                "7 / 7",
                ""
            ],
            [
                "남은 금액",
                "0",
                ""
            ]
        ],
        "wide": true,
        "deltas": [
            [
                "~",
                "50원 선택 → 10원·완료"
            ]
        ]
    }
];
    window.CsFlow.viz25.stage({mount:mount,title:"그리디",goals:["현재 금액에서 가장 큰 동전을 고른다", "선택한 동전만큼 남은 금액을 줄인다", "선택이 반복되어 잔액이 0이 되는 것을 확인한다"],steps:STEPS,legend:[{tone:'accent',text:'현재 원소'},{tone:'ok',text:'처리한 원소'}],
    /**
     * 동전 종류 넷을 윗줄에 놓고, 고른 동전이 아랫줄로 내려와 쌓이는 모습을 그린다.
     * 방금 고른 동전은 떠오르게 하고 남은 금액을 맨 아래에 적는다.
     *
     * @param svg 그릴 SVG 루트
     * @param s 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 (box · text · link ...)
     */
    scene: function (svg, s, prev, t, k) {
        var coins = [500, 100, 50, 10];
        var i, x, y, ci;

        /**
         * 값을 적은 입체 블록 하나를 그린다. 현재 블록은 떠오르고 처리한 블록은 색이 바뀐다.
         *
         * @param p 중심 좌표 [x, y]
         * @param value 블록에 적을 값
         * @param hot 지금 가리키는 블록인지 여부
         * @param done 처리를 마친 블록인지 여부
         */
        function node(p, value, hot, done) {
            var hw = Math.max(36, k.textW(String(value), 12) / 2 + 28), rise = hot ? 5 * k.ez(t) : 0;
            k.box(svg, {
                cx: p[0], cy: p[1], hw: hw, hh: 24, body: 22, tone: done ? 'ok' : 'accent',
                state: hot ? 'now' : (done ? 'done' : 'idle'), rise: rise
            });
            k.text(svg, { x: p[0], y: p[1] - rise, text: String(value), size: 12, bold: true });
        }

        for (i = 0; i < 4; i++) node([(i - 1.5) * 160, -80], coins[i] + '원', coins[i] === s.coin, false);
        for (i = 0; i < s.picked.length; i++) {
            x = (i - 2.5) * 110;
            y = 90;
            if (prev && i >= prev.picked.length) {
                ci = coins.indexOf(s.picked[i]);
                x = k.lerp((ci - 1.5) * 160, x, k.ez(t));
                y = k.lerp(-80, y, k.ez(t));
            }
            node([x, y], String(s.picked[i]), i === s.picked.length - 1, true);
        }
        k.text(svg, { x: 0, y: 205, text: '남은 금액 ' + s.remaining + '원', size: 12, bold: true, plate: true });
    }
    });
})();