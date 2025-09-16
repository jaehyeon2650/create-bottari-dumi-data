// CSV 내보내기 기능
class CSVExporter {
    constructor() {
        this.exportInProgress = false;
    }

    // 객체 배열을 CSV 문자열로 변환
    arrayToCSV(data, headers = null) {
        if (!data || data.length === 0) {
            return '';
        }

        // 헤더가 지정되지 않으면 첫 번째 객체의 키를 사용
        if (!headers) {
            headers = Object.keys(data[0]);
        }

        // CSV 헤더 생성
        let csv = headers.map(header => this.escapeCSVField(header)).join(',') + '\n';

        // 각 행 데이터 생성
        for (const row of data) {
            const values = headers.map(header => {
                const value = row[header];
                return this.escapeCSVField(value);
            });
            csv += values.join(',') + '\n';
        }

        return csv;
    }

    // CSV 필드 이스케이프 처리
    escapeCSVField(field) {
        if (field === null || field === undefined) {
            return '';
        }

        const stringField = String(field);

        // 쉼표, 따옴표, 개행문자가 포함된 경우 따옴표로 감싸고 내부 따옴표는 두 개로 치환
        if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n') || stringField.includes('\r')) {
            return '"' + stringField.replace(/"/g, '""') + '"';
        }

        return stringField;
    }

    // 단일 엔티티 CSV 다운로드
    downloadEntityCSV(entityType, data, filename = null) {
        if (!data || data.length === 0) {
            throw new Error(`${entityType} 데이터가 없습니다.`);
        }

        const csvContent = this.arrayToCSV(data);
        const finalFilename = filename || `${entityType}_${this.getDateString()}.csv`;

        this.downloadFile(csvContent, finalFilename, 'text/csv');

        return {
            entityType,
            filename: finalFilename,
            recordCount: data.length,
            fileSize: this.formatBytes(new Blob([csvContent]).size)
        };
    }

    // 모든 엔티티 CSV를 ZIP으로 다운로드
    async downloadAllCSV(allData, progressCallback = null) {
        this.exportInProgress = true;

        try {
            // JSZip 라이브러리가 로드되었는지 확인
            if (typeof JSZip === 'undefined') {
                await this.loadJSZipLibrary();
            }

            const zip = new JSZip();
            const dateString = this.getDateString();
            let processedEntities = 0;
            const totalEntities = Object.keys(allData).length;

            const exportSummary = {
                totalEntities: 0,
                totalRecords: 0,
                entityDetails: {},
                exportDate: new Date().toISOString(),
                generatedBy: 'Bottari 더미데이터 제너레이터'
            };

            // 각 엔티티별 CSV 파일 생성
            for (const [entityType, data] of Object.entries(allData)) {
                if (data && data.length > 0) {
                    const csvContent = this.arrayToCSV(data);
                    const filename = `${entityType}_${dateString}.csv`;

                    zip.file(filename, csvContent);

                    exportSummary.totalEntities++;
                    exportSummary.totalRecords += data.length;
                    exportSummary.entityDetails[entityType] = {
                        filename,
                        recordCount: data.length,
                        fields: Object.keys(data[0])
                    };

                    processedEntities++;

                    if (progressCallback) {
                        progressCallback({
                            processed: processedEntities,
                            total: totalEntities,
                            progress: Math.round((processedEntities / totalEntities) * 100),
                            currentEntity: entityType
                        });
                    }
                }
            }

            // 내보내기 요약 정보를 JSON 파일로 추가
            zip.file('export_summary.json', JSON.stringify(exportSummary, null, 2));

            // README 파일 추가
            const readmeContent = this.generateReadmeContent(exportSummary);
            zip.file('README.md', readmeContent);

            // ZIP 파일 생성 및 다운로드
            const zipBlob = await zip.generateAsync({ type: 'blob' });
            const zipFilename = `bottari_dummy_data_${dateString}.zip`;

            this.downloadFile(zipBlob, zipFilename, 'application/zip');

            return {
                filename: zipFilename,
                ...exportSummary,
                fileSize: this.formatBytes(zipBlob.size)
            };

        } finally {
            this.exportInProgress = false;
        }
    }

    // JSZip 라이브러리 동적 로드
    loadJSZipLibrary() {
        return new Promise((resolve, reject) => {
            if (typeof JSZip !== 'undefined') {
                resolve();
                return;
            }

            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
            script.onload = resolve;
            script.onerror = () => reject(new Error('JSZip 라이브러리를 로드할 수 없습니다.'));
            document.head.appendChild(script);
        });
    }

    // README 파일 내용 생성
    generateReadmeContent(exportSummary) {
        const content = `# Bottari 더미데이터 내보내기

## 내보내기 정보
- **생성 일시**: ${new Date(exportSummary.exportDate).toLocaleString('ko-KR')}
- **총 엔티티 수**: ${exportSummary.totalEntities}개
- **총 레코드 수**: ${exportSummary.totalRecords.toLocaleString()}개
- **생성 도구**: ${exportSummary.generatedBy}

## 엔티티별 상세 정보

${Object.entries(exportSummary.entityDetails).map(([entityType, details]) => `
### ${entityType}
- **파일명**: ${details.filename}
- **레코드 수**: ${details.recordCount.toLocaleString()}개
- **필드**: ${details.fields.join(', ')}
`).join('')}

## 사용 방법

1. 각 CSV 파일을 MySQL 등의 데이터베이스에 임포트
2. 엔티티 간 관계를 고려하여 다음 순서로 임포트 권장:
   - member
   - bottari_template
   - bottari_template_item
   - team_bottari
   - team_member
   - team_shared_item_info
   - team_assigned_item_info
   - team_shared_item
   - team_assigned_item
   - team_personal_item
   - report
   - bottari_template_history

## 주의사항

- 모든 데이터는 더미데이터이며 실제 서비스에서 사용할 수 없습니다.
- deleted_at 필드가 NULL이 아닌 경우 논리적으로 삭제된 데이터입니다.
- 외래키 제약조건을 고려하여 임포트 순서를 지켜주세요.
- 대용량 데이터의 경우 배치 단위로 나누어 임포트하는 것을 권장합니다.

## 문제 해결

데이터 임포트 중 문제가 발생하면:
1. 엔티티 간 의존성 순서 확인
2. 데이터 타입 매핑 확인
3. 문자 인코딩 설정 (UTF-8 권장)

---
Generated by Bottari 더미데이터 제너레이터
`;
        return content;
    }

    // SQL INSERT 문 생성
    generateInsertSQL(entityType, data, tableName = null) {
        if (!data || data.length === 0) {
            return '';
        }

        const table = tableName || entityType;
        const fields = Object.keys(data[0]);
        let sql = `-- ${entityType} 테이블 INSERT 문\n`;
        sql += `-- 총 ${data.length}개 레코드\n\n`;

        // 배치 단위로 INSERT 문 생성 (1000개씩)
        const batchSize = 1000;
        const totalBatches = Math.ceil(data.length / batchSize);

        for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
            const startIndex = batchIndex * batchSize;
            const endIndex = Math.min(startIndex + batchSize, data.length);
            const batchData = data.slice(startIndex, endIndex);

            sql += `-- Batch ${batchIndex + 1}/${totalBatches}\n`;
            sql += `INSERT INTO ${table} (${fields.map(f => '`' + f + '`').join(', ')}) VALUES\n`;

            const values = batchData.map(row => {
                const rowValues = fields.map(field => {
                    const value = row[field];
                    if (value === null || value === undefined) {
                        return 'NULL';
                    }
                    if (typeof value === 'string') {
                        return "'" + value.replace(/'/g, "''") + "'";
                    }
                    if (typeof value === 'boolean') {
                        return value ? '1' : '0';
                    }
                    return String(value);
                });
                return '  (' + rowValues.join(', ') + ')';
            });

            sql += values.join(',\n') + ';\n\n';
        }

        return sql;
    }

    // SQL 파일 다운로드
    downloadSQLFile(entityType, data, filename = null) {
        const sqlContent = this.generateInsertSQL(entityType, data);
        const finalFilename = filename || `${entityType}_insert_${this.getDateString()}.sql`;

        this.downloadFile(sqlContent, finalFilename, 'text/sql');

        return {
            entityType,
            filename: finalFilename,
            recordCount: data.length,
            fileSize: this.formatBytes(new Blob([sqlContent]).size)
        };
    }

    // 전체 SQL 파일 생성
    async downloadAllSQL(allData, progressCallback = null) {
        this.exportInProgress = true;

        try {
            if (typeof JSZip === 'undefined') {
                await this.loadJSZipLibrary();
            }

            const zip = new JSZip();
            const dateString = this.getDateString();
            let processedEntities = 0;
            const totalEntities = Object.keys(allData).length;

            // 엔티티 순서 정의 (의존성 고려)
            const entityOrder = [
                'member',
                'bottari_template',
                'bottari_template_item',
                'team_bottari',
                'team_member',
                'team_shared_item_info',
                'team_assigned_item_info',
                'team_shared_item',
                'team_assigned_item',
                'team_personal_item',
                'report',
                'bottari_template_history'
            ];

            let combinedSQL = `-- Bottari 더미데이터 INSERT 스크립트\n`;
            combinedSQL += `-- 생성 일시: ${new Date().toLocaleString('ko-KR')}\n`;
            combinedSQL += `-- 주의: 엔티티 순서를 지켜서 실행해주세요\n\n`;
            combinedSQL += `SET FOREIGN_KEY_CHECKS = 0;\n\n`;

            // 순서대로 SQL 생성
            for (const entityType of entityOrder) {
                const data = allData[entityType];
                if (data && data.length > 0) {
                    const sqlContent = this.generateInsertSQL(entityType, data);
                    zip.file(`${entityType}_insert_${dateString}.sql`, sqlContent);

                    combinedSQL += sqlContent + '\n';

                    processedEntities++;

                    if (progressCallback) {
                        progressCallback({
                            processed: processedEntities,
                            total: totalEntities,
                            progress: Math.round((processedEntities / totalEntities) * 100),
                            currentEntity: entityType
                        });
                    }
                }
            }

            combinedSQL += `SET FOREIGN_KEY_CHECKS = 1;\n`;

            // 통합 SQL 파일 추가
            zip.file(`all_inserts_${dateString}.sql`, combinedSQL);

            // ZIP 파일 생성 및 다운로드
            const zipBlob = await zip.generateAsync({ type: 'blob' });
            const zipFilename = `bottari_sql_${dateString}.zip`;

            this.downloadFile(zipBlob, zipFilename, 'application/zip');

            return {
                filename: zipFilename,
                fileSize: this.formatBytes(zipBlob.size)
            };

        } finally {
            this.exportInProgress = false;
        }
    }

    // 파일 다운로드 실행
    downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = window.URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.style.display = 'none';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // 메모리 해제
        window.URL.revokeObjectURL(url);
    }

    // 날짜 문자열 생성 (파일명용)
    getDateString() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');

        return `${year}${month}${day}_${hours}${minutes}`;
    }

    // 바이트를 읽기 쉬운 형태로 변환
    formatBytes(bytes) {
        if (bytes === 0) return '0 Bytes';

        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));

        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    // 내보내기 진행 상태 확인
    isExporting() {
        return this.exportInProgress;
    }

    // JSON 형태로 다운로드 (디버깅용)
    downloadJSON(entityType, data, filename = null) {
        const jsonContent = JSON.stringify(data, null, 2);
        const finalFilename = filename || `${entityType}_${this.getDateString()}.json`;

        this.downloadFile(jsonContent, finalFilename, 'application/json');

        return {
            entityType,
            filename: finalFilename,
            recordCount: data.length,
            fileSize: this.formatBytes(new Blob([jsonContent]).size)
        };
    }

    // 엔티티 선택적 다운로드
    async downloadSelectedEntities(selectedData, format = 'csv', progressCallback = null) {
        this.exportInProgress = true;

        try {
            const dateString = this.getDateString();
            let filename;
            let content;

            if (format === 'csv') {
                if (typeof JSZip === 'undefined') {
                    await this.loadJSZipLibrary();
                }

                const zip = new JSZip();
                let processedEntities = 0;
                const totalEntities = Object.keys(selectedData).length;

                for (const [entityType, data] of Object.entries(selectedData)) {
                    if (data && data.length > 0) {
                        const csvContent = this.arrayToCSV(data);
                        zip.file(`${entityType}_${dateString}.csv`, csvContent);

                        processedEntities++;

                        if (progressCallback) {
                            progressCallback({
                                processed: processedEntities,
                                total: totalEntities,
                                progress: Math.round((processedEntities / totalEntities) * 100),
                                currentEntity: entityType
                            });
                        }
                    }
                }

                content = await zip.generateAsync({ type: 'blob' });
                filename = `bottari_selected_${dateString}.zip`;

            } else if (format === 'json') {
                content = JSON.stringify(selectedData, null, 2);
                filename = `bottari_selected_${dateString}.json`;
            }

            this.downloadFile(content, filename, format === 'csv' ? 'application/zip' : 'application/json');

            return {
                filename,
                format,
                entityCount: Object.keys(selectedData).length,
                fileSize: this.formatBytes(content instanceof Blob ? content.size : new Blob([content]).size)
            };

        } finally {
            this.exportInProgress = false;
        }
    }

    // MySQL LOAD DATA INFILE 명령어 생성
    generateMySQLLoadCommands(allData, csvPath = '/절대경로') {
        const commands = [];

        // 엔티티 순서 정의 (의존성 고려)
        const entityOrder = [
            'member',
            'bottari_template',
            'bottari_template_item',
            'team_bottari',
            'team_member',
            'team_shared_item_info',
            'team_assigned_item_info',
            'team_shared_item',
            'team_assigned_item',
            'team_personal_item',
            'report',
            'bottari_template_history'
        ];

        // 파일명 패턴에서 타임스탬프 추출
        let timestamp = '';
        const firstEntity = Object.keys(allData)[0];
        if (firstEntity && allData[firstEntity] && allData[firstEntity].length > 0) {
            // 현재 날짜 기반으로 타임스탬프 생성
            timestamp = this.getDateString();
        }

        commands.push('-- MySQL LOAD DATA INFILE 명령어');
        commands.push('-- CSV 파일을 MySQL에 가져오기');
        commands.push('-- 사용 전 경로를 실제 CSV 파일 경로로 변경하세요\n');

        commands.push('-- 데이터베이스 설정');
        commands.push('USE bottari_db;');
        commands.push('SET FOREIGN_KEY_CHECKS = 0;\n');

        // 순서대로 LOAD DATA 명령어 생성
        for (const entityType of entityOrder) {
            const data = allData[entityType];
            if (data && data.length > 0) {
                commands.push(`-- ${entityType} 데이터 로드 (${data.length.toLocaleString()}개 레코드)`);

                const filename = `${entityType}_${timestamp}.csv`;
                const filePath = `${csvPath}/${filename}`;

                let loadCommand = `LOAD DATA LOCAL INFILE '${filePath}'`;
                loadCommand += `\nINTO TABLE ${entityType}`;
                loadCommand += `\nFIELDS TERMINATED BY ','`;
                loadCommand += `\nOPTIONALLY ENCLOSED BY '"'`;
                loadCommand += `\nLINES TERMINATED BY '\\n'`;
                loadCommand += `\nIGNORE 1 ROWS`;

                // 필드 매핑 (deleted_at 필드는 NULL 처리)
                const fields = Object.keys(data[0]);
                const fieldMapping = fields.map(field => {
                    if (field === 'deleted_at') {
                        return '@deleted_at';
                    }
                    return field;
                }).join(', ');

                loadCommand += `\n(${fieldMapping})`;

                // deleted_at 필드가 있으면 SET 절 추가
                if (fields.includes('deleted_at')) {
                    loadCommand += `\nSET deleted_at = NULLIF(@deleted_at, '');`;
                }

                commands.push(loadCommand + '\n');

                // 진행률 확인 쿼리 추가
                commands.push(`-- 확인: SELECT COUNT(*) FROM ${entityType};`);
                commands.push('');
            }
        }

        commands.push('-- 외래키 제약 조건 다시 활성화');
        commands.push('SET FOREIGN_KEY_CHECKS = 1;');
        commands.push('');
        commands.push('-- 최종 확인');
        commands.push('SELECT table_name, table_rows FROM information_schema.tables WHERE table_schema = \'bottari_db\' ORDER BY table_name;');

        return commands.join('\n');
    }

    // MySQL 가이드 및 명령어 파일 다운로드
    async downloadMySQLGuide(allData) {
        this.exportInProgress = true;

        try {
            if (typeof JSZip === 'undefined') {
                await this.loadJSZipLibrary();
            }

            const zip = new JSZip();
            const dateString = this.getDateString();

            // 1. 가이드 문서 추가
            const guideContent = await fetch('./mysql-import-guide.md').then(r => r.text()).catch(() =>
                '# MySQL 가져오기 가이드\n\n가이드 파일을 찾을 수 없습니다. mysql-import-guide.md 파일을 확인하세요.'
            );
            zip.file('mysql-import-guide.md', guideContent);

            // 2. 실행 가능한 SQL 스크립트 생성
            const sqlCommands = this.generateMySQLLoadCommands(allData);
            zip.file(`mysql_load_data_${dateString}.sql`, sqlCommands);

            // 3. 실행 스크립트 (bash) 생성
            const bashScript = this.generateBashScript(allData, dateString);
            zip.file(`mysql_import_${dateString}.sh`, bashScript);

            // 4. README 파일
            const readmeContent = this.generateMySQLReadme(allData, dateString);
            zip.file('README_MySQL.md', readmeContent);

            const zipBlob = await zip.generateAsync({ type: 'blob' });
            const zipFilename = `bottari_mysql_import_${dateString}.zip`;

            this.downloadFile(zipBlob, zipFilename, 'application/zip');

            return {
                filename: zipFilename,
                fileSize: this.formatBytes(zipBlob.size),
                includes: ['mysql-import-guide.md', `mysql_load_data_${dateString}.sql`, `mysql_import_${dateString}.sh`, 'README_MySQL.md']
            };

        } finally {
            this.exportInProgress = false;
        }
    }

    // Bash 실행 스크립트 생성
    generateBashScript(allData, timestamp) {
        const script = `#!/bin/bash

# Bottari MySQL 데이터 가져오기 자동 스크립트
# 생성일: $(date)

echo "🚀 Bottari 더미데이터 MySQL 가져오기 시작"

# CSV 파일 경로 설정 (현재 디렉터리)
CSV_PATH=$(pwd)
echo "📁 CSV 파일 경로: $CSV_PATH"

# MySQL 연결 정보 입력
read -p "MySQL 사용자명을 입력하세요 [root]: " MYSQL_USER
MYSQL_USER=\${MYSQL_USER:-root}

read -p "MySQL 데이터베이스명을 입력하세요 [bottari_db]: " MYSQL_DB
MYSQL_DB=\${MYSQL_DB:-bottari_db}

echo "👤 MySQL 사용자: $MYSQL_USER"
echo "🗄️  데이터베이스: $MYSQL_DB"

# MySQL 접속 테스트
echo "🔍 MySQL 연결 테스트 중..."
if ! mysql -u "$MYSQL_USER" -p -e "SELECT 1;" > /dev/null 2>&1; then
    echo "❌ MySQL 연결 실패. 사용자명과 비밀번호를 확인하세요."
    exit 1
fi

echo "✅ MySQL 연결 성공"

# SQL 스크립트 실행
echo "📋 테이블 생성 및 데이터 로드 중..."

# 절대 경로로 SQL 스크립트 업데이트
sed "s|/절대경로|$CSV_PATH|g" mysql_load_data_${timestamp}.sql > mysql_load_data_updated.sql

# MySQL 실행
mysql -u "$MYSQL_USER" -p --local-infile=1 < mysql_load_data_updated.sql

if [ $? -eq 0 ]; then
    echo "🎉 데이터 가져오기 완료!"
    echo "📊 결과 확인을 위해 MySQL에서 다음 쿼리를 실행하세요:"
    echo "   USE $MYSQL_DB;"
    echo "   SELECT table_name, table_rows FROM information_schema.tables WHERE table_schema = '$MYSQL_DB';"
else
    echo "❌ 데이터 가져오기 실패. 로그를 확인하세요."
    exit 1
fi

# 임시 파일 정리
rm -f mysql_load_data_updated.sql

echo "✨ 작업 완료!"
`;

        return script;
    }

    // MySQL 관련 README 생성
    generateMySQLReadme(allData, timestamp) {
        const totalRecords = Object.values(allData).reduce((sum, data) => sum + (data ? data.length : 0), 0);

        return `# 🗄️ Bottari MySQL 가져오기 패키지

## 📦 포함 파일

- **mysql-import-guide.md**: 상세 가이드 문서
- **mysql_load_data_${timestamp}.sql**: 실행 가능한 SQL 스크립트
- **mysql_import_${timestamp}.sh**: 자동 실행 bash 스크립트
- **README_MySQL.md**: 이 파일

## 🚀 빠른 시작

### 1. 자동 실행 (권장)

\`\`\`bash
chmod +x mysql_import_${timestamp}.sh
./mysql_import_${timestamp}.sh
\`\`\`

### 2. 수동 실행

\`\`\`bash
# 1. CSV 파일 경로를 SQL 스크립트에서 수정
# 2. MySQL 실행
mysql -u root -p --local-infile=1 < mysql_load_data_${timestamp}.sql
\`\`\`

## 📊 데이터 정보

- **총 레코드 수**: ${totalRecords.toLocaleString()}개
- **테이블 수**: ${Object.keys(allData).length}개
- **생성일**: ${new Date().toLocaleString('ko-KR')}

## ⚠️ 주의사항

1. MySQL에서 \`local_infile\` 설정이 활성화되어 있어야 합니다
2. CSV 파일들이 같은 디렉터리에 있어야 합니다
3. 충분한 디스크 공간과 메모리가 필요합니다

## 🔧 문제 해결

문제 발생시 \`mysql-import-guide.md\` 파일의 "문제 해결" 섹션을 참조하세요.

---
Generated by Bottari 더미데이터 제너레이터`;
    }
}