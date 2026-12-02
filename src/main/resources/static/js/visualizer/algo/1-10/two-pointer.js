/**
 * 투 포인터 — 2.5D 시각화
 *
 * 정렬된 배열 양 끝에서 포인터 L, R 이 출발해 합이 9 인 두 수를 찾는다.
 * 합이 크면 R 을, 작으면 L 을 안쪽으로 옮기는 과정을 블록 위에 표시한다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if(!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var STEPS=[
    {
        "type": "intro",
        "left": 0,
        "right": 8,
        "sum": null,
        "leftMoves": 0,
        "rightMoves": 0,
        "log": "정렬된 배열 양 끝에서 포인터 둘이 출발해 합이 9가 되는 두 수를 찾습니다.",
        "key": "intro",
        "name": "양 끝에서",
        "kind": "원리",
        "goal": 0,
        "title": "양 끝에서",
        "body": "정렬된 배열 양 끝에서 포인터 둘이 출발해 합이 9가 되는 두 수를 찾습니다.",
        "hud": [
            [
                "현재 연산",
                "양 끝에서",
                ""
            ],
            [
                "진행",
                "1 / 7",
                ""
            ],
            [
                "오른쪽 위치",
                "8",
                ""
            ]
        ],
        "wide": true
    },
    {
        "type": "move-right",
        "left": 0,
        "right": 8,
        "sum": 16,
        "leftMoves": 0,
        "rightMoves": 0,
        "log": "1 + 15 = 16 → 목표(9)보다 커요. 오른쪽 포인터를 왼쪽으로 옮겨 더 작은 값을 시도해요.",
        "key": "move-right",
        "name": "합이 큼",
        "kind": "원리",
        "goal": 0,
        "title": "1 + 15 = 16",
        "body": "1 + 15 = 16 → 목표(9)보다 커요. 오른쪽 포인터를 왼쪽으로 옮겨 더 작은 값을 시도해요.",
        "hud": [
            [
                "현재 연산",
                "합이 큼",
                ""
            ],
            [
                "진행",
                "2 / 7",
                ""
            ],
            [
                "오른쪽 위치",
                "8",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "양 끝에서 → 1 + 15 = 16"
            ]
        ]
    },
    {
        "type": "move-right",
        "left": 0,
        "right": 7,
        "sum": 14,
        "leftMoves": 0,
        "rightMoves": 1,
        "log": "1 + 13 = 14 → 목표(9)보다 커요. 오른쪽 포인터를 왼쪽으로 옮겨 더 작은 값을 시도해요.",
        "key": "move-right",
        "name": "오른쪽 축소",
        "kind": "원리",
        "goal": 0,
        "title": "1 + 13 = 14",
        "body": "1 + 13 = 14 → 목표(9)보다 커요. 오른쪽 포인터를 왼쪽으로 옮겨 더 작은 값을 시도해요.",
        "hud": [
            [
                "현재 연산",
                "오른쪽 축소",
                ""
            ],
            [
                "진행",
                "3 / 7",
                ""
            ],
            [
                "오른쪽 위치",
                "7",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "1 + 15 = 16 → 1 + 13 = 14"
            ]
        ]
    },
    {
        "type": "move-right",
        "left": 0,
        "right": 6,
        "sum": 12,
        "leftMoves": 0,
        "rightMoves": 2,
        "log": "1 + 11 = 12 → 목표(9)보다 커요. 오른쪽 포인터를 왼쪽으로 옮겨 더 작은 값을 시도해요.",
        "key": "move-right",
        "name": "다시 축소",
        "kind": "원리",
        "goal": 1,
        "title": "1 + 11 = 12",
        "body": "1 + 11 = 12 → 목표(9)보다 커요. 오른쪽 포인터를 왼쪽으로 옮겨 더 작은 값을 시도해요.",
        "hud": [
            [
                "현재 연산",
                "다시 축소",
                ""
            ],
            [
                "진행",
                "4 / 7",
                ""
            ],
            [
                "오른쪽 위치",
                "6",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "1 + 13 = 14 → 1 + 11 = 12"
            ]
        ]
    },
    {
        "type": "move-right",
        "left": 0,
        "right": 5,
        "sum": 10,
        "leftMoves": 0,
        "rightMoves": 3,
        "log": "1 + 9 = 10 → 목표(9)보다 커요. 오른쪽 포인터를 왼쪽으로 옮겨 더 작은 값을 시도해요.",
        "key": "move-right",
        "name": "한 번 더 축소",
        "kind": "원리",
        "goal": 1,
        "title": "1 + 9 = 10",
        "body": "1 + 9 = 10 → 목표(9)보다 커요. 오른쪽 포인터를 왼쪽으로 옮겨 더 작은 값을 시도해요.",
        "hud": [
            [
                "현재 연산",
                "한 번 더 축소",
                ""
            ],
            [
                "진행",
                "5 / 7",
                ""
            ],
            [
                "오른쪽 위치",
                "5",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "1 + 11 = 12 → 1 + 9 = 10"
            ]
        ]
    },
    {
        "type": "move-left",
        "left": 0,
        "right": 4,
        "sum": 8,
        "leftMoves": 0,
        "rightMoves": 4,
        "log": "1 + 7 = 8 → 목표(9)보다 작아요. 왼쪽 포인터를 오른쪽으로 옮겨 더 큰 값을 시도해요.",
        "key": "move-left",
        "name": "합이 작음",
        "kind": "원리",
        "goal": 2,
        "title": "1 + 7 = 8",
        "body": "1 + 7 = 8 → 목표(9)보다 작아요. 왼쪽 포인터를 오른쪽으로 옮겨 더 큰 값을 시도해요.",
        "hud": [
            [
                "현재 연산",
                "합이 작음",
                ""
            ],
            [
                "진행",
                "6 / 7",
                ""
            ],
            [
                "오른쪽 위치",
                "4",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "1 + 9 = 10 → 1 + 7 = 8"
            ]
        ]
    },
    {
        "type": "found",
        "left": 1,
        "right": 4,
        "sum": 9,
        "leftMoves": 1,
        "rightMoves": 4,
        "log": "2 + 7 = 9 → 목표와 정확히 같아요! 찾았습니다. 왼쪽은 1번, 오른쪽은 4번 움직여서 찾았어요 — 둘 다 최대 배열 길이만큼만 움직이니 O(n)입니다.",
        "key": "found",
        "name": "합 9 발견",
        "kind": "정리",
        "goal": 2,
        "title": "2 + 7 = 9",
        "body": "2 + 7 = 9 → 목표와 정확히 같아요! 찾았습니다. 왼쪽은 1번, 오른쪽은 4번 움직여서 찾았어요 — 둘 다 최대 배열 길이만큼만 움직이니 O(n)입니다.",
        "hud": [
            [
                "현재 연산",
                "합 9 발견",
                ""
            ],
            [
                "진행",
                "7 / 7",
                ""
            ],
            [
                "오른쪽 위치",
                "4",
                ""
            ]
        ],
        "wide": true,
        "deltas": [
            [
                "~",
                "1 + 7 = 8 → 2 + 7 = 9"
            ]
        ]
    }
];
    window.CsFlow.viz25.stage({mount:mount,title:"투 포인터 / 슬라이딩 윈도우",goals:["정렬된 배열의 양 끝에서 시작한다", "두 값의 합에 따라 이동할 포인터를 고른다", "목표 합을 찾거나 탐색을 끝낸다"],steps:STEPS,legend:[{tone:'accent',text:'현재 원소'},{tone:'ok',text:'처리한 원소'}],
    /**
     * 정렬된 배열 아홉 칸을 한 줄로 놓고 L, R 두 포인터가 가리키는 칸을 띄워 올린다.
     * 포인터 표시는 이전 칸에서 지금 칸으로 미끄러지고, 아래에 목표 합과 현재 합을 적는다.
     *
     * @param svg 그릴 SVG 루트
     * @param s 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 (box · text · link ...)
     */
    scene:function(svg,s,prev,t,k){
/**
         * 값을 적은 입체 블록 하나를 그린다. 포인터가 가리키는 블록은 떠오른다.
         *
         * @param p 중심 좌표 [x, y]
         * @param value 블록에 적을 값
         * @param hot 포인터가 가리키는 블록인지 여부
         * @param done 처리를 마친 블록인지 여부
         */
        function node(p,value,hot,done) { var hw=Math.max(24,k.textW(String(value),10)/2+10); k.box(svg,{cx:p[0],cy:p[1],hw:hw,hh:16,body:28,tone:done?'ok':'accent',state:hot?'now':done?'done':'idle',rise:hot?5*k.ez(t):0}); k.text(svg,{x:p[0],y:p[1],text:String(value),size:10,bold:true}); }
        /**
         * 블록 밖에 받침을 깐 글자를 적는다. L, R 표시와 합 안내에 쓴다.
         *
         * @param x 중심 x
         * @param y 중심 y
         * @param value 적을 글자
         * @returns 만든 글자 요소
         */
        function label(x,y,value) { return k.text(svg,{x:x,y:y,text:value,size:10,plate:true}); }

var arr=[1,2,3,5,7,9,11,13,15];for(var i=0;i<arr.length;i++){var x=(i-4)*80;node([x,0],String(arr[i]),i===s.left||i===s.right,false);if(i===s.left)label(k.lerp(((prev?prev.left:s.left)-4)*80,x,k.ez(t)),-85,'L');if(i===s.right)label(k.lerp(((prev?prev.right:s.right)-4)*80,x,k.ez(t)),85,'R');}k.mark(label(0,170,'목표 9 · 현재 합 '+(arr[s.left]+arr[s.right])),'label');
    }});
})();