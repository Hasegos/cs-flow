/**
 * KMP 문자열 검색 — 2.5D 시각화
 *
 * 윗줄에 텍스트 ABABABCABABC, 아랫줄에 패턴 ABABC 를 놓고 비교한다. 불일치하면 실패 함수 π 만큼
 * 접두사를 재사용해 패턴을 밀어 겹치는 일치까지 찾는다. π 를 구하는 단계에서는 윗줄도 패턴이다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if(!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var STEPS=[
    {
        "a": "ABABC",
        "b": "ABABC",
        "off": 0,
        "ai": -1,
        "bj": -1,
        "res": null,
        "matched": 0,
        "found": [],
        "pi": [
            0,
            -1,
            -1,
            -1,
            -1
        ],
        "piCur": 0,
        "showPi": true,
        "cap": "실패 함수 π 계산",
        "cap2": "π[i] = 앞 i+1글자에서 접두사 = 접미사인 최대 길이",
        "cap3": "",
        "log": "KMP는 패턴 ABABC의 실패 함수(π 배열)를 먼저 만듭니다. π[i]는 패턴의 앞 i+1글자에서, 자기 자신을 제외하고 접두사이면서 접미사이기도 한 가장 긴 문자열의 길이입니다. 패턴을 자기 자신의 위에 겹쳐 밀면서 구합니다. π[0]은 항상 0입니다.",
        "key": "kmp-0",
        "name": "검색 준비",
        "kind": "원리",
        "goal": 0,
        "title": "검색 준비",
        "body": "KMP는 패턴 ABABC의 실패 함수(π 배열)를 먼저 만듭니다. π[i]는 패턴의 앞 i+1글자에서, 자기 자신을 제외하고 접두사이면서 접미사이기도 한 가장 긴 문자열의 길이입니다. 패턴을 자기 자신의 위에 겹쳐 밀면서 구합니다. π[0]은 항상 0입니다.",
        "hud": [
            [
                "텍스트 i",
                "-1",
                ""
            ],
            [
                "패턴 j",
                "-1",
                ""
            ],
            [
                "일치 위치",
                "[]",
                ""
            ]
        ],
        "wide": true
    },
    {
        "a": "ABABC",
        "b": "ABABC",
        "off": 0,
        "ai": -1,
        "bj": -1,
        "res": null,
        "matched": 0,
        "found": [],
        "pi": [
            0,
            0,
            1,
            2,
            0
        ],
        "piCur": -1,
        "showPi": true,
        "cap": "π = [0, 0, 1, 2, 0]",
        "cap2": "패턴 길이 5만큼만 한 번 훑음",
        "cap3": "",
        "log": "정리 — ABABC의 실패 함수는 [0, 0, 1, 2, 0]입니다. ABAB에서 AB가 접두사이자 접미사라 π[3] = 2입니다. 위치 i를 한 번씩만 지나고 j는 늘어난 만큼만 줄어들므로 계산은 O(m)입니다.",
        "key": "kmp-1",
        "name": "실패 함수",
        "kind": "원리",
        "goal": 0,
        "title": "실패 함수",
        "body": "정리 — ABABC의 실패 함수는 [0, 0, 1, 2, 0]입니다. ABAB에서 AB가 접두사이자 접미사라 π[3] = 2입니다. 위치 i를 한 번씩만 지나고 j는 늘어난 만큼만 줄어들므로 계산은 O(m)입니다.",
        "hud": [
            [
                "텍스트 i",
                "-1",
                ""
            ],
            [
                "패턴 j",
                "-1",
                ""
            ],
            [
                "일치 위치",
                "[]",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "검색 준비 → 실패 함수"
            ]
        ]
    },
    {
        "a": "ABABABCABABC",
        "b": "ABABC",
        "off": 0,
        "ai": 3,
        "bj": 3,
        "res": "match",
        "matched": 3,
        "found": [],
        "pi": [
            0,
            0,
            1,
            2,
            0
        ],
        "piCur": -1,
        "showPi": true,
        "cap": "T[3] = P[3] → 일치",
        "cap2": "비교 4번째 · i = 4, j = 4",
        "cap3": "",
        "log": "T[3] = B와 P[3] = B가 같습니다. i와 j를 각각 한 칸 전진합니다.",
        "key": "kmp-2",
        "name": "첫 네 글자",
        "kind": "원리",
        "goal": 0,
        "title": "첫 네 글자",
        "body": "T[3] = B와 P[3] = B가 같습니다. i와 j를 각각 한 칸 전진합니다.",
        "hud": [
            [
                "텍스트 i",
                "3",
                ""
            ],
            [
                "패턴 j",
                "3",
                ""
            ],
            [
                "일치 위치",
                "[]",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "실패 함수 → 첫 네 글자"
            ]
        ]
    },
    {
        "a": "ABABABCABABC",
        "b": "ABABC",
        "off": 0,
        "ai": 4,
        "bj": 4,
        "res": "miss",
        "matched": 4,
        "found": [],
        "pi": [
            0,
            0,
            1,
            2,
            0
        ],
        "piCur": 3,
        "showPi": true,
        "cap": "T[4] ≠ P[4] → 불일치",
        "cap2": "비교 5번째 · j: 4 → 2",
        "cap3": "",
        "log": "T[4] = A와 P[4] = C가 다릅니다. 앞의 4글자 ABAB는 이미 맞춰 봤으므로 π[3] = 2이 알려 주는 길이만큼은 다시 비교하지 않습니다. i는 그대로 두고 j를 2로 줄여 패턴을 밀어 줍니다.",
        "key": "kmp-3",
        "name": "C에서 불일치",
        "kind": "원리",
        "goal": 1,
        "title": "C에서 불일치",
        "body": "T[4] = A와 P[4] = C가 다릅니다. 앞의 4글자 ABAB는 이미 맞춰 봤으므로 π[3] = 2이 알려 주는 길이만큼은 다시 비교하지 않습니다. i는 그대로 두고 j를 2로 줄여 패턴을 밀어 줍니다.",
        "hud": [
            [
                "텍스트 i",
                "4",
                ""
            ],
            [
                "패턴 j",
                "4",
                ""
            ],
            [
                "일치 위치",
                "[]",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "첫 네 글자 → C에서 불일치"
            ]
        ]
    },
    {
        "a": "ABABABCABABC",
        "b": "ABABC",
        "off": 2,
        "ai": 4,
        "bj": 2,
        "res": "match",
        "matched": 2,
        "found": [],
        "pi": [
            0,
            0,
            1,
            2,
            0
        ],
        "piCur": -1,
        "showPi": true,
        "cap": "T[4] = P[2] → 일치",
        "cap2": "비교 6번째 · i = 5, j = 3",
        "cap3": "",
        "log": "T[4] = A와 P[2] = A가 같습니다. i와 j를 각각 한 칸 전진합니다.",
        "key": "kmp-4",
        "name": "접두사 재사용",
        "kind": "원리",
        "goal": 1,
        "title": "접두사 재사용",
        "body": "T[4] = A와 P[2] = A가 같습니다. i와 j를 각각 한 칸 전진합니다.",
        "hud": [
            [
                "텍스트 i",
                "4",
                ""
            ],
            [
                "패턴 j",
                "2",
                ""
            ],
            [
                "일치 위치",
                "[]",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "C에서 불일치 → 접두사 재사용"
            ]
        ]
    },
    {
        "a": "ABABABCABABC",
        "b": "ABABC",
        "off": 2,
        "ai": 6,
        "bj": 4,
        "res": "match",
        "matched": 4,
        "found": [
            2
        ],
        "pi": [
            0,
            0,
            1,
            2,
            0
        ],
        "piCur": 4,
        "showPi": true,
        "cap": "일치 발견: 위치 2",
        "cap2": "비교 8번째 · j: 5 → 0",
        "cap3": "",
        "log": "T[6] = C와 P[4] = C가 같고 패턴을 모두 맞췄습니다. 위치 2에서 일치하는 구간을 찾았습니다. 이어서 겹치는 일치도 찾도록 j를 π[4] = 0으로 줄이고 i는 앞으로 갑니다.",
        "key": "kmp-5",
        "name": "첫 일치",
        "kind": "원리",
        "goal": 1,
        "title": "첫 일치",
        "body": "T[6] = C와 P[4] = C가 같고 패턴을 모두 맞췄습니다. 위치 2에서 일치하는 구간을 찾았습니다. 이어서 겹치는 일치도 찾도록 j를 π[4] = 0으로 줄이고 i는 앞으로 갑니다.",
        "hud": [
            [
                "텍스트 i",
                "6",
                ""
            ],
            [
                "패턴 j",
                "4",
                ""
            ],
            [
                "일치 위치",
                "[2]",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "접두사 재사용 → 첫 일치"
            ]
        ]
    },
    {
        "a": "ABABABCABABC",
        "b": "ABABC",
        "off": 7,
        "ai": 11,
        "bj": 4,
        "res": "match",
        "matched": 4,
        "found": [
            2,
            7
        ],
        "pi": [
            0,
            0,
            1,
            2,
            0
        ],
        "piCur": 4,
        "showPi": true,
        "cap": "일치 발견: 위치 7",
        "cap2": "비교 13번째 · j: 5 → 0",
        "cap3": "",
        "log": "T[11] = C와 P[4] = C가 같고 패턴을 모두 맞췄습니다. 위치 7에서 일치하는 구간을 찾았습니다. 이어서 겹치는 일치도 찾도록 j를 π[4] = 0으로 줄이고 i는 앞으로 갑니다.",
        "key": "kmp-6",
        "name": "두 번째 일치",
        "kind": "원리",
        "goal": 2,
        "title": "두 번째 일치",
        "body": "T[11] = C와 P[4] = C가 같고 패턴을 모두 맞췄습니다. 위치 7에서 일치하는 구간을 찾았습니다. 이어서 겹치는 일치도 찾도록 j를 π[4] = 0으로 줄이고 i는 앞으로 갑니다.",
        "hud": [
            [
                "텍스트 i",
                "11",
                ""
            ],
            [
                "패턴 j",
                "4",
                ""
            ],
            [
                "일치 위치",
                "[2, 7]",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "첫 일치 → 두 번째 일치"
            ]
        ]
    },
    {
        "a": "ABABABCABABC",
        "b": "ABABC",
        "off": 7,
        "ai": -1,
        "bj": -1,
        "res": null,
        "matched": 0,
        "found": [
            2,
            7
        ],
        "pi": [
            0,
            0,
            1,
            2,
            0
        ],
        "piCur": -1,
        "showPi": true,
        "cap": "검색 끝: 일치 위치 2, 7",
        "cap2": "글자 비교 13번",
        "cap3": "",
        "log": "정리 — 텍스트를 한 번만 훑으며 글자를 13번 비교해 위치 2, 7에서 일치를 찾았습니다. 텍스트 위치 i는 한 번도 뒤로 가지 않았고, 비교는 O(n)번입니다. 실패 함수 계산 O(m)을 더해 전체 O(n + m)입니다.",
        "key": "kmp-7",
        "name": "검색 결과",
        "kind": "정리",
        "goal": 2,
        "title": "검색 결과",
        "body": "정리 — 텍스트를 한 번만 훑으며 글자를 13번 비교해 위치 2, 7에서 일치를 찾았습니다. 텍스트 위치 i는 한 번도 뒤로 가지 않았고, 비교는 O(n)번입니다. 실패 함수 계산 O(m)을 더해 전체 O(n + m)입니다.",
        "hud": [
            [
                "텍스트 i",
                "-1",
                ""
            ],
            [
                "패턴 j",
                "-1",
                ""
            ],
            [
                "일치 위치",
                "[2, 7]",
                ""
            ]
        ],
        "wide": true,
        "deltas": [
            [
                "~",
                "두 번째 일치 → 검색 결과"
            ]
        ]
    }
];
    window.CsFlow.viz25.stage({mount:mount,title:"KMP 문자열 검색",goals:["패턴의 접두사 정보를 읽는다", "불일치할 때 접두사를 재사용해 이동한다", "검색을 이어가 겹치는 일치도 찾는다"],steps:STEPS,legend:[{tone:'accent',text:'현재 원소'},{tone:'ok',text:'찾은 일치 구간'}],
    /**
     * 윗줄 텍스트와 아랫줄 패턴을 글자 블록으로 놓고, 패턴을 밀어 둔 만큼 어긋난 자리에서 비교 중인
     * 두 글자를 선으로 잇는다 (일치는 초록, 불일치는 붉게). 패턴 아래에 글자별 π 값을 적는다.
     *
     * @param svg 그릴 SVG 루트
     * @param s 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 (box · text · link ...)
     */
    scene:function(svg,s,prev,t,k){
/**
         * 글자 하나를 입체 블록으로 그린다. 비교 중인 글자는 떠오른다.
         *
         * @param p 중심 좌표 [x, y]
         * @param value 블록에 적을 값
         * @param hot 비교 중인 글자인지 여부
         * @param done 찾아 낸 일치 구간에 든 텍스트 글자인지 여부
         */
        function node(p,value,hot,done) { var hw=Math.max(24,k.textW(String(value),10)/2+10); k.box(svg,{cx:p[0],cy:p[1],hw:hw,hh:16,body:28,tone:done?'ok':'accent',state:hot?'now':done?'done':'idle',rise:hot?5*k.ez(t):0}); k.text(svg,{x:p[0],y:p[1],text:String(value),size:10,bold:true}); }

        var gap = 62, base = (s.a.length - 1) * gap / 2;
        var offset = prev ? k.lerp(prev.off, s.off, k.ez(t)) : s.off;
        /**
         * 이미 찾은 일치 구간에 드는 텍스트 글자인지.
         *
         * @param idx 텍스트 글자 위치
         * @returns 일치 구간 안이면 true
         */
        function inMatch(idx) {
            for (var m = 0; m < s.found.length; m++) if (idx >= s.found[m] && idx < s.found[m] + s.b.length) return true;
            return false;
        }
        for (var i = 0; i < s.a.length; i++) {
            node([i * gap - base, -90], s.a[i], i === s.ai, inMatch(i));
        }
        for (i = 0; i < s.b.length; i++) {
            var x = (i + offset) * gap - base;
            node([x, 35], s.b[i], i === s.bj, false);
            k.text(svg, {
                x: x, y: 118, text: s.pi[i] < 0 ? '?' : String(s.pi[i]), size: 11, bold: true,
                tone: i === s.piCur ? 'ok' : undefined, plate: true
            });
        }
        k.text(svg, { x: (offset + 2) * gap - base, y: 162, text: '아래 숫자 = π[i]', size: 10 });
        if (s.ai >= 0 && s.bj >= 0) {
            var tone = s.res === 'miss' ? 'bad' : 'ok';
            k.link(svg, {
                x1: s.ai * gap - base, y1: -55, x2: (s.bj + offset) * gap - base, y2: 5,
                tone: tone, ring: tone, t: t
            });
        }
    }});
})();