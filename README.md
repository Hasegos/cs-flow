<div align="center">

# CS Flow

**CS 지식을 눈으로 보며 익히는 학습 플랫폼**

외우는 대신 직접 돌려 보며 이해합니다. 개념마다 시각화를 조작하고, 퀴즈로 확인합니다.

[**csflow.kr**](https://csflow.kr)

![Java](https://img.shields.io/badge/Java-21-007396?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.0.11-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![Thymeleaf](https://img.shields.io/badge/Thymeleaf-005F0F?style=flat-square&logo=thymeleaf&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![JavaScript](https://img.shields.io/badge/Vanilla%20JS-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![SVG](https://img.shields.io/badge/SVG-FFB13B?style=flat-square&logo=svg&logoColor=black)

<img src="img/home.png" alt="CS Flow 홈" width="880">

</div>

<br>

## 프로젝트 소개

CS 전공 지식은 글로만 읽으면 머릿속에서 그려지지 않는 것이 많습니다. 페이지 교체 알고리즘, TCP 혼잡 제어, B-Tree 분할, MVCC 같은 개념은 **시간에 따라 상태가 변하는 과정**이 핵심입니다.

CS Flow는 이런 개념을 단계별로 직접 실행해 보게 만든 학습 사이트입니다. 한 토픽은 세 탭으로 구성됩니다.

| 탭 | 내용 |
|---|---|
| 큰 그림 | 왜 필요한지, 무엇이 문제인지, 핵심 개념을 글로 정리 |
| 작동 원리 | 2.5D 시각화. 재생 · 이전 · 다음 · 처음으로, 단계 목록에서 번호를 눌러 바로 이동. 단계마다 설명 · 핵심 · 달라진 점이 함께 바뀜 |
| 퀴즈 | 4지선다 · 힌트 · 해설. 전 문항을 맞히면 학습 완료로 기록 |

토픽 바깥에는 면접 대비 계획, 에러 메시지 사전, 이용 가이드가 있습니다.

본문은 공식 문서 · 논문 · 교재로 확인한 사실만 씁니다.

<br>

## 과목

**7개 과목 138개 토픽**을 공개했습니다.

| 과목 | 토픽 | 다루는 내용 (일부) |
|---|---:|---|
| 컴퓨터 구조 | 20 | 파이프라이닝, 캐시 메모리, 가상 메모리, 분기 예측, IEEE 754 |
| 운영체제 | 22 | CPU 스케줄링, 교착 상태, 프로세스 동기화, Copy-on-Write, I/O 멀티플렉싱, 가비지 컬렉션 |
| 네트워크 | 25 | TCP 혼잡 제어, HTTPS / TLS, DNS, HTTP/3 · QUIC, 처리율 제한, OAuth 2.0 |
| 자료구조 | 21 | 해시 테이블, 힙, 트라이, 세그먼트 트리, 블룸 필터 |
| 알고리즘 | 20 | 다익스트라, 벨만-포드, 분할 정복, KMP, 단조 스택 |
| 데이터베이스 | 23 | 인덱스, 트랜잭션, MVCC, 백업 / 복구(WAL), N+1 문제, 캐시 전략 |
| 로봇 · 임베디드 | 7 | ROS 2 노드 · 토픽, 서비스 · 액션, DDS QoS, PID 제어, 칼만 필터, tf2 좌표 변환, launch · 파라미터 |

<br>

## 화면 구성

### 큰 그림 · 작동 원리

<table>
  <tr>
    <td width="50%"><img src="img/overview.png" alt="큰 그림 탭"></td>
    <td width="50%"><img src="img/visualizer.png" alt="작동 원리 탭 (시각화)"></td>
  </tr>
  <tr>
    <td align="center">개념을 글과 구조로 정리</td>
    <td align="center">시각화를 직접 조작</td>
  </tr>
</table>

### 퀴즈

<table>
  <tr>
    <td width="50%"><img src="img/quiz.png" alt="퀴즈 탭"></td>
  </tr>
  <tr>
    <td align="center">정답은 서버에서만 채점 (힌트 → 해설)</td>
  </tr>
</table>

### 과목 · 검색 · 내 학습

<table>
  <tr>
    <td width="33%"><img src="img/subject.png" alt="과목 페이지"></td>
    <td width="33%"><img src="img/search.png" alt="검색"></td>
    <td width="33%"><img src="img/study.png" alt="내 학습"></td>
  </tr>
  <tr>
    <td align="center">태그 필터 · 정렬(기본 · 조회 · 인기)</td>
    <td align="center">전체 토픽 검색</td>
    <td align="center">과목별 진행률 · 북마크 · 학습 중 · 완료</td>
  </tr>
</table>

### 면접 대비 · 에러 사전 · 이용 가이드

<table>
  <tr>
    <td width="33%"><img src="img/interview.png" alt="면접 대비 계획"></td>
    <td width="33%"><img src="img/errors.png" alt="에러 메시지 사전"></td>
    <td width="33%"><img src="img/guide.png" alt="이용 가이드"></td>
  </tr>
  <tr>
    <td align="center">면접일까지 CS 질문을 날마다 배분</td>
    <td align="center">에러 메시지 원문으로 원인 찾기</td>
    <td align="center">보는 법과 단축키를 한 장에</td>
  </tr>
</table>

### 테마 · 모바일

<table>
  <tr>
    <td width="66%"><img src="img/light.png" alt="라이트 테마"></td>
    <td width="34%"><img src="img/mobile.png" alt="모바일"></td>
  </tr>
  <tr>
    <td align="center">다크 / 라이트 테마</td>
    <td align="center">모바일 반응형</td>
  </tr>
</table>

<br>

## 주요 기능

- **학습 시각화** — 바닐라 JS와 SVG로 구현하며 재생 · 이전 · 다음 · 처음으로를 제공합니다. 화면의 수치와 설명은 토픽 단계 데이터에서 나오며 사이트 테마(다크 / 라이트)를 따릅니다.
- **2.5D 시각화** — 138개 토픽 모두 SVG 2.5D 장면으로 보여 줍니다. 공통 라이브러리(`viz25`)가 장면 · 카메라 · 재생을 맡고, 토픽 파일은 단계 데이터와 `scene` 함수만 가집니다. 단계마다 설명 · 핵심 · 달라진 점을 함께 보여 주고, 키보드(`Space` · `←` `→` · `R`)로도 넘길 수 있습니다.
- **면접 대비 계획** — 직무와 면접일, 하루 학습 시간을 넣으면 CS 면접 질문 516개를 날마다 배분합니다. 계획과 답변 기록은 서버에 올리지 않고 브라우저에만 담기며, 계획 주소를 복사하면 다른 기기에서 같은 계획을 이어갈 수 있습니다.
- **퀴즈 서버 채점** — 정답은 화면에 내려가지 않고 서버에서만 채점합니다.
- **내 학습** — 로그인 없이 브라우저(localStorage)에 학습 상태 · 북마크 · 마지막 학습 토픽을 저장합니다. 저장값은 읽을 때마다 형식을 검증합니다. 홈에서는 마지막 토픽으로 이어서 학습할 수 있습니다.
- **검색 · 필터** — 제목 · 태그 · 영문 이름 검색, 과목별 태그 필터, 조회순 · 인기순 정렬.
- **에러 메시지 사전** — 실제로 만나는 에러 메시지를 공식 문서 · 저장소 출처와 함께 정리하고, 직접 재현해 확인한 항목만 검색에 노출합니다. 관련 토픽에서 연결됩니다.
- **토픽 이동** — 탭 끝의 다음 단계 버튼, 같은 과목 안에서 이어지는 이전 · 다음 토픽 링크.
- **좋아요 · 공유** — 중복 방지, 링크 복사, 카카오톡 공유.
- **SEO · 공유** — 토픽별 meta description · canonical · JSON-LD(학습 자료, 퀴즈, 이동 경로), sitemap.xml, AI 검색 · 답변 엔진용 llms.txt, 토픽 · 과목 · 에러별 링크 미리보기 이미지.
- **성능** — 공개 토픽 · 퀴즈 데이터를 Caffeine으로 캐시하고, 움직임이 있을 때만 그립니다.

<br>

## 기술 스택

| 구분 | 사용 기술 |
|---|---|
| Backend | Java 21, Spring Boot 4.0.11, Spring Data JPA, Caffeine |
| Frontend | Thymeleaf, 바닐라 JavaScript, SVG, CSS(BEM) |
| Database | PostgreSQL |
| Build | Maven |

<br>

## 아키텍처

### 계층 구조

```mermaid
flowchart LR
    B[Browser] --> I[Interceptor]
    I --> C[Controller<br/>Home · Subject · Topic · Study · Quiz · Like<br/>ErrorEntry · Interview · Policy · Sitemap]
    C --> S[Service<br/>Caffeine 캐시]
    S --> R[Repository<br/>JPA]
    R --> D[(PostgreSQL)]
    C --> T[Thymeleaf 템플릿]
    T --> V[시각화 JS<br/>SVG 2.5D]
```

### 토픽 구성

토픽 하나는 아래 파일들로 이루어지고, 10개 토픽 단위 폴더로 묶습니다. 시각화는 `{묶음}/` 바로 아래에 있습니다.

```
templates/topics/{과목}/{묶음}/{slug}.html                    큰 그림 · 작동 원리 · 퀴즈 뼈대
static/js/visualizer/{과목}/{묶음}/{slug}.js                  2.5D 시각화 (전체 138개)
```

### 정적 JS 폴더

```
static/js/common/      전 화면: core · font · side-nav · tabbar · theme · shortcuts / 토픽 화면만: topic-tabs · reading-progress / learning
static/js/pages/       화면 하나가 쓰는 것: home · interview(+ plan-engine · plan-store) · search · study
static/js/topic/       토픽 상세 화면 기능: like · quiz · share
static/js/visualizer/  시각화 (viz25/, {과목}/{묶음}/)
```

### 시각화 공통 코드

토픽마다 되풀이되던 DOM 틀 · 재생 제어 · 드로우 헬퍼는 공통 파일이 맡습니다. 토픽 파일에는 그 토픽의 단계 데이터와 장면 그리기만 남습니다.

```
static/js/visualizer/viz25/            2.5D 라이브러리 (카메라 · 그리기 · 글자 · 재생)
static/css/visualizer/viz25.css        시각화 틀 스타일
```

## 개발자

| | |
|---|---|
| <img src="https://github.com/Hasegos.png" width="80"> | **Hasegos**<br>기획 · 설계 · 개발 · 배포 · 운영 전체<br>[GitHub](https://github.com/Hasegos) |

<br>

## 저작권

© 2025-2026 CS Flow. All rights reserved.

이 저장소의 소스 코드와 본문, 시각화는 저작권자의 허락 없이 복제 · 배포 · 상업적 이용을 할 수 없습니다.