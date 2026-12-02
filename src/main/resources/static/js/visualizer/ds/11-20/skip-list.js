/**
 * 스킵 리스트 — 2.5D 시각화
 *
 * 키 3, 6, 7, 9, 12, 17, 19, 21, 25, 26 을 동전 던지기로 정한 높이로 넣어
 * 위층으로 갈수록 노드 수가 절반씩 줄어드는 분포를 보여 준다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if(!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var LAYER=110;
    var STEPS=[
    {
        "nodes": [],
        "path": [],
        "preds": [],
        "cur": null,
        "fresh": 0,
        "cap": "",
        "cap2": "",
        "cap3": "",
        "log": "스킵 리스트(skip list)는 정렬된 연결 리스트 위에 \"빠른 길\"을 여러 층 얹은 자료구조입니다. 노드마다 동전을 던져 앞면이 나오는 동안 한 층씩 위로 올라갑니다. 키를 하나씩 넣으며 층이 어떻게 쌓이는지 봅니다. 맨 앞 H는 모든 층에 걸친 머리 노드입니다.",
        "key": "intro",
        "name": "빈 레벨",
        "kind": "원리",
        "goal": 0,
        "title": "빈 레벨",
        "body": "스킵 리스트(skip list)는 정렬된 연결 리스트 위에 \"빠른 길\"을 여러 층 얹은 자료구조입니다. 노드마다 동전을 던져 앞면이 나오는 동안 한 층씩 위로 올라갑니다. 키를 하나씩 넣으며 층이 어떻게 쌓이는지 봅니다. 맨 앞 H는 모든 층에 걸친 머리 노드입니다.",
        "hud": [
            [
                "현재 연산",
                "빈 레벨",
                ""
            ],
            [
                "진행",
                "1 / 8",
                ""
            ],
            [
                "노드 수",
                "0",
                ""
            ]
        ],
        "wide": true
    },
    {
        "nodes": [
            {
                "k": 3,
                "h": 1,
                "show": 1
            },
            {
                "k": 6,
                "h": 2,
                "show": 2
            }
        ],
        "path": [],
        "preds": [],
        "cur": null,
        "fresh": 6,
        "cap": "키 6 · 동전 앞뒤 · 높이 2",
        "cap2": "L1 2개 · L2 1개 · L3 0개",
        "cap3": "",
        "log": "키 6을 넣습니다. 동전을 던져 앞면이 나오면 한 층 올리고 뒷면이 나오면 멈춥니다. 결과가 앞뒤이므로 노드의 높이는 2입니다.",
        "key": "step-1",
        "name": "삽입 3·6",
        "kind": "원리",
        "goal": 0,
        "title": "키 6을 넣습니다",
        "body": "키 3을 넣습니다. 동전을 던져 앞면이 나오면 한 층 올리고 뒷면이 나오면 멈춥니다. 결과가 뒤이므로 노드의 높이는 1입니다.<br>키 6을 넣습니다. 동전을 던져 앞면이 나오면 한 층 올리고 뒷면이 나오면 멈춥니다. 결과가 앞뒤이므로 노드의 높이는 2입니다.",
        "hud": [
            [
                "현재 연산",
                "키 3",
                ""
            ],
            [
                "진행",
                "2 / 8",
                ""
            ],
            [
                "노드 수",
                "2",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "빈 레벨 → 키 6을 넣습니다"
            ]
        ]
    },
    {
        "nodes": [
            {
                "k": 3,
                "h": 1,
                "show": 1
            },
            {
                "k": 6,
                "h": 2,
                "show": 2
            },
            {
                "k": 7,
                "h": 1,
                "show": 1
            }
        ],
        "path": [],
        "preds": [],
        "cur": null,
        "fresh": 7,
        "cap": "키 7 · 동전 뒤 · 높이 1",
        "cap2": "L1 3개 · L2 1개 · L3 0개",
        "cap3": "",
        "log": "키 7을 넣습니다. 동전을 던져 앞면이 나오면 한 층 올리고 뒷면이 나오면 멈춥니다. 결과가 뒤이므로 노드의 높이는 1입니다.",
        "key": "step-2",
        "name": "삽입 7",
        "kind": "원리",
        "goal": 0,
        "title": "키 7을 넣습니다",
        "body": "키 7을 넣습니다. 동전을 던져 앞면이 나오면 한 층 올리고 뒷면이 나오면 멈춥니다. 결과가 뒤이므로 노드의 높이는 1입니다.",
        "hud": [
            [
                "현재 연산",
                "키 6·7",
                ""
            ],
            [
                "진행",
                "3 / 8",
                ""
            ],
            [
                "노드 수",
                "3",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "키 6을 넣습니다 → 키 7을 넣습니다"
            ]
        ]
    },
    {
        "nodes": [
            {
                "k": 3,
                "h": 1,
                "show": 1
            },
            {
                "k": 6,
                "h": 2,
                "show": 2
            },
            {
                "k": 7,
                "h": 1,
                "show": 1
            },
            {
                "k": 9,
                "h": 3,
                "show": 3
            },
            {
                "k": 12,
                "h": 1,
                "show": 1
            }
        ],
        "path": [],
        "preds": [],
        "cur": null,
        "fresh": 12,
        "cap": "키 12 · 동전 뒤 · 높이 1",
        "cap2": "L1 5개 · L2 2개 · L3 1개",
        "cap3": "",
        "log": "키 12를 넣습니다. 동전을 던져 앞면이 나오면 한 층 올리고 뒷면이 나오면 멈춥니다. 결과가 뒤이므로 노드의 높이는 1입니다.",
        "key": "step-3",
        "name": "삽입 9·12",
        "kind": "원리",
        "goal": 1,
        "title": "키 12를 넣습니다",
        "body": "키 9를 넣습니다. 동전을 던져 앞면이 나오면 한 층 올리고 뒷면이 나오면 멈춥니다. 결과가 앞앞뒤이므로 노드의 높이는 3입니다.<br>키 12를 넣습니다. 동전을 던져 앞면이 나오면 한 층 올리고 뒷면이 나오면 멈춥니다. 결과가 뒤이므로 노드의 높이는 1입니다.",
        "hud": [
            [
                "현재 연산",
                "키 9·12",
                ""
            ],
            [
                "진행",
                "4 / 8",
                ""
            ],
            [
                "노드 수",
                "5",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "키 7을 넣습니다 → 키 12를 넣습니다"
            ]
        ]
    },
    {
        "nodes": [
            {
                "k": 3,
                "h": 1,
                "show": 1
            },
            {
                "k": 6,
                "h": 2,
                "show": 2
            },
            {
                "k": 7,
                "h": 1,
                "show": 1
            },
            {
                "k": 9,
                "h": 3,
                "show": 3
            },
            {
                "k": 12,
                "h": 1,
                "show": 1
            },
            {
                "k": 17,
                "h": 2,
                "show": 2
            }
        ],
        "path": [],
        "preds": [],
        "cur": null,
        "fresh": 17,
        "cap": "키 17 · 동전 앞뒤 · 높이 2",
        "cap2": "L1 6개 · L2 3개 · L3 1개",
        "cap3": "",
        "log": "키 17을 넣습니다. 동전을 던져 앞면이 나오면 한 층 올리고 뒷면이 나오면 멈춥니다. 결과가 앞뒤이므로 노드의 높이는 2입니다.",
        "key": "step-4",
        "name": "삽입 17",
        "kind": "원리",
        "goal": 1,
        "title": "키 17을 넣습니다",
        "body": "키 17을 넣습니다. 동전을 던져 앞면이 나오면 한 층 올리고 뒷면이 나오면 멈춥니다. 결과가 앞뒤이므로 노드의 높이는 2입니다.",
        "hud": [
            [
                "현재 연산",
                "키 17·19",
                ""
            ],
            [
                "진행",
                "5 / 8",
                ""
            ],
            [
                "노드 수",
                "6",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "키 12를 넣습니다 → 키 17을 넣습니다"
            ]
        ]
    },
    {
        "nodes": [
            {
                "k": 3,
                "h": 1,
                "show": 1
            },
            {
                "k": 6,
                "h": 2,
                "show": 2
            },
            {
                "k": 7,
                "h": 1,
                "show": 1
            },
            {
                "k": 9,
                "h": 3,
                "show": 3
            },
            {
                "k": 12,
                "h": 1,
                "show": 1
            },
            {
                "k": 17,
                "h": 2,
                "show": 2
            },
            {
                "k": 19,
                "h": 1,
                "show": 1
            },
            {
                "k": 21,
                "h": 2,
                "show": 2
            }
        ],
        "path": [],
        "preds": [],
        "cur": null,
        "fresh": 21,
        "cap": "키 21 · 동전 앞뒤 · 높이 2",
        "cap2": "L1 8개 · L2 4개 · L3 1개",
        "cap3": "",
        "log": "키 21을 넣습니다. 동전을 던져 앞면이 나오면 한 층 올리고 뒷면이 나오면 멈춥니다. 결과가 앞뒤이므로 노드의 높이는 2입니다.",
        "key": "step-5",
        "name": "삽입 19·21",
        "kind": "원리",
        "goal": 1,
        "title": "키 21을 넣습니다",
        "body": "키 19를 넣습니다. 동전을 던져 앞면이 나오면 한 층 올리고 뒷면이 나오면 멈춥니다. 결과가 뒤이므로 노드의 높이는 1입니다.<br>키 21을 넣습니다. 동전을 던져 앞면이 나오면 한 층 올리고 뒷면이 나오면 멈춥니다. 결과가 앞뒤이므로 노드의 높이는 2입니다.",
        "hud": [
            [
                "현재 연산",
                "키 21",
                ""
            ],
            [
                "진행",
                "6 / 8",
                ""
            ],
            [
                "노드 수",
                "8",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "키 17을 넣습니다 → 키 21을 넣습니다"
            ]
        ]
    },
    {
        "nodes": [
            {
                "k": 3,
                "h": 1,
                "show": 1
            },
            {
                "k": 6,
                "h": 2,
                "show": 2
            },
            {
                "k": 7,
                "h": 1,
                "show": 1
            },
            {
                "k": 9,
                "h": 3,
                "show": 3
            },
            {
                "k": 12,
                "h": 1,
                "show": 1
            },
            {
                "k": 17,
                "h": 2,
                "show": 2
            },
            {
                "k": 19,
                "h": 1,
                "show": 1
            },
            {
                "k": 21,
                "h": 2,
                "show": 2
            },
            {
                "k": 25,
                "h": 1,
                "show": 1
            }
        ],
        "path": [],
        "preds": [],
        "cur": null,
        "fresh": 25,
        "cap": "키 25 · 동전 뒤 · 높이 1",
        "cap2": "L1 9개 · L2 4개 · L3 1개",
        "cap3": "",
        "log": "키 25를 넣습니다. 동전을 던져 앞면이 나오면 한 층 올리고 뒷면이 나오면 멈춥니다. 결과가 뒤이므로 노드의 높이는 1입니다.",
        "key": "step-6",
        "name": "삽입 25",
        "kind": "원리",
        "goal": 2,
        "title": "키 25를 넣습니다",
        "body": "키 25를 넣습니다. 동전을 던져 앞면이 나오면 한 층 올리고 뒷면이 나오면 멈춥니다. 결과가 뒤이므로 노드의 높이는 1입니다.",
        "hud": [
            [
                "현재 연산",
                "키 25·26",
                ""
            ],
            [
                "진행",
                "7 / 8",
                ""
            ],
            [
                "노드 수",
                "9",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "키 21을 넣습니다 → 키 25를 넣습니다"
            ]
        ]
    },
    {
        "nodes": [
            {
                "k": 3,
                "h": 1,
                "show": 1
            },
            {
                "k": 6,
                "h": 2,
                "show": 2
            },
            {
                "k": 7,
                "h": 1,
                "show": 1
            },
            {
                "k": 9,
                "h": 3,
                "show": 3
            },
            {
                "k": 12,
                "h": 1,
                "show": 1
            },
            {
                "k": 17,
                "h": 2,
                "show": 2
            },
            {
                "k": 19,
                "h": 1,
                "show": 1
            },
            {
                "k": 21,
                "h": 2,
                "show": 2
            },
            {
                "k": 25,
                "h": 1,
                "show": 1
            },
            {
                "k": 26,
                "h": 3,
                "show": 3
            }
        ],
        "path": [],
        "preds": [],
        "cur": null,
        "fresh": 0,
        "cap": "L1 10 → L2 5 → L3 2",
        "cap2": "포인터 17개 · 노드당 평균 1.7",
        "cap3": "",
        "log": "정리 — 위층으로 갈수록 노드 수가 대략 절반씩 줄었습니다(10 → 5 → 2). 앞면 확률이 1/2이면 노드당 포인터 수의 기대값은 2입니다. 이 분포 덕분에 위층에서 크게 건너뛰고 아래층에서 좁혀 가는 탐색이 가능합니다.",
        "key": "done",
        "name": "레벨 분포",
        "kind": "정리",
        "goal": 2,
        "title": "정리",
        "body": "키 26을 넣습니다. 동전을 던져 앞면이 나오면 한 층 올리고 뒷면이 나오면 멈춥니다. 결과가 앞앞뒤이므로 노드의 높이는 3입니다.<br>정리 — 위층으로 갈수록 노드 수가 대략 절반씩 줄었습니다(10 → 5 → 2). 앞면 확률이 1/2이면 노드당 포인터 수의 기대값은 2입니다. 이 분포 덕분에 위층에서 크게 건너뛰고 아래층에서 좁혀 가는 탐색이 가능합니다.",
        "hud": [
            [
                "현재 연산",
                "레벨 분포",
                ""
            ],
            [
                "진행",
                "8 / 8",
                ""
            ],
            [
                "노드 수",
                "10",
                ""
            ]
        ],
        "wide": true,
        "deltas": [
            [
                "~",
                "키 25를 넣습니다 → 정리"
            ]
        ]
    }
];
    window.CsFlow.viz25.stage({mount:mount,title:"스킵 리스트",goals:["노드가 여러 높이의 연결을 갖는 것을 본다", "동전 던지기로 새 노드의 높이를 정한다", "위층으로 갈수록 노드 수가 줄어드는 것을 읽는다"],steps:STEPS,legend:[{tone:'accent',text:'현재 원소'},{tone:'ok',text:'처리한 원소'}],
    /**
     * 3개 층(L1~L3)에 키 노드를 최종 위치와 같은 열에 놓는다. 같은 층의 이웃 노드와 한 층 아래 같은 키 노드를
     * 연결선으로 잇고, 이번에 넣은 노드는 강조하며 낮은 층부터 차례로 나타난다.
     *
     * @param svg 그릴 SVG 루트
     * @param s 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 (box · text · link ...)
     */
    scene:function(svg,s,prev,t,k){
        /**
         * 블록 가로 반폭. 적힌 글이 길면 넓힌다.
         *
         * @param value 블록에 적는 글
         * @returns 가로 반폭
         */
        function halfW(value) { return Math.max(24, k.textW(String(value), 10) / 2 + 10); }
        /**
         * 같은 층의 두 블록 옆면을 잇는 흐린 연결선을 그린다. 글자를 가로지르지 않게 옆면 중간 높이를 잇는다.
         *
         * @param a 출발 블록 중심 [x, y]
         * @param aw 출발 블록 가로 반폭 (시작점이면 0)
         * @param b 도착 블록 중심 [x, y]
         * @param bw 도착 블록 가로 반폭
         */
        function edge(a,aw,b,bw) {
            k.link(svg,{x1:a[0]+aw+4,y1:a[1]+10,x2:b[0]-bw-4,y2:b[1]+10,tone:'calm',op:0.5});
        }
        /**
         * 한 층 아래 같은 키 블록에서 위 블록으로 올라가는 흐린 연결선을 그린다.
         *
         * @param p 위 블록 중심 [x, y]
         */
        function rise(p) {
            k.link(svg,{x1:p[0],y1:p[1]+LAYER-24,x2:p[0],y2:p[1]+56,tone:'calm',op:0.5});
        }
        /**
         * 값을 적은 입체 블록 하나를 그린다. 지금 원소는 떠오르고 처리한 원소는 완료 색이다.
         *
         * @param p 블록 중심 [x, y]
         * @param value 블록에 적는 글
         * @param hot 지금 강조할 원소인지
         * @param done 처리를 마친 원소인지
         */
        function node(p,value,hot,done) { var hw=Math.max(24,k.textW(String(value),10)/2+10); k.box(svg,{cx:p[0],cy:p[1],hw:hw,hh:16,body:28,tone:done?'ok':'accent',state:hot?'now':done?'done':'idle',rise:hot?5*k.ez(t):0}); k.text(svg,{x:p[0],y:p[1],text:String(value),size:10,bold:true}); }
        /**
         * 블록 밖에 보조 글자를 적는다.
         *
         * @param x 글자 중심 x
         * @param y 글자 중심 y
         * @param value 적을 글
         */
        function label(x,y,value) { k.text(svg,{x:x,y:y,text:value,size:10,plate:true,wrap:210}); }

        var slots=STEPS[STEPS.length-1].nodes;
        for(var level=0;level<3;level++){
            var priorPoint=[-345,110-level*LAYER], priorW=halfW('H');
            label(-405,priorPoint[1],'L'+(level+1));
            node(priorPoint,'H',false,false);
            if(level) rise(priorPoint);
            for(var i=0;i<s.nodes.length;i++){
                var n=s.nodes[i], slot=0;
                for(var si=0;si<slots.length;si++) if(slots[si].k===n.k) slot=si;
                var p=[-280+slot*65,priorPoint[1]];
                if(n.show<=level) continue;
                var existed=false;
                if(prev) for(var j=0;j<prev.nodes.length;j++) if(prev.nodes[j].k===n.k&&prev.nodes[j].show>level) existed=true;
                if(!existed&&t<level/3) continue;
                edge(priorPoint,priorW,p,halfW(n.k));
                node(p,String(n.k),n.k===s.fresh||!existed,false);
                if(level) rise(p);
                priorPoint=p;
                priorW=halfW(n.k);
            }
        }
    }});
})();