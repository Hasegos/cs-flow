/**
 * 스레드 풀 — 2.5D 시각화
 *
 * 요청이 작업 큐에 쌓이고 워커 세 개가 작업을 하나씩 가져가 처리하는 모습을 따라간다.
 * 워커를 새로 만들지 않고 재사용하는 것과, 큐가 길어지는 것을 본다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var TITLE = "스레드 풀";
    var GOALS = [
        '미리 만든 워커에 작업을 나눠 주고 남는 작업이 큐에 쌓이는 방식',
        '끝난 워커가 큐의 다음 작업을 이어받아 재사용되는 과정',
        '마지막 작업까지의 처리 시간과 풀 크기를 정하는 출발점'
    ];
    var NODES = [
    {
        "name": "요청",
        "x": -240,
        "y": -70
    },
    {
        "name": "작업 큐",
        "x": -60,
        "y": -70
    },
    {
        "name": "Worker 1",
        "x": 150,
        "y": -130
    },
    {
        "name": "Worker 2",
        "x": 150,
        "y": 0
    },
    {
        "name": "Worker 3",
        "x": 150,
        "y": 130
    }
];
    
    var STEPS = [
    {
        "key": "step-0",
        "name": "풀 초기화",
        "kind": "원리",
        "goal": 0,
        "title": "풀 초기화",
        "body": "작업자 3개를 미리 만듭니다. 작업마다 생성하는 비용을 줄입니다.",
        "from": 2,
        "to": -1,
        "hot": [2, 3, 4],
        "values": [
            "작업 1~7",
            "비어 있음",
            "IDLE",
            "IDLE",
            "IDLE"
        ],
        "hud": [
            [
                "단계",
                "1 / 7",
                ""
            ],
            [
                "현재",
                "워커 3개",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "Worker 3개 생성"
    },
    {
        "key": "step-1",
        "name": "첫 배정",
        "kind": "원리",
        "goal": 0,
        "title": "첫 배정",
        "body": "t=0에 작업 1,2,3이 도착해 각각 3단위 동안 실행합니다.",
        "from": 1,
        "to": 2,
        "go": [2, 3, 4],
        "values": [
            "1,2,3 도착",
            "비어 있음",
            "작업 1",
            "작업 2",
            "작업 3"
        ],
        "hud": [
            [
                "단계",
                "2 / 7",
                ""
            ],
            [
                "현재",
                "워커 3개",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "작업1·2·3 배정"
    },
    {
        "key": "step-2",
        "name": "대기 큐",
        "kind": "원리",
        "goal": 0,
        "title": "대기 큐",
        "body": "t=1에 작업 4,5(각 2단위)가 와도 작업자가 모두 바빠 큐에 남습니다.",
        "from": 0,
        "to": 1,
        "values": [
            "4,5 도착",
            "4 | 5",
            "작업 1",
            "작업 2",
            "작업 3"
        ],
        "hud": [
            [
                "단계",
                "3 / 7",
                ""
            ],
            [
                "현재",
                "작업 큐",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "작업4·5 enqueue"
    },
    {
        "key": "step-3",
        "name": "큐 증가",
        "kind": "원리",
        "goal": 1,
        "title": "큐 증가",
        "body": "t=2에 작업 6(1단위)도 큐 뒤에 들어옵니다. 최대 대기 작업은 3개입니다.",
        "from": 0,
        "to": 1,
        "values": [
            "6 도착",
            "4 | 5 | 6",
            "작업 1",
            "작업 2",
            "작업 3"
        ],
        "hud": [
            [
                "단계",
                "4 / 7",
                ""
            ],
            [
                "현재",
                "작업 큐",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "작업6 enqueue"
    },
    {
        "key": "step-4",
        "name": "재사용",
        "kind": "원리",
        "goal": 1,
        "title": "재사용",
        "body": "t=3에 앞 작업이 끝나 4,5,6을 배정합니다. 같은 시각 도착한 7(2단위)은 큐에서 기다립니다.",
        "from": 1,
        "to": 4,
        "go": [2, 3, 4],
        "values": [
            "7 도착",
            "7",
            "작업 4",
            "작업 5",
            "작업 6"
        ],
        "hud": [
            [
                "단계",
                "5 / 7",
                ""
            ],
            [
                "현재",
                "워커 3개",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "4·5·6 dequeue"
    },
    {
        "key": "step-5",
        "name": "마지막 배정",
        "kind": "원리",
        "goal": 2,
        "title": "마지막 배정",
        "body": "t=4에 Worker 3이 1단위짜리 작업 6을 끝내고 큐의 7을 실행합니다.",
        "from": 1,
        "to": 4,
        "values": [
            "모두 도착",
            "비어 있음",
            "작업 4",
            "작업 5",
            "작업 7"
        ],
        "hud": [
            [
                "단계",
                "6 / 7",
                ""
            ],
            [
                "현재",
                "Worker 3",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "Worker3 → 작업7"
    },
    {
        "key": "summary",
        "name": "정리",
        "kind": "원리",
        "goal": 2,
        "title": "정리",
        "body": "t=6에 7개 작업이 완료됩니다. 4코어 CPU 작업은 4개 안팎, 계산1·대기3 예시는 16개가 출발점이며 측정으로 정합니다.",
        "from": -1,
        "to": -1,
        "values": [
            "7개 완료",
            "비어 있음",
            "IDLE",
            "IDLE",
            "IDLE"
        ],
        "hud": [
            [
                "단계",
                "7 / 7",
                ""
            ],
            [
                "현재",
                "완료",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": true,
        "flow": "작업 7개 모두 완료"
    }
];

    /**
     * 위쪽에 요청과 작업 큐 두 칸, 아래쪽에 워커 세 칸(W1~W3)을 놓는다. 이번 단계의 이동은 선과 고리로 그리고, 맨 위에 그 단계의 일(flow)을 적는다. 칸 아래에는
     * 칸마다의 상태 값을 적고, 지금 처리 중인 칸은 강조한다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 (box · text · link ...)
     */
    function scene(svg, step, prev, t, k) {
        var pts=[[-165,-145],[165,-145],[-200,115],[0,115],[200,115]], i, p, tone;
        var go=step.go||(step.to>=0?[step.to]:[]);
        var lit=step.hot||(go.length?go:[step.from]);
        go.forEach(function(dest) {
            var a=pts[step.from],b=pts[dest];
            k.link(svg,{x1:step.from===0?a[0]+128:a[0],y1:step.from===0?a[1]:-24,x2:step.from===0?b[0]-128:b[0],y2:step.from===0?b[1]:b[1]-42,tone:'accent',t:k.ez(t),ring:'accent',head:13});
        });
        k.text(svg,{x:0,y:-260,text:step.flow||'큐에서 빈 워커에 작업 배정',size:10,bold:true,wrap:550,plate:true,tone:'accent'});
        for(i=0;i<pts.length;i++) {
            p=pts[i]; tone=lit.indexOf(i)>=0?'accent':'calm';
            k.box(svg,{cx:p[0],cy:p[1],hw:i<2?120:86,hh:34,body:38,tone:tone,state:tone==='accent'?'now':'done'});
            k.text(svg,{x:p[0],y:p[1],text:i<2?NODES[i].name:'W'+(i-1),size:10,bold:true});
            k.text(svg,{x:p[0],y:p[1]+101,text:step.values[i],size:9.5,wrap:i<2?260:180,plate:true});
        }
        k.text(svg,{x:0,y:277,text:'워커 3개를 재사용합니다',size:8.5,wrap:550});
    }
    window.CsFlow.viz25.stage({ mount:mount, title:TITLE, goals:GOALS, steps:STEPS,
        readable:true, view:'-320 -290 640 625',
        legend:[{tone:'accent',text:'현재 처리'},{tone:'calm',text:'참여자 · 저장 상태'}],
        scene:scene });
})();