# Bottari 엔티티 연관관계 및 DDL 스키마

## 1. 엔티티 개요

Bottari 애플리케이션은 개인 및 팀 보따리 관리 시스템으로, 다음과 같은 주요 도메인으로 구성됩니다:

- **회원 관리** (Member, FcmToken)
- **보따리 템플릿** (BottariTemplate, BottariTemplateItem, BottariTemplateHistory)
- **팀 보따리** (TeamBottari, TeamMember, TeamSharedItem, TeamPersonalItem, TeamAssignedItem)
- **신고** (Report)

## 2. 엔티티 연관관계 다이어그램

```
Member (1) 
   │
   ├─── (N) BottariTemplate (1) ─── (N) BottariTemplateItem
   │         │
   │         └─── (N) Report
   │
   ├─── (N) TeamBottari (1) ─── (N) TeamMember
   │         │                      │
   │         │                      ├─── (N) TeamPersonalItem
   │         │                      ├─── (N) TeamSharedItem
   │         │                      └─── (N) TeamAssignedItem
   │         │
   │         ├─── (N) TeamSharedItemInfo
   │         └─── (N) TeamAssignedItemInfo
   │
   └─── (N) BottariTemplateHistory (N) ─── (1) BottariTemplate
```

## 3. 엔티티별 상세 정보

### 3.1 Member (회원)

- **식별자**: `id` (AUTO_INCREMENT), `ssaid` (Samsung Secure Android ID)
- **속성**: `name`, `deleted_at`
- **특징**: Soft Delete, 유니크 제약조건 (ssaid + deleted_at, name + deleted_at)

### 3.5 BottariTemplate (보따리 템플릿)

- **연관관계**: Member (N:1)
- **속성**: `title`, `taken_count`, `created_at`, `deleted_at`
- **특징**: Soft Delete, JPA Auditing

### 3.6 BottariTemplateItem (템플릿 아이템)

- **연관관계**: BottariTemplate (N:1)
- **속성**: `name` (ItemName VO), `deleted_at`
- **특징**: Soft Delete

### 3.7 TeamBottari (팀 보따리)

- **연관관계**: Member (N:1) - owner
- **속성**: `title` (BottariTitle VO), `invite_code`, `created_at`, `deleted_at`
- **특징**: Soft Delete, JPA Auditing

### 3.8 TeamMember (팀 멤버)

- **연관관계**: TeamBottari (N:1), Member (N:1)
- **속성**: `created_at`, `deleted_at`
- **특징**: Soft Delete, JPA Auditing

### 3.9 Team Item 관련 엔티티들

- **TeamSharedItemInfo**: 공유 아이템 정보
- **TeamAssignedItemInfo**: 할당 아이템 정보
- **TeamSharedItem**: 멤버별 공유 아이템 체크 상태
- **TeamPersonalItem**: 멤버 개인 아이템
- **TeamAssignedItem**: 멤버별 할당 아이템 체크 상태

### 3.10 기타 엔티티

- **FcmToken**: Member와 1:1 관계
- **Report**: BottariTemplate 신고
- **BottariTemplateHistory**: 템플릿 사용 이력 (복합키)

## 4. DDL 스크립트

### 4.1 기본 테이블 생성

```sql
-- Member 테이블
CREATE TABLE member
(
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    ssaid      VARCHAR(255) NOT NULL,
    name       VARCHAR(10)  NOT NULL,
    deleted_at TIMESTAMP NULL,
    CONSTRAINT UK_member_ssaid_active UNIQUE (ssaid, deleted_at),
    CONSTRAINT UK_member_name_active UNIQUE (name, deleted_at)
);

-- BottariTemplate 테이블
CREATE TABLE bottari_template
(
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    title       VARCHAR(15) NOT NULL,
    member_id   BIGINT      NOT NULL,
    taken_count INT       DEFAULT 0,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at  TIMESTAMP NULL,
    CONSTRAINT FK_bottari_template_member FOREIGN KEY (member_id) REFERENCES member (id)
);

-- BottariTemplateItem 테이블
CREATE TABLE bottari_template_item
(
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    name                VARCHAR(50) NOT NULL,
    bottari_template_id BIGINT      NOT NULL,
    deleted_at          TIMESTAMP NULL,
    CONSTRAINT FK_bottari_template_item_template FOREIGN KEY (bottari_template_id) REFERENCES bottari_template (id)
);

-- BottariTemplateHistory 테이블 (복합키)
CREATE TABLE bottari_template_history
(
    receiver_id BIGINT NOT NULL,
    template_id BIGINT NOT NULL,
    PRIMARY KEY (receiver_id, template_id),
    CONSTRAINT FK_template_history_member FOREIGN KEY (receiver_id) REFERENCES member (id),
    CONSTRAINT FK_template_history_template FOREIGN KEY (template_id) REFERENCES bottari_template (id)
);

-- Report 테이블
CREATE TABLE report
(
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    bottari_template_id BIGINT NOT NULL,
    reporter_id         BIGINT NOT NULL,
    reason              VARCHAR(500),
    deleted_at          TIMESTAMP NULL,
    CONSTRAINT FK_report_template FOREIGN KEY (bottari_template_id) REFERENCES bottari_template (id),
    CONSTRAINT FK_report_member FOREIGN KEY (reporter_id) REFERENCES member (id)
);
```

### 4.2 팀 보따리 관련 테이블

```sql
-- TeamBottari 테이블
CREATE TABLE team_bottari
(
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    title       VARCHAR(15)         NOT NULL,
    owner_id    BIGINT              NOT NULL,
    invite_code VARCHAR(255) UNIQUE NOT NULL,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at  TIMESTAMP NULL,
    CONSTRAINT FK_team_bottari_owner FOREIGN KEY (owner_id) REFERENCES member (id)
);

-- TeamMember 테이블
CREATE TABLE team_member
(
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    team_bottari_id BIGINT NOT NULL,
    member_id       BIGINT NOT NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at      TIMESTAMP NULL,
    CONSTRAINT FK_team_member_team_bottari FOREIGN KEY (team_bottari_id) REFERENCES team_bottari (id),
    CONSTRAINT FK_team_member_member FOREIGN KEY (member_id) REFERENCES member (id)
);

-- TeamSharedItemInfo 테이블
CREATE TABLE team_shared_item_info
(
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(50) NOT NULL,
    team_bottari_id BIGINT      NOT NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at      TIMESTAMP NULL,
    CONSTRAINT FK_team_shared_item_info_team_bottari FOREIGN KEY (team_bottari_id) REFERENCES team_bottari (id)
);

-- TeamAssignedItemInfo 테이블
CREATE TABLE team_assigned_item_info
(
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(50) NOT NULL,
    team_bottari_id BIGINT      NOT NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at      TIMESTAMP NULL,
    CONSTRAINT FK_team_assigned_item_info_team_bottari FOREIGN KEY (team_bottari_id) REFERENCES team_bottari (id)
);

-- TeamSharedItem 테이블
CREATE TABLE team_shared_item
(
    id                       BIGINT AUTO_INCREMENT PRIMARY KEY,
    is_checked               BOOLEAN DEFAULT FALSE,
    team_shared_item_info_id BIGINT NOT NULL,
    team_member_id           BIGINT NOT NULL,
    deleted_at               TIMESTAMP NULL,
    CONSTRAINT FK_team_shared_item_info FOREIGN KEY (team_shared_item_info_id) REFERENCES team_shared_item_info (id),
    CONSTRAINT FK_team_shared_item_member FOREIGN KEY (team_member_id) REFERENCES team_member (id)
);

-- TeamAssignedItem 테이블
CREATE TABLE team_assigned_item
(
    id                         BIGINT AUTO_INCREMENT PRIMARY KEY,
    is_checked                 BOOLEAN DEFAULT FALSE,
    team_assigned_item_info_id BIGINT NOT NULL,
    team_member_id             BIGINT NOT NULL,
    deleted_at                 TIMESTAMP NULL,
    CONSTRAINT FK_team_assigned_item_info FOREIGN KEY (team_assigned_item_info_id) REFERENCES team_assigned_item_info (id),
    CONSTRAINT FK_team_assigned_item_member FOREIGN KEY (team_member_id) REFERENCES team_member (id)
);

-- TeamPersonalItem 테이블
CREATE TABLE team_personal_item
(
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    name           VARCHAR(50) NOT NULL,
    is_checked     BOOLEAN DEFAULT FALSE,
    team_member_id BIGINT      NOT NULL,
    deleted_at     TIMESTAMP NULL,
    CONSTRAINT FK_team_personal_item_member FOREIGN KEY (team_member_id) REFERENCES team_member (id)
);
```

## 5. 주요 설계 특징

### 5.1 Soft Delete

- 대부분의 엔티티에서 `deleted_at` 컬럼을 통한 논리적 삭제 구현
- `@SQLDelete`와 `@SQLRestriction` 어노테이션 활용

### 5.2 JPA Auditing

- `@CreatedDate`를 통한 생성 시간 자동 관리
- `@EntityListeners(AuditingEntityListener.class)` 활용

### 5.3 Value Object 패턴

- `BottariTitle`, `ItemName` 등 값 객체를 통한 도메인 모델 강화
- 비즈니스 규칙 검증을 도메인 레이어에서 처리

### 5.4 임베디드 타입

- `RoutineAlarm`, `LocationAlarm`을 `@Embeddable`로 구현
- 알람 관련 복잡한 비즈니스 로직을 캡슐화

### 5.5 복합키

- `BottariTemplateHistory`에서 `@EmbeddedId` 사용
- 템플릿 사용 이력을 효율적으로 관리

## 6. 비즈니스 규칙

### 6.1 회원 관련

- 이름은 2-10자, 욕설 필터링 적용
- SSAID 기반 고유 식별

### 6.2 보따리 관련

- 제목은 최대 15자
- 개인 보따리와 팀 보따리 분리 관리

### 6.3 템플릿 관련

- 공개 템플릿 시스템
- 사용 횟수(`taken_count`) 추적
- 신고 기능으로 부적절한 템플릿 관리

### 6.4 팀 보따리 관련

- 초대 코드 기반 참여
- 공유 아이템, 할당 아이템, 개인 아이템 구분
- 팀장 권한 관리

이 스키마는 Bottari 애플리케이션의 현재 도메인 모델을 정확히 반영하며, 향후 확장성을 고려한 설계입니다.
