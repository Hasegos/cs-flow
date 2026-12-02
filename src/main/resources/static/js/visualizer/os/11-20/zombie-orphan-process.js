/**
 * 좀비와 고아 프로세스 — 2.5D 시각화
 *
 * fork 로 만든 자식이 끝나도 부모가 wait 하기 전까지 좀비로 남는 것과, 부모가 먼저
 * 끝난 자식이 init 에 입양되는 고아 사례를 따라간다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var TITLE = "좀비와 고아 프로세스";
    var GOALS = [
        '종료한 자식이 좀비로 남는 이유',
        '부모의 wait 로 좀비를 회수하는 것과 고아가 생기는 경우',
        '고아를 새 부모가 입양하는 과정과 좀비 · 고아의 구분'
    ];
    var NODES = [
    {
        "name": "init",
        "x": -200,
        "y": -110
    },
    {
        "name": "부모",
        "x": 0,
        "y": -110
    },
    {
        "name": "자식",
        "x": 0,
        "y": 80
    },
    {
        "name": "프로세스 표",
        "x": 220,
        "y": 80
    }
];
    
    var STEPS = [
    {
        "key": "step-0",
        "name": "fork",
        "kind": "원리",
        "goal": 0,
        "title": "fork",
        "body": "부모가 자식을 만들면 PID·PPID와 상태가 커널 표에 기록됩니다.",
        "from": 1,
        "to": 2,
        "values": [
            "PID 1",
            "PID 100",
            "PID 101 · R",
            "101 → PPID 100"
        ],
        "hud": [
            [
                "단계",
                "1 / 7",
                ""
            ],
            [
                "현재",
                "자식",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "fork → PID101"
    },
    {
        "key": "step-1",
        "name": "자식 종료",
        "kind": "원리",
        "goal": 0,
        "title": "자식 종료",
        "body": "exit한 자식은 메모리를 반납하지만 종료 상태와 PID는 남습니다.",
        "from": 2,
        "to": 3,
        "values": [
            "PID 1",
            "실행 중",
            "Z · 종료",
            "101: Z"
        ],
        "hud": [
            [
                "단계",
                "2 / 7",
                ""
            ],
            [
                "현재",
                "프로세스 표",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "exit → 종료 상태 보관"
    },
    {
        "key": "step-2",
        "name": "좀비 유지",
        "kind": "원리",
        "goal": 0,
        "title": "좀비 유지",
        "body": "부모가 wait하지 않으면 종료 기록이 남습니다. 이미 종료해 kill로 없앨 수 없습니다.",
        "from": 3,
        "to": -1,
        "values": [
            "PID 1",
            "wait 안 함",
            "Z · 실행 안 함",
            "101: Z"
        ],
        "hud": [
            [
                "단계",
                "3 / 7",
                ""
            ],
            [
                "현재",
                "프로세스 표",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "wait 전까지 Z 유지"
    },
    {
        "key": "step-3",
        "name": "회수",
        "kind": "원리",
        "goal": 1,
        "title": "회수",
        "body": "부모의 waitpid가 종료 상태를 읽고 커널이 자식 표 항목을 제거합니다.",
        "from": 1,
        "to": 3,
        "values": [
            "PID 1",
            "waitpid(101)",
            "회수됨",
            "101 항목 없음"
        ],
        "hud": [
            [
                "단계",
                "4 / 7",
                ""
            ],
            [
                "현재",
                "프로세스 표",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "waitpid → 항목 회수"
    },
    {
        "key": "step-4",
        "name": "고아 사례",
        "kind": "원리",
        "goal": 1,
        "title": "고아 사례",
        "body": "별도 사례로 자식이 실행 중일 때 부모가 먼저 종료합니다.",
        "from": 1,
        "to": 2,
        "values": [
            "PID 1",
            "종료",
            "101 · R",
            "PPID 재지정"
        ],
        "hud": [
            [
                "단계",
                "5 / 7",
                ""
            ],
            [
                "현재",
                "자식",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "부모 exit · 자식 R"
    },
    {
        "key": "step-5",
        "name": "입양",
        "kind": "원리",
        "goal": 2,
        "title": "입양",
        "body": "가까운 subreaper가 있으면 그쪽, 없으면 PID 1이 새 부모가 됩니다. 자식 실행은 계속됩니다.",
        "from": 0,
        "to": 2,
        "values": [
            "새 부모",
            "종료",
            "R · PPID 1 예시",
            "101 → PPID 1"
        ],
        "hud": [
            [
                "단계",
                "6 / 7",
                ""
            ],
            [
                "현재",
                "자식",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "reparent → PPID1"
    },
    {
        "key": "summary",
        "name": "정리",
        "kind": "원리",
        "goal": 2,
        "title": "정리",
        "body": "좀비는 종료 상태 회수 대기, 고아는 부모가 먼저 종료된 살아 있는 자식입니다. 새 부모도 wait로 회수해야 합니다.",
        "from": 3,
        "to": -1,
        "values": [
            "회수 책임",
            "종료 순서",
            "Z ≠ 고아",
            "wait 필수"
        ],
        "hud": [
            [
                "단계",
                "7 / 7",
                ""
            ],
            [
                "현재",
                "프로세스 표",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": true,
        "flow": ""
    }
];

    /**
     * init · 부모 · 자식 · 프로세스 표 네 칸을 2 x 2 로 놓고, 이번 단계에서 신호가 넘어가는 칸 사이를 선과 고리로 잇는다. 칸 아래에는 칸마다의 상태 값을 적고,
     * 맨 아래에 그 단계의 일(flow)을 적는다. 지금 처리 중인 칸은 강조한다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 (box · text · link ...)
     */
    function scene(svg, step, prev, t, k) {
        var pts=[[-165,-170],[165,-170],[-165,80],[165,80]],i,p,tone;
        if(step.to>=0) {
            var a=pts[step.from],b=pts[step.to];
            var across=a[1]===b[1], right=b[0]>a[0];
            k.link(svg,{x1:across?a[0]+(right?147:-147):a[0],y1:across?a[1]:a[1]+158,x2:across?b[0]+(right?-147:147):b[0],y2:across?b[1]:b[1]-48,tone:'accent',t:k.ez(t),ring:'accent',head:13});
        }
        for(i=0;i<pts.length;i++) {
            p=pts[i]; tone=i===(step.to>=0?step.to:step.from)?'accent':'calm';
            k.box(svg,{cx:p[0],cy:p[1],hw:139,hh:43,body:46,tone:tone,state:tone==='accent'?'now':'done'});
            k.text(svg,{x:p[0],y:p[1],text:NODES[i].name,size:9.5,bold:true});
            k.text(svg,{x:p[0],y:p[1]+144,text:step.values[i],size:9,wrap:265,plate:true});
        }
        k.text(svg,{x:0,y:290,text:step.flow||'종료 상태는 부모가 wait로 회수',size:9.5,wrap:550,bold:true,plate:true,tone:'accent'});
    }
    window.CsFlow.viz25.stage({ mount:mount, title:TITLE, goals:GOALS, steps:STEPS,
        readable:true, view:'-330 -250 660 590',
        legend:[{tone:'accent',text:'현재 처리'},{tone:'calm',text:'참여자 · 저장 상태'}],
        scene:scene });
})();