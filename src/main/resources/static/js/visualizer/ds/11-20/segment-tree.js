/**
 * 세그먼트 트리 — 2.5D 시각화
 *
 * 배열 5, 8, 6, 3, 2, 7, 1, 4 의 구간 합 트리를 리프부터 한 층씩 위로 만들어
 * 루트가 전체 합 36 을 갖는 데까지 간다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if(!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var STEPS=[
    {
        "show": 99,
        "st": {},
        "cap": "",
        "cap2": "",
        "arr": [],
        "log": "세그먼트 트리는 배열의 구간 정보(합, 최솟값 등)를 이진 트리에 미리 저장해 두는 자료구조입니다. 배열 5, 8, 6, 3, 2, 7, 1, 4의 구간 합 트리를 아래에서 위로 만들어 봅니다.",
        "key": "intro",
        "name": "입력 배열",
        "kind": "원리",
        "goal": 0,
        "title": "입력 배열",
        "body": "세그먼트 트리는 배열의 구간 정보(합, 최솟값 등)를 이진 트리에 미리 저장해 두는 자료구조입니다. 배열 5, 8, 6, 3, 2, 7, 1, 4의 구간 합 트리를 아래에서 위로 만들어 봅니다.",
        "hud": [
            [
                "현재 연산",
                "입력 배열",
                ""
            ],
            [
                "진행",
                "1 / 6",
                ""
            ],
            [
                "현재 연산",
                "8",
                ""
            ]
        ],
        "wide": true
    },
    {
        "show": 3,
        "st": {
            "8": "new",
            "9": "new",
            "10": "new",
            "11": "new",
            "12": "new",
            "13": "new",
            "14": "new",
            "15": "new"
        },
        "cap": "리프: 배열 원소 8개를 그대로 저장",
        "cap2": "",
        "arr": [],
        "log": "맨 아래 리프 노드 8개에 배열 원소를 그대로 저장합니다. 리프 하나가 길이 1인 구간 하나를 담당합니다.",
        "key": "step-1",
        "name": "리프 저장",
        "kind": "원리",
        "goal": 0,
        "title": "리프 저장",
        "body": "맨 아래 리프 노드 8개에 배열 원소를 그대로 저장합니다. 리프 하나가 길이 1인 구간 하나를 담당합니다.",
        "hud": [
            [
                "현재 연산",
                "리프 저장",
                ""
            ],
            [
                "진행",
                "2 / 6",
                ""
            ],
            [
                "현재 연산",
                "8",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "입력 배열 → 리프 저장"
            ]
        ]
    },
    {
        "show": 2,
        "st": {
            "4": "new",
            "5": "new",
            "6": "new",
            "7": "new"
        },
        "cap": "두 자식의 합으로 4개 노드 계산",
        "cap2": "[0, 1]=13  [2, 3]=9  [4, 5]=9  [6, 7]=5",
        "arr": [],
        "log": "한 층 위의 노드 4개를 만듭니다. 각 노드는 두 자식 구간의 합을 저장하고, 담당 구간은 두 자식 구간을 이은 것입니다.",
        "key": "step-2",
        "name": "길이 2 구간",
        "kind": "원리",
        "goal": 1,
        "title": "길이 2 구간",
        "body": "한 층 위의 노드 4개를 만듭니다. 각 노드는 두 자식 구간의 합을 저장하고, 담당 구간은 두 자식 구간을 이은 것입니다.",
        "hud": [
            [
                "현재 연산",
                "길이 2 구간",
                ""
            ],
            [
                "진행",
                "3 / 6",
                ""
            ],
            [
                "현재 연산",
                "8",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "리프 저장 → 길이 2 구간"
            ]
        ]
    },
    {
        "show": 1,
        "st": {
            "2": "new",
            "3": "new"
        },
        "cap": "두 자식의 합으로 2개 노드 계산",
        "cap2": "[0, 3]=22  [4, 7]=14",
        "arr": [],
        "log": "한 층 위의 노드 2개를 만듭니다. 각 노드는 두 자식 구간의 합을 저장하고, 담당 구간은 두 자식 구간을 이은 것입니다.",
        "key": "step-3",
        "name": "길이 4 구간",
        "kind": "원리",
        "goal": 1,
        "title": "길이 4 구간",
        "body": "한 층 위의 노드 2개를 만듭니다. 각 노드는 두 자식 구간의 합을 저장하고, 담당 구간은 두 자식 구간을 이은 것입니다.",
        "hud": [
            [
                "현재 연산",
                "길이 4 구간",
                ""
            ],
            [
                "진행",
                "4 / 6",
                ""
            ],
            [
                "현재 연산",
                "8",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "길이 2 구간 → 길이 4 구간"
            ]
        ]
    },
    {
        "show": 0,
        "st": {
            "1": "new"
        },
        "cap": "두 자식의 합으로 1개 노드 계산",
        "cap2": "[0, 7]=36",
        "arr": [],
        "log": "한 층 위의 노드 1개를 만듭니다. 각 노드는 두 자식 구간의 합을 저장하고, 담당 구간은 두 자식 구간을 이은 것입니다. 루트는 전체 구간 [0, 7]의 합 36을 저장합니다.",
        "key": "step-4",
        "name": "전체 합",
        "kind": "원리",
        "goal": 2,
        "title": "전체 합",
        "body": "한 층 위의 노드 1개를 만듭니다. 각 노드는 두 자식 구간의 합을 저장하고, 담당 구간은 두 자식 구간을 이은 것입니다. 루트는 전체 구간 [0, 7]의 합 36을 저장합니다.",
        "hud": [
            [
                "현재 연산",
                "전체 합",
                ""
            ],
            [
                "진행",
                "5 / 6",
                ""
            ],
            [
                "현재 연산",
                "8",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "길이 4 구간 → 전체 합"
            ]
        ]
    },
    {
        "show": 0,
        "st": {},
        "cap": "노드 15개 · 층 4개",
        "cap2": "",
        "arr": [],
        "log": "정리 — 원소 8개에 노드는 15개이고 층은 4개(높이 3)입니다. 구간을 절반씩 나누므로 층 수가 ⌈log2 n⌉ + 1이고, 만드는 데 O(n)이 걸립니다.",
        "key": "done",
        "name": "완성",
        "kind": "정리",
        "goal": 2,
        "title": "완성",
        "body": "정리 — 원소 8개에 노드는 15개이고 층은 4개(높이 3)입니다. 구간을 절반씩 나누므로 층 수가 ⌈log2 n⌉ + 1이고, 만드는 데 O(n)이 걸립니다.",
        "hud": [
            [
                "현재 연산",
                "완성",
                ""
            ],
            [
                "진행",
                "6 / 6",
                ""
            ],
            [
                "현재 연산",
                "8",
                ""
            ]
        ],
        "wide": true,
        "deltas": [
            [
                "~",
                "전체 합 → 완성"
            ]
        ]
    }
];
    window.CsFlow.viz25.stage({mount:mount,title:"세그먼트 트리 — 구축 과정",goals:["입력 원소를 리프에 저장한다", "두 자식의 합으로 부모 구간의 합을 만든다", "루트가 전체 구간의 합을 나타내는 것을 본다"],steps:STEPS,legend:[{tone:'accent',text:'현재 원소'},{tone:'ok',text:'처리한 원소'}],
    /**
     * 입력 단계에서는 배열 8칸을 놓고, 이후에는 노드 15개의 구간 합을 층별로 그린다. 이번 단계에 새로 계산한
     * 층은 강조하며 아래에서 올라오고, 아직 만들지 않은 위층은 숨긴다.
     *
     * @param svg 그릴 SVG 루트
     * @param s 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 (box · text · link ...)
     */
    scene:function(svg,s,prev,t,k){
/**
         * 값을 적은 입체 블록 하나를 그린다. 지금 원소는 떠오르고 처리한 원소는 완료 색이다.
         *
         * @param p 블록 중심 [x, y]
         * @param value 블록에 적는 글
         * @param hot 지금 강조할 원소인지
         * @param done 처리를 마친 원소인지
         */
        function node(p,value,hot,done) { var hw=Math.max(24,k.textW(String(value),11)/2+10); k.box(svg,{cx:p[0],cy:p[1],hw:hw,hh:16,body:28,tone:done?'ok':'accent',state:hot?'now':done?'done':'idle',rise:hot?5*k.ez(t):0}); k.text(svg,{x:p[0],y:p[1],text:String(value),size:11,bold:true}); }
        /**
         * 블록 밖에 보조 글자를 적는다.
         *
         * @param x 글자 중심 x
         * @param y 글자 중심 y
         * @param value 적을 글
         */
        function label(x,y,value) { k.text(svg,{x:x,y:y,text:value,size:11,plate:true,wrap:210}); }

var arr=[5,8,6,3,2,7,1,4],sums=[],pos=[];for(var i=8;i<16;i++)sums[i]=arr[i-8];for(i=7;i>0;i--)sums[i]=sums[i*2]+sums[i*2+1];
for(i=1;i<16;i++){var d=Math.floor(Math.log2(i)),j=i-Math.pow(2,d);pos[i]=[(j+0.5)*640/Math.pow(2,d)-320,d*105-150];}
for(i=2;i<16;i++){var parent=Math.floor(i/2);d=Math.floor(Math.log2(parent));if(d>=s.show)k.link(svg,{x1:pos[i][0],y1:pos[i][1]-18,x2:pos[parent][0],y2:pos[parent][1]+46,tone:s.st[parent]==='new'?'accent':'calm',ring:s.st[parent]==='new'?'accent':'calm',t:(s.st[parent]==='new') ? (t) : null,op:0.55});}
for(i=1;i<16;i++){d=Math.floor(Math.log2(i));if(d<s.show)continue;var p=pos[i];if(s.st[i]==='new'&&prev&&d<prev.show)p=[p[0],k.lerp(p[1]+45,p[1],k.ez(t))];node(p,String(sums[i]),s.st[i]==='new',d>=s.show);}
if(s.show===99){for(i=0;i<8;i++){node([(i-3.5)*80,120],String(arr[i]),false,false);label((i-3.5)*80,192,'['+i+']');}label(0,30,'입력 배열의 리프부터 저장');}
    }});
})();