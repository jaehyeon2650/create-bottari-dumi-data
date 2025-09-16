# 🗄️ Bottari 더미데이터 MySQL 가져오기 가이드

이 문서는 Bottari 더미데이터 생성기로 만든 CSV 파일들을 MySQL 데이터베이스에 효율적으로 가져오는 방법을 안내합니다.

## 📋 목차

- [사전 준비](#-사전-준비)
- [데이터베이스 및 테이블 생성](#-데이터베이스-및-테이블-생성)
- [CSV 데이터 가져오기](#-csv-데이터-가져오기)
- [실행 스크립트](#-실행-스크립트)
- [문제 해결](#-문제-해결)

## 🚀 사전 준비

### 1. MySQL 설정 확인

먼저 MySQL에서 로컬 파일 로딩이 활성화되어 있는지 확인합니다:

```sql
-- 현재 설정 확인
SHOW VARIABLES LIKE 'local_infile';
SHOW VARIABLES LIKE 'secure_file_priv';

-- local_infile 활성화 (필요한 경우)
SET GLOBAL local_infile = ON;
```

### 2. MySQL 클라이언트 연결

로컬 파일 로딩을 허용하여 MySQL에 연결:

```bash
# 터미널에서 MySQL 연결 (로컬 파일 로딩 허용)
mysql -u root -p --local-infile=1

# 또는 특정 호스트 연결시
mysql -h localhost -u your_username -p --local-infile=1
```

### 3. 파일 경로 준비

CSV 파일들이 있는 절대 경로를 확인하세요:

```bash
# 현재 디렉터리의 절대 경로 확인
pwd

# CSV 파일 목록 확인
ls -la *.csv
```

## 🏗️ 데이터베이스 및 테이블 생성

### 1. 데이터베이스 생성

```sql
-- 데이터베이스 생성
CREATE DATABASE IF NOT EXISTS bottari_db DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 데이터베이스 사용
USE bottari_db;
```

### 2. 테이블 생성

의존성 순서에 따라 테이블을 생성합니다:

```sql
-- 외래키 제약 조건 비활성화 (데이터 로드 중)
SET FOREIGN_KEY_CHECKS = 0;

-- 1. Member 테이블
CREATE TABLE member (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ssaid VARCHAR(255) NOT NULL,
    name VARCHAR(10) NOT NULL,
    deleted_at TIMESTAMP NULL,
    CONSTRAINT UK_member_ssaid_active UNIQUE (ssaid, deleted_at),
    CONSTRAINT UK_member_name_active UNIQUE (name, deleted_at)
);

-- 2. BottariTemplate 테이블
CREATE TABLE bottari_template (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(15) NOT NULL,
    member_id BIGINT NOT NULL,
    taken_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    CONSTRAINT FK_bottari_template_member FOREIGN KEY (member_id) REFERENCES member (id)
);

-- 3. BottariTemplateItem 테이블
CREATE TABLE bottari_template_item (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    bottari_template_id BIGINT NOT NULL,
    deleted_at TIMESTAMP NULL,
    CONSTRAINT FK_bottari_template_item_template FOREIGN KEY (bottari_template_id) REFERENCES bottari_template (id)
);

-- 4. TeamBottari 테이블
CREATE TABLE team_bottari (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(15) NOT NULL,
    owner_id BIGINT NOT NULL,
    invite_code VARCHAR(255) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    CONSTRAINT FK_team_bottari_owner FOREIGN KEY (owner_id) REFERENCES member (id)
);

-- 5. TeamMember 테이블
CREATE TABLE team_member (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    team_bottari_id BIGINT NOT NULL,
    member_id BIGINT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    CONSTRAINT FK_team_member_team_bottari FOREIGN KEY (team_bottari_id) REFERENCES team_bottari (id),
    CONSTRAINT FK_team_member_member FOREIGN KEY (member_id) REFERENCES member (id)
);

-- 6. TeamSharedItemInfo 테이블
CREATE TABLE team_shared_item_info (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    team_bottari_id BIGINT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    CONSTRAINT FK_team_shared_item_info_team_bottari FOREIGN KEY (team_bottari_id) REFERENCES team_bottari (id)
);

-- 7. TeamAssignedItemInfo 테이블
CREATE TABLE team_assigned_item_info (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    team_bottari_id BIGINT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    CONSTRAINT FK_team_assigned_item_info_team_bottari FOREIGN KEY (team_bottari_id) REFERENCES team_bottari (id)
);

-- 8. TeamSharedItem 테이블
CREATE TABLE team_shared_item (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    is_checked BOOLEAN DEFAULT FALSE,
    team_shared_item_info_id BIGINT NOT NULL,
    team_member_id BIGINT NOT NULL,
    deleted_at TIMESTAMP NULL,
    CONSTRAINT FK_team_shared_item_info FOREIGN KEY (team_shared_item_info_id) REFERENCES team_shared_item_info (id),
    CONSTRAINT FK_team_shared_item_member FOREIGN KEY (team_member_id) REFERENCES team_member (id)
);

-- 9. TeamAssignedItem 테이블
CREATE TABLE team_assigned_item (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    is_checked BOOLEAN DEFAULT FALSE,
    team_assigned_item_info_id BIGINT NOT NULL,
    team_member_id BIGINT NOT NULL,
    deleted_at TIMESTAMP NULL,
    CONSTRAINT FK_team_assigned_item_info FOREIGN KEY (team_assigned_item_info_id) REFERENCES team_assigned_item_info (id),
    CONSTRAINT FK_team_assigned_item_member FOREIGN KEY (team_member_id) REFERENCES team_member (id)
);

-- 10. TeamPersonalItem 테이블
CREATE TABLE team_personal_item (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    is_checked BOOLEAN DEFAULT FALSE,
    team_member_id BIGINT NOT NULL,
    deleted_at TIMESTAMP NULL,
    CONSTRAINT FK_team_personal_item_member FOREIGN KEY (team_member_id) REFERENCES team_member (id)
);

-- 11. Report 테이블
CREATE TABLE report (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    bottari_template_id BIGINT NOT NULL,
    reporter_id BIGINT NOT NULL,
    reason VARCHAR(500),
    deleted_at TIMESTAMP NULL,
    CONSTRAINT FK_report_template FOREIGN KEY (bottari_template_id) REFERENCES bottari_template (id),
    CONSTRAINT FK_report_member FOREIGN KEY (reporter_id) REFERENCES member (id)
);

-- 12. BottariTemplateHistory 테이블 (복합키)
CREATE TABLE bottari_template_history (
    receiver_id BIGINT NOT NULL,
    template_id BIGINT NOT NULL,
    PRIMARY KEY (receiver_id, template_id),
    CONSTRAINT FK_template_history_member FOREIGN KEY (receiver_id) REFERENCES member (id),
    CONSTRAINT FK_template_history_template FOREIGN KEY (template_id) REFERENCES bottari_template (id)
);
```

## 📥 CSV 데이터 가져오기

### 의존성 순서에 따른 데이터 로드

**중요**: 외래키 관계 때문에 반드시 아래 순서대로 데이터를 로드해야 합니다.

#### 1. Member 데이터 로드

```sql
LOAD DATA LOCAL INFILE '/절대경로/member_20250915_2217.csv'
INTO TABLE member
FIELDS TERMINATED BY ','
OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 ROWS
(id, ssaid, name, @deleted_at)
SET deleted_at = NULLIF(@deleted_at, '');
```

#### 2. BottariTemplate 데이터 로드

```sql
LOAD DATA LOCAL INFILE '/절대경로/bottari_template_20250915_2217.csv'
INTO TABLE bottari_template
FIELDS TERMINATED BY ','
OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 ROWS
(id, title, member_id, taken_count, created_at, @deleted_at)
SET deleted_at = NULLIF(@deleted_at, '');
```

#### 3. BottariTemplateItem 데이터 로드

```sql
LOAD DATA LOCAL INFILE '/절대경로/bottari_template_item_20250915_2217.csv'
INTO TABLE bottari_template_item
FIELDS TERMINATED BY ','
OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 ROWS
(id, name, bottari_template_id, @deleted_at)
SET deleted_at = NULLIF(@deleted_at, '');
```

#### 4. TeamBottari 데이터 로드

```sql
LOAD DATA LOCAL INFILE '/절대경로/team_bottari_20250915_2217.csv'
INTO TABLE team_bottari
FIELDS TERMINATED BY ','
OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 ROWS
(id, title, owner_id, invite_code, created_at, @deleted_at)
SET deleted_at = NULLIF(@deleted_at, '');
```

#### 5. TeamMember 데이터 로드

```sql
LOAD DATA LOCAL INFILE '/절대경로/team_member_20250915_2217.csv'
INTO TABLE team_member
FIELDS TERMINATED BY ','
OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 ROWS
(id, team_bottari_id, member_id, created_at, @deleted_at)
SET deleted_at = NULLIF(@deleted_at, '');
```

#### 6. TeamSharedItemInfo 데이터 로드

```sql
LOAD DATA LOCAL INFILE '/절대경로/team_shared_item_info_20250915_2217.csv'
INTO TABLE team_shared_item_info
FIELDS TERMINATED BY ','
OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 ROWS
(id, name, team_bottari_id, created_at, @deleted_at)
SET deleted_at = NULLIF(@deleted_at, '');
```

#### 7. TeamAssignedItemInfo 데이터 로드

```sql
LOAD DATA LOCAL INFILE '/절대경로/team_assigned_item_info_20250915_2217.csv'
INTO TABLE team_assigned_item_info
FIELDS TERMINATED BY ','
OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 ROWS
(id, name, team_bottari_id, created_at, @deleted_at)
SET deleted_at = NULLIF(@deleted_at, '');
```

#### 8. TeamSharedItem 데이터 로드

```sql
LOAD DATA LOCAL INFILE '/절대경로/team_shared_item_20250915_2217.csv'
INTO TABLE team_shared_item
FIELDS TERMINATED BY ','
OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 ROWS
(id, is_checked, team_shared_item_info_id, team_member_id, @deleted_at)
SET deleted_at = NULLIF(@deleted_at, '');
```

#### 9. TeamAssignedItem 데이터 로드

```sql
LOAD DATA LOCAL INFILE '/절대경로/team_assigned_item_20250915_2217.csv'
INTO TABLE team_assigned_item
FIELDS TERMINATED BY ','
OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 ROWS
(id, is_checked, team_assigned_item_info_id, team_member_id, @deleted_at)
SET deleted_at = NULLIF(@deleted_at, '');
```

#### 10. TeamPersonalItem 데이터 로드

```sql
LOAD DATA LOCAL INFILE '/절대경로/team_personal_item_20250915_2217.csv'
INTO TABLE team_personal_item
FIELDS TERMINATED BY ','
OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 ROWS
(id, name, is_checked, team_member_id, @deleted_at)
SET deleted_at = NULLIF(@deleted_at, '');
```

#### 11. Report 데이터 로드

```sql
LOAD DATA LOCAL INFILE '/절대경로/report_20250915_2217.csv'
INTO TABLE report
FIELDS TERMINATED BY ','
OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 ROWS
(id, bottari_template_id, reporter_id, reason, @deleted_at)
SET deleted_at = NULLIF(@deleted_at, '');
```

#### 12. BottariTemplateHistory 데이터 로드 (복합키)

```sql
LOAD DATA LOCAL INFILE '/절대경로/bottari_template_history_20250915_2217.csv'
INTO TABLE bottari_template_history
FIELDS TERMINATED BY ','
OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 ROWS
(receiver_id, template_id);
```

### 데이터 로드 완료 후

```sql
-- 외래키 제약 조건 다시 활성화
SET FOREIGN_KEY_CHECKS = 1;

-- 데이터 확인
SELECT
    table_name,
    table_rows
FROM information_schema.tables
WHERE table_schema = 'bottari_db'
ORDER BY table_name;
```

## 🔧 실행 스크립트

### 전체 실행 스크립트 (one-liner)

CSV 파일들이 있는 디렉터리에서 다음 명령어를 실행하세요:

```bash
# 1. CSV 파일 경로 변수 설정
export CSV_PATH=$(pwd)
echo "CSV 파일 경로: $CSV_PATH"

# 2. MySQL 전체 실행 스크립트 생성
cat > mysql_import_all.sql << 'EOF'
-- Bottari 더미데이터 전체 가져오기 스크립트

-- 데이터베이스 생성 및 사용
CREATE DATABASE IF NOT EXISTS bottari_db DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bottari_db;

-- 외래키 제약 조건 비활성화
SET FOREIGN_KEY_CHECKS = 0;

-- 테이블 생성 (위의 테이블 생성 SQL 전체 복사 붙여넣기)
[... 테이블 생성 SQL ...]

-- 데이터 로드 (절대경로를 실제 경로로 교체)
-- 1. Member
LOAD DATA LOCAL INFILE 'REPLACE_WITH_ABSOLUTE_PATH/member_20250915_2217.csv'
INTO TABLE member
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"' LINES TERMINATED BY '\n' IGNORE 1 ROWS
(id, ssaid, name, @deleted_at) SET deleted_at = NULLIF(@deleted_at, '');

-- [... 나머지 LOAD DATA 명령어들 ...]

-- 외래키 제약 조건 다시 활성화
SET FOREIGN_KEY_CHECKS = 1;

-- 결과 확인
SELECT table_name, table_rows FROM information_schema.tables WHERE table_schema = 'bottari_db' ORDER BY table_name;
EOF

# 3. 절대경로 교체
sed -i '' "s|REPLACE_WITH_ABSOLUTE_PATH|$CSV_PATH|g" mysql_import_all.sql

# 4. MySQL 실행
mysql -u root -p --local-infile=1 < mysql_import_all.sql
```

### 단계별 실행 (권장)

더 안전한 단계별 실행을 원한다면:

```bash
# 1. 데이터베이스 및 테이블 생성만
mysql -u root -p --local-infile=1 -e "
CREATE DATABASE IF NOT EXISTS bottari_db DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bottari_db;
-- [테이블 생성 SQL 실행]
"

# 2. 각 엔티티별로 데이터 로드 (필요시 중단 가능)
mysql -u root -p --local-infile=1 bottari_db -e "
LOAD DATA LOCAL INFILE '$(pwd)/member_20250915_2217.csv'
INTO TABLE member
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '\"' LINES TERMINATED BY '\n' IGNORE 1 ROWS
(id, ssaid, name, @deleted_at) SET deleted_at = NULLIF(@deleted_at, '');
SELECT COUNT(*) AS member_count FROM member;
"
```

## ⚠️ 문제 해결

### 1. 권한 오류 (Access denied)

```bash
# 오류: Access denied for user 'username'@'localhost'
# 해결: MySQL 사용자 권한 확인 및 부여

mysql -u root -p
```

```sql
-- 사용자 권한 확인
SHOW GRANTS FOR 'your_username'@'localhost';

-- FILE 권한 부여 (필요한 경우)
GRANT FILE ON *.* TO 'your_username'@'localhost';
FLUSH PRIVILEGES;
```

### 2. local_infile 비활성화 오류

```sql
-- 오류: The used command is not allowed with this MySQL version
-- 해결: local_infile 설정 확인 및 활성화

SHOW VARIABLES LIKE 'local_infile';
SET GLOBAL local_infile = ON;
```

### 3. secure_file_priv 제한

```sql
-- 현재 설정 확인
SHOW VARIABLES LIKE 'secure_file_priv';
```

- 결과가 빈 문자열이면: 모든 경로에서 로드 가능
- 특정 경로가 나오면: 해당 경로로 CSV 파일 이동 필요
- NULL이면: 파일 로드 비활성화 상태 (my.cnf 수정 필요)

### 4. 문자 인코딩 문제

```sql
-- CSV 파일이 다른 인코딩인 경우
LOAD DATA LOCAL INFILE '/path/to/file.csv'
INTO TABLE table_name
CHARACTER SET utf8mb4
-- ... 기타 옵션
```

### 5. 대용량 파일 처리

```sql
-- 타임아웃 설정 증가
SET net_read_timeout = 600;
SET net_write_timeout = 600;
```

### 6. 메모리 부족 오류

대용량 파일의 경우 여러 개의 작은 파일로 분할하여 처리:

```bash
# CSV 파일을 50만 줄씩 분할
split -l 500000 large_file.csv small_file_

# 각 파일별로 개별 로드
for file in small_file_*; do
    mysql -u root -p --local-infile=1 bottari_db -e "
    LOAD DATA LOCAL INFILE '$(pwd)/$file'
    INTO TABLE table_name
    -- ... 로드 옵션
    "
done
```

## 📊 성능 팁

### 1. 인덱스 비활성화 (대용량 데이터)

```sql
-- 로드 전 인덱스 비활성화
ALTER TABLE table_name DISABLE KEYS;

-- 데이터 로드
LOAD DATA LOCAL INFILE ...

-- 로드 후 인덱스 재생성
ALTER TABLE table_name ENABLE KEYS;
```

### 2. 배치 크기 조정

```sql
-- 배치 크기 증가
SET bulk_insert_buffer_size = 256000000; -- 256MB

-- InnoDB 설정
SET innodb_autoinc_lock_mode = 2;
SET unique_checks = 0;
SET foreign_key_checks = 0;
```

## 🎯 완료 확인

모든 데이터 로드가 완료되면 다음 명령어로 결과를 확인하세요:

```sql
-- 테이블별 레코드 수 확인
SELECT
    table_name,
    table_rows
FROM information_schema.tables
WHERE table_schema = 'bottari_db'
ORDER BY table_rows DESC;

-- 샘플 데이터 확인
SELECT * FROM member LIMIT 5;
SELECT * FROM bottari_template LIMIT 5;
-- ... 기타 테이블들
```

---

**✅ 가져오기 성공!**

이제 Bottari 애플리케이션에서 생성된 더미데이터를 MySQL 데이터베이스에서 사용할 수 있습니다.

**📞 문의사항**: bottari-dummy-generator@example.com
**📅 최종 업데이트**: 2025-09-15
**🏷️ 버전**: 1.0.0