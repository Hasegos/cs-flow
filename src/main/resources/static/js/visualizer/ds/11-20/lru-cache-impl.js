/**
 * LRU 캐시 — 2.5D 시각화
 *
 * 해시맵이 키로 노드를 찾고 이중 연결 리스트가 사용 순서를 관리한다. 키 1, 2, 3 을 넣고 2 를 읽은 뒤
 * 제거 후보가 되는 쪽(LRU)을 짚는다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if(!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var STEPS=[
    {
        "list": [],
        "keys": [],
        "held": null,
        "cur": 0,
        "victim": 0,
        "cap": "",
        "cap2": "",
        "cap3": "",
        "log": "LRU 캐시는 용량이 가득 차면 가장 오래 쓰지 않은 항목을 버리는 캐시입니다. 해시맵으로 키에서 노드를 바로 찾고, 이중 연결 리스트로 사용 순서를 관리합니다. 왼쪽이 가장 최근에 쓴 쪽(MRU), 오른쪽이 가장 오래된 쪽(LRU)입니다. 용량은 3입니다.",
        "key": "intro",
        "name": "빈 캐시",
        "kind": "원리",
        "goal": 0,
        "title": "빈 캐시",
        "body": "LRU 캐시는 용량이 가득 차면 가장 오래 쓰지 않은 항목을 버리는 캐시입니다. 해시맵으로 키에서 노드를 바로 찾고, 이중 연결 리스트로 사용 순서를 관리합니다. 왼쪽이 가장 최근에 쓴 쪽(MRU), 오른쪽이 가장 오래된 쪽(LRU)입니다. 용량은 3입니다.",
        "hud": [
            [
                "현재 연산",
                "빈 캐시",
                ""
            ],
            [
                "진행",
                "1 / 6",
                ""
            ],
            [
                "현재 연산",
                "0",
                ""
            ]
        ],
        "wide": true
    },
    {
        "list": [
            {
                "k": 1,
                "v": "A"
            }
        ],
        "keys": [
            1
        ],
        "held": null,
        "cur": 1,
        "victim": 0,
        "cap": "put(1, A)",
        "cap2": "항목 1개 / 용량 3",
        "cap3": "",
        "log": "put(1, A) — 키 1은 캐시에 없으므로 새 노드를 만들어 리스트 맨 앞에 넣고, 해시맵에 키 1 → 노드를 등록합니다. 둘 다 O(1)입니다.",
        "key": "step-1",
        "name": "put 1",
        "kind": "원리",
        "goal": 0,
        "title": "put 1",
        "body": "put(1, A) — 키 1은 캐시에 없으므로 새 노드를 만들어 리스트 맨 앞에 넣고, 해시맵에 키 1 → 노드를 등록합니다. 둘 다 O(1)입니다.",
        "hud": [
            [
                "현재 연산",
                "put 1",
                ""
            ],
            [
                "진행",
                "2 / 6",
                ""
            ],
            [
                "현재 연산",
                "1",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "빈 캐시 → put 1"
            ]
        ]
    },
    {
        "list": [
            {
                "k": 2,
                "v": "B"
            },
            {
                "k": 1,
                "v": "A"
            }
        ],
        "keys": [
            2,
            1
        ],
        "held": null,
        "cur": 2,
        "victim": 0,
        "cap": "put(2, B)",
        "cap2": "항목 2개 / 용량 3",
        "cap3": "",
        "log": "put(2, B) — 키 2는 캐시에 없으므로 새 노드를 만들어 리스트 맨 앞에 넣고, 해시맵에 키 2 → 노드를 등록합니다. 둘 다 O(1)입니다.",
        "key": "step-2",
        "name": "put 2",
        "kind": "원리",
        "goal": 1,
        "title": "put 2",
        "body": "put(2, B) — 키 2는 캐시에 없으므로 새 노드를 만들어 리스트 맨 앞에 넣고, 해시맵에 키 2 → 노드를 등록합니다. 둘 다 O(1)입니다.",
        "hud": [
            [
                "현재 연산",
                "put 2",
                ""
            ],
            [
                "진행",
                "3 / 6",
                ""
            ],
            [
                "현재 연산",
                "2",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "put 1 → put 2"
            ]
        ]
    },
    {
        "list": [
            {
                "k": 3,
                "v": "C"
            },
            {
                "k": 2,
                "v": "B"
            },
            {
                "k": 1,
                "v": "A"
            }
        ],
        "keys": [
            3,
            2,
            1
        ],
        "held": null,
        "cur": 3,
        "victim": 0,
        "cap": "put(3, C)",
        "cap2": "항목 3개 / 용량 3",
        "cap3": "",
        "log": "put(3, C) — 키 3은 캐시에 없으므로 새 노드를 만들어 리스트 맨 앞에 넣고, 해시맵에 키 3 → 노드를 등록합니다. 둘 다 O(1)입니다.",
        "key": "step-3",
        "name": "put 3",
        "kind": "원리",
        "goal": 1,
        "title": "put 3",
        "body": "put(3, C) — 키 3은 캐시에 없으므로 새 노드를 만들어 리스트 맨 앞에 넣고, 해시맵에 키 3 → 노드를 등록합니다. 둘 다 O(1)입니다.",
        "hud": [
            [
                "현재 연산",
                "put 3",
                ""
            ],
            [
                "진행",
                "4 / 6",
                ""
            ],
            [
                "현재 연산",
                "3",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "put 2 → put 3"
            ]
        ]
    },
    {
        "list": [
            {
                "k": 2,
                "v": "B"
            },
            {
                "k": 3,
                "v": "C"
            },
            {
                "k": 1,
                "v": "A"
            }
        ],
        "keys": [
            2,
            3,
            1
        ],
        "held": null,
        "cur": 2,
        "victim": 1,
        "cap": "용량 3이 가득 참",
        "cap2": "다음 삽입 때 제거 후보: 키 1",
        "cap3": "",
        "log": "get(2) — 해시맵에서 키 2의 노드를 바로 찾아 값 B를 돌려줍니다. 방금 썼으므로 노드를 리스트 맨 앞(MRU)으로 옮겨 순서가 2, 3, 1이 됩니다. 찾기와 옮기기 모두 O(1)입니다. 맨 오른쪽(LRU)인 키 1은 다음 삽입의 제거 후보(빨간색)가 됩니다.",
        "key": "step-4",
        "name": "get 2",
        "kind": "원리",
        "goal": 2,
        "title": "get 2",
        "body": "get(2) — 해시맵에서 키 2의 노드를 바로 찾아 값 B를 돌려줍니다. 방금 썼으므로 노드를 리스트 맨 앞(MRU)으로 옮겨 순서가 2, 3, 1이 됩니다. 찾기와 옮기기 모두 O(1)입니다. 맨 오른쪽(LRU)인 키 1은 다음 삽입의 제거 후보(빨간색)가 됩니다.",
        "hud": [
            [
                "현재 연산",
                "get 2",
                ""
            ],
            [
                "진행",
                "5 / 6",
                ""
            ],
            [
                "현재 연산",
                "3",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "put 3 → get 2"
            ]
        ]
    },
    {
        "list": [
            {
                "k": 2,
                "v": "B"
            },
            {
                "k": 3,
                "v": "C"
            },
            {
                "k": 1,
                "v": "A"
            }
        ],
        "keys": [
            2,
            3,
            1
        ],
        "held": null,
        "cur": 0,
        "victim": 1,
        "cap": "용량 3이 가득 참",
        "cap2": "다음 삽입 때 제거 후보: 키 1",
        "cap3": "",
        "log": "정리 — 리스트는 사용 순서(왼쪽이 최근)를 담고, 해시맵은 키로 노드를 바로 찾게 해 줍니다. 용량 3이 가득 찼고, 다음 삽입에서는 맨 오른쪽(LRU)인 키 1이 제거 후보(빨간색)입니다.",
        "key": "done",
        "name": "사용 순서",
        "kind": "정리",
        "goal": 2,
        "title": "사용 순서",
        "body": "정리 — 리스트는 사용 순서(왼쪽이 최근)를 담고, 해시맵은 키로 노드를 바로 찾게 해 줍니다. 용량 3이 가득 찼고, 다음 삽입에서는 맨 오른쪽(LRU)인 키 1이 제거 후보(빨간색)입니다.",
        "hud": [
            [
                "현재 연산",
                "사용 순서",
                ""
            ],
            [
                "진행",
                "6 / 6",
                ""
            ],
            [
                "현재 연산",
                "3",
                ""
            ]
        ],
        "wide": true,
        "deltas": [
            [
                "~",
                "get 2 → 사용 순서"
            ]
        ]
    }
];
    window.CsFlow.viz25.stage({mount:mount,title:"LRU 캐시 — 최근 사용 순서",goals:["해시맵과 이중 연결 리스트의 역할을 구분한다", "읽은 항목이 MRU 쪽으로 이동하는 것을 본다", "MRU와 LRU의 위치를 읽는다"],steps:STEPS,legend:[{tone:'accent',text:'현재 원소'},{tone:'ok',text:'처리한 원소'},{tone:'bad',text:'제거 후보'}],
    /**
     * 이중 연결 리스트를 왼쪽(MRU)부터 놓고 노드 아래에 값을, 위쪽에 해시맵 키 블록과 화살표를 그린다.
     * 양 끝에 MRU · LRU 표지를 달고, 순서가 바뀐 노드는 이전 자리에서 미끄러져 온다.
     *
     * @param svg 그릴 SVG 루트
     * @param s 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 (box · text · link ...)
     */
    scene:function(svg,s,prev,t,k){
        /**
         * 두 노드 사이를 잇는 흐린 연결선을 그린다. 선은 a 아래쪽에서 b 위쪽까지 이어진다.
         *
         * @param a 출발 노드 중심 [x, y]
         * @param b 도착 노드 중심 [x, y]
         */
        function edge(a,b) { k.link(svg,{x1:a[0],y1:a[1]+15,x2:b[0],y2:b[1]-20,tone:'calm',op:0.5}); }
        /**
         * 값을 적은 입체 블록 하나를 그린다. 지금 원소는 떠오르고 처리한 원소는 완료 색이다.
         *
         * @param p 블록 중심 [x, y]
         * @param value 블록에 적는 글
         * @param hot 지금 강조할 원소인지
         * @param done 처리를 마친 원소인지
         * @param bad 제거 후보인지 (빨간 톤)
         */
        function node(p,value,hot,done,bad) { var hw=Math.max(24,k.textW(String(value),10)/2+10); k.box(svg,{cx:p[0],cy:p[1],hw:hw,hh:16,body:28,tone:bad?'bad':done?'ok':'accent',state:hot?'now':done||bad?'done':'idle',rise:hot?5*k.ez(t):0});k.text(svg,{x:p[0],y:p[1],text:String(value),size:10,bold:true}); }
        /**
         * 블록 밖에 보조 글자를 적는다.
         *
         * @param x 글자 중심 x
         * @param y 글자 중심 y
         * @param value 적을 글
         */
        function label(x,y,value) { k.text(svg,{x:x,y:y,text:value,size:10,plate:true,wrap:210}); }

for(var i=0;i<s.list.length;i++){var item=s.list[i],x=(i-1)*180,old=i;if(prev)for(var j=0;j<prev.list.length;j++)if(prev.list[j].k===item.k)old=j;var p=[k.lerp((old-1)*180,x,k.ez(t)),0];if(i)k.link(svg,{x1:(i-2)*180+45,y1:0,x2:x-45,y2:0,arrow:'both',tone:'calm',op:k.ez(t)});node(p,'key '+item.k,item.k===s.cur,false,item.k===s.victim);label(p[0],50,'value '+item.v);var mapx=(item.k-2)*180;node([mapx,-130],String(item.k),item.k===s.cur,true);edge([mapx,-95],[p[0],-35]);}label(0,-190,'해시맵 → 이중 연결 리스트');if(s.list.length){k.mark(k.text(svg,{x:-180,y:105,text:s.list.length===1?'MRU = LRU':'MRU',size:10,plate:true}),'label');if(s.list.length>1)k.mark(k.text(svg,{x:(s.list.length-2)*180,y:105,text:'LRU',size:10,plate:true}),'label');}
    }});
})();