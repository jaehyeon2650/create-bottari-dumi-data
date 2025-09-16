// 메인 애플리케이션 로직
class BottariDummyDataApp {
    constructor() {
        this.entityGenerator = new EntityGenerator();
        this.csvExporter = new CSVExporter();
        this.isGenerating = false;
        this.selectedEntities = new Set();

        this.initializeApp();
        this.bindEvents();
        this.setupGenerationListeners();
    }

    // 애플리케이션 초기화
    initializeApp() {
        this.updateStatistics();
        this.updateExportButtons();
        this.logMessage('애플리케이션이 준비되었습니다. 📊');
    }

    // 이벤트 바인딩
    bindEvents() {
        // 배치 크기 변경
        document.getElementById('batchSize').addEventListener('change', (e) => {
            this.entityGenerator.dataGenerator.batchSize = parseInt(e.target.value);
            this.logMessage(`배치 크기가 ${e.target.value}로 변경되었습니다.`, 'info');
        });

        // 전체 데이터 생성 버튼
        document.getElementById('generateAllBtn').addEventListener('click', () => {
            this.generateAllData();
        });

        // 전체 데이터 삭제 버튼
        document.getElementById('clearAllBtn').addEventListener('click', () => {
            this.clearAllData();
        });

        // CSV 다운로드 버튼들
        document.getElementById('downloadAllCSV').addEventListener('click', () => {
            this.downloadAllCSV();
        });

        document.getElementById('downloadSelectedCSV').addEventListener('click', () => {
            this.downloadSelectedCSV();
        });

        // MySQL 가이드 다운로드 버튼
        document.getElementById('downloadMySQLGuide').addEventListener('click', () => {
            this.downloadMySQLGuide();
        });

        // 상태 토글 버튼
        document.getElementById('toggleStatus').addEventListener('click', () => {
            this.toggleStatusPanel();
        });

        // 엔티티 카드 클릭 이벤트 (선택)
        document.querySelectorAll('.entity-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (!e.target.classList.contains('count-input')) {
                    this.toggleEntitySelection(card);
                }
            });
        });

        // 엔티티별 개수 입력 이벤트
        document.querySelectorAll('.count-input').forEach(input => {
            input.addEventListener('change', () => {
                this.updateStatistics();
            });

            // 숫자 입력 검증
            input.addEventListener('input', (e) => {
                let value = parseInt(e.target.value) || 0;
                if (value > 5000000) {
                    value = 5000000;
                    e.target.value = value;
                    this.logMessage('최대 500만 건까지 생성 가능합니다.', 'warning');
                }
                if (value < 0) {
                    value = 0;
                    e.target.value = value;
                }
            });
        });

        // 키보드 단축키
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch (e.key) {
                    case 'g':
                        e.preventDefault();
                        this.generateAllData();
                        break;
                    case 'd':
                        e.preventDefault();
                        this.downloadAllCSV();
                        break;
                    case 'Delete':
                    case 'Backspace':
                        e.preventDefault();
                        this.clearAllData();
                        break;
                }
            }
        });
    }

    // 생성 이벤트 리스너 설정
    setupGenerationListeners() {
        // 전체 생성 시작
        this.entityGenerator.on('all_generation_start', (event) => {
            this.isGenerating = true;
            this.updateGenerateButton(true);
            this.logMessage(`전체 데이터 생성을 시작합니다. (${event.detail.totalEntities}개 엔티티)`, 'info');
            this.updateOverallProgress(0, '생성 시작...');
        });

        // 전체 생성 완료
        this.entityGenerator.on('all_generation_complete', (event) => {
            this.isGenerating = false;
            this.updateGenerateButton(false);
            this.updateStatistics();
            this.updateExportButtons();
            this.updateOverallProgress(100, '생성 완료! 🎉');

            const totalGenerated = Object.values(event.detail.generatedCounts).reduce((sum, count) => sum + count, 0);
            this.logMessage(`모든 데이터 생성이 완료되었습니다! 총 ${totalGenerated.toLocaleString()}개 레코드`, 'success');
        });

        // 전체 생성 취소
        this.entityGenerator.on('all_generation_cancelled', () => {
            this.isGenerating = false;
            this.updateGenerateButton(false);
            this.updateOverallProgress(0, '생성 취소됨');
            this.logMessage('데이터 생성이 취소되었습니다.', 'warning');
        });

        // 전체 생성 오류
        this.entityGenerator.on('all_generation_error', (event) => {
            this.isGenerating = false;
            this.updateGenerateButton(false);
            this.updateOverallProgress(0, '오류 발생');
            this.logMessage(`데이터 생성 중 오류가 발생했습니다: ${event.detail.error}`, 'error');
        });

        // 엔티티별 생성 시작
        this.entityGenerator.on('entity_start', (event) => {
            const { entityType, count } = event.detail;
            this.logMessage(`${entityType} 생성 시작 (${count.toLocaleString()}개)`, 'info');
            this.setEntityCardState(entityType, 'generating');
        });

        // 엔티티별 생성 완료
        this.entityGenerator.on('entity_complete', (event) => {
            const { entityType, overallProgress } = event.detail;
            this.logMessage(`${entityType} 생성 완료`, 'success');
            this.setEntityCardState(entityType, 'completed');
            this.updateOverallProgress(overallProgress, `${event.detail.completedEntities}/${event.detail.totalEntities} 완료`);
        });

        // 배치 완료
        this.entityGenerator.on('batch_complete', (event) => {
            const { entityType, generated, total, progress } = event.detail;
            this.updateEntityProgress(entityType, generated, total, progress);
        });
    }

    // 전체 데이터 생성
    async generateAllData() {
        if (this.isGenerating) {
            // 생성 중이면 취소
            this.entityGenerator.cancelGeneration();
            this.logMessage('생성 취소 요청됨...', 'warning');
            return;
        }

        const entityCounts = this.getEntityCounts();
        const totalPlanned = Object.values(entityCounts).reduce((sum, count) => sum + count, 0);

        if (totalPlanned === 0) {
            this.logMessage('생성할 데이터가 없습니다. 각 엔티티의 생성 개수를 설정해주세요.', 'warning');
            return;
        }

        // 대용량 데이터 경고
        if (totalPlanned > 1000000) {
            if (!confirm(`총 ${totalPlanned.toLocaleString()}개의 데이터를 생성하시겠습니까?\n\n⚠️ 대용량 데이터 생성은 시간이 오래 걸릴 수 있습니다.`)) {
                return;
            }
        }

        const batchSize = parseInt(document.getElementById('batchSize').value);

        // 기존 데이터 삭제
        this.entityGenerator.clearAllData();
        this.resetAllEntityCards();

        try {
            const startTime = performance.now();
            await this.entityGenerator.generateAllEntities(entityCounts, batchSize);
            const endTime = performance.now();

            if (!this.entityGenerator.dataGenerator.shouldCancel) {
                const duration = ((endTime - startTime) / 1000).toFixed(2);
                this.logMessage(`생성 완료! 소요 시간: ${duration}초`, 'success');
            }

        } catch (error) {
            this.logMessage(`데이터 생성 실패: ${error.message}`, 'error');
        }
    }

    // 전체 데이터 삭제
    clearAllData() {
        if (this.isGenerating) {
            this.logMessage('생성 중에는 데이터를 삭제할 수 없습니다.', 'warning');
            return;
        }

        if (confirm('모든 생성된 데이터를 삭제하시겠습니까?')) {
            this.entityGenerator.clearAllData();
            this.resetAllEntityCards();
            this.updateStatistics();
            this.updateExportButtons();
            this.updateOverallProgress(0, '데이터 삭제됨');
            this.logMessage('모든 데이터가 삭제되었습니다.', 'info');
        }
    }

    // 전체 CSV 다운로드
    async downloadAllCSV() {
        if (this.csvExporter.isExporting()) {
            this.logMessage('이미 내보내기가 진행 중입니다.', 'warning');
            return;
        }

        const allData = this.entityGenerator.getAllData();
        const hasData = Object.values(allData).some(data => data && data.length > 0);

        if (!hasData) {
            this.logMessage('다운로드할 데이터가 없습니다. 먼저 데이터를 생성해주세요.', 'warning');
            return;
        }

        try {
            this.logMessage('CSV 파일 생성 중...', 'info');
            this.updateExportButtons(true);

            const result = await this.csvExporter.downloadAllCSV(allData, (progress) => {
                const percent = progress.progress;
                this.updateOverallProgress(percent, `CSV 생성: ${progress.currentEntity}`);
            });

            this.logMessage(`CSV 다운로드 완료: ${result.filename} (${result.fileSize})`, 'success');
            this.updateOverallProgress(0, '대기 중...');

        } catch (error) {
            this.logMessage(`CSV 내보내기 실패: ${error.message}`, 'error');
        } finally {
            this.updateExportButtons(false);
        }
    }

    // 선택된 엔티티 CSV 다운로드
    async downloadSelectedCSV() {
        if (this.selectedEntities.size === 0) {
            this.logMessage('다운로드할 엔티티를 선택해주세요. (엔티티 카드를 클릭)', 'warning');
            return;
        }

        const selectedData = {};
        let hasData = false;

        for (const entityType of this.selectedEntities) {
            const data = this.entityGenerator.getEntityData(entityType);
            if (data && data.length > 0) {
                selectedData[entityType] = data;
                hasData = true;
            }
        }

        if (!hasData) {
            this.logMessage('선택된 엔티티에 다운로드할 데이터가 없습니다.', 'warning');
            return;
        }

        try {
            this.logMessage('선택된 엔티티 CSV 생성 중...', 'info');
            this.updateExportButtons(true);

            const result = await this.csvExporter.downloadSelectedEntities(selectedData, 'csv', (progress) => {
                const percent = progress.progress;
                this.updateOverallProgress(percent, `CSV 생성: ${progress.currentEntity}`);
            });

            this.logMessage(`선택된 엔티티 CSV 다운로드 완료: ${result.filename} (${result.fileSize})`, 'success');
            this.updateOverallProgress(0, '대기 중...');

        } catch (error) {
            this.logMessage(`선택된 엔티티 CSV 내보내기 실패: ${error.message}`, 'error');
        } finally {
            this.updateExportButtons(false);
        }
    }

    // MySQL 가이드 다운로드
    async downloadMySQLGuide() {
        const allData = this.entityGenerator.getAllData();
        let hasData = false;

        for (const [entityType, data] of Object.entries(allData)) {
            if (data && data.length > 0) {
                hasData = true;
                break;
            }
        }

        if (!hasData) {
            this.logMessage('MySQL 가이드를 생성할 데이터가 없습니다. 먼저 데이터를 생성하세요.', 'warning');
            return;
        }

        try {
            this.logMessage('MySQL 가져오기 가이드 생성 중...', 'info');
            this.updateExportButtons(true);

            const result = await this.csvExporter.downloadMySQLGuide(allData);

            this.logMessage(`MySQL 가이드 다운로드 완료: ${result.filename} (${result.fileSize})`, 'success');
            this.logMessage(`포함 파일: ${result.includes.join(', ')}`, 'info');

        } catch (error) {
            this.logMessage(`MySQL 가이드 생성 실패: ${error.message}`, 'error');
        } finally {
            this.updateExportButtons(false);
        }
    }

    // 엔티티 선택 토글
    toggleEntitySelection(card) {
        const entityType = card.dataset.entity;

        if (this.selectedEntities.has(entityType)) {
            this.selectedEntities.delete(entityType);
            card.classList.remove('selected');
        } else {
            this.selectedEntities.add(entityType);
            card.classList.add('selected');
        }

        this.updateExportButtons();
        this.logMessage(`${entityType} ${this.selectedEntities.has(entityType) ? '선택' : '선택 해제'}`, 'info');
    }

    // 상태 패널 토글
    toggleStatusPanel() {
        const content = document.getElementById('statusContent');
        const button = document.getElementById('toggleStatus');

        if (content.style.display === 'none') {
            content.style.display = 'block';
            button.textContent = '📊 간단히 보기';
        } else {
            content.style.display = 'none';
            button.textContent = '📊 상세 보기';
        }
    }

    // 엔티티별 개수 수집
    getEntityCounts() {
        const counts = {};
        document.querySelectorAll('.entity-card').forEach(card => {
            const entityType = card.dataset.entity;
            const input = card.querySelector('.count-input');
            counts[entityType] = parseInt(input.value) || 0;
        });
        return counts;
    }

    // 통계 업데이트
    updateStatistics() {
        const entityCounts = this.getEntityCounts();
        const totalPlanned = Object.values(entityCounts).reduce((sum, count) => sum + count, 0);
        const generatedCounts = this.entityGenerator.getGeneratedCounts();
        const totalGenerated = Object.values(generatedCounts).reduce((sum, count) => sum + count, 0);

        document.getElementById('totalPlanned').textContent = totalPlanned.toLocaleString();
        document.getElementById('totalGenerated').textContent = totalGenerated.toLocaleString();

        // 예상 소요 시간 계산
        const batchSize = parseInt(document.getElementById('batchSize').value);
        const estimatedSeconds = Math.ceil(totalPlanned / batchSize) * 0.1; // 배치당 0.1초 추정
        document.getElementById('estimatedTime').textContent =
            estimatedSeconds > 60 ? `약 ${Math.ceil(estimatedSeconds / 60)}분` : `약 ${estimatedSeconds}초`;
    }

    // 내보내기 버튼 상태 업데이트
    updateExportButtons(isExporting = false) {
        const allData = this.entityGenerator.getAllData();
        const hasData = Object.values(allData).some(data => data && data.length > 0);
        const hasSelectedData = Array.from(this.selectedEntities).some(entityType => {
            const data = this.entityGenerator.getEntityData(entityType);
            return data && data.length > 0;
        });

        document.getElementById('downloadAllCSV').disabled = !hasData || isExporting;
        document.getElementById('downloadSelectedCSV').disabled = !hasSelectedData || isExporting || this.selectedEntities.size === 0;
        document.getElementById('downloadMySQLGuide').disabled = !hasData || isExporting;
    }

    // 생성 버튼 상태 업데이트
    updateGenerateButton(isGenerating) {
        const button = document.getElementById('generateAllBtn');
        if (isGenerating) {
            button.textContent = '⏹️ 생성 중단';
            button.classList.add('btn-warning');
            button.classList.remove('btn-primary');
        } else {
            button.textContent = '🚀 모든 데이터 생성';
            button.classList.add('btn-primary');
            button.classList.remove('btn-warning');
        }
    }

    // 전체 진행률 업데이트
    updateOverallProgress(percent, text) {
        const fill = document.getElementById('overallProgressFill');
        const textEl = document.getElementById('overallProgressText');

        fill.style.width = `${percent}%`;
        textEl.textContent = text;
    }

    // 엔티티 진행률 업데이트
    updateEntityProgress(entityType, current, total, percent) {
        const card = document.querySelector(`[data-entity="${entityType}"]`);
        if (card) {
            const fill = card.querySelector('.progress-fill');
            const text = card.querySelector('.progress-text');

            fill.style.width = `${percent}%`;
            text.textContent = `${current.toLocaleString()}/${total.toLocaleString()}`;
        }
    }

    // 엔티티 카드 상태 설정
    setEntityCardState(entityType, state) {
        const card = document.querySelector(`[data-entity="${entityType}"]`);
        if (card) {
            card.classList.remove('generating', 'completed');
            if (state !== 'normal') {
                card.classList.add(state);
            }
        }
    }

    // 모든 엔티티 카드 리셋
    resetAllEntityCards() {
        document.querySelectorAll('.entity-card').forEach(card => {
            card.classList.remove('generating', 'completed');
            const fill = card.querySelector('.progress-fill');
            const text = card.querySelector('.progress-text');
            fill.style.width = '0%';
            text.textContent = '0/0';
        });
    }

    // 로그 메시지 추가
    logMessage(message, type = 'info') {
        const logContainer = document.getElementById('logContainer');
        const timestamp = new Date().toLocaleTimeString('ko-KR');

        const logEntry = document.createElement('div');
        logEntry.className = `log-entry ${type}`;
        logEntry.innerHTML = `<span class="timestamp">[${timestamp}]</span> ${message}`;

        logContainer.appendChild(logEntry);
        logContainer.scrollTop = logContainer.scrollHeight;

        // 로그 개수 제한 (최대 100개)
        while (logContainer.children.length > 100) {
            logContainer.removeChild(logContainer.firstChild);
        }
    }
}

// 애플리케이션 시작
document.addEventListener('DOMContentLoaded', () => {
    window.app = new BottariDummyDataApp();

    // 페이지 언로드 시 경고
    window.addEventListener('beforeunload', (e) => {
        if (window.app.isGenerating) {
            e.preventDefault();
            e.returnValue = '데이터 생성이 진행 중입니다. 페이지를 벗어나시겠습니까?';
        }
    });

    // 개발자 모드에서 글로벌 접근 허용
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        window.entityGenerator = window.app.entityGenerator;
        window.csvExporter = window.app.csvExporter;
        console.log('🔧 개발자 모드: window.entityGenerator, window.csvExporter 사용 가능');
    }
});

// 스타일 동적 추가 (선택된 엔티티 표시용)
const style = document.createElement('style');
style.textContent = `
.entity-card.selected {
    border-color: #28a745 !important;
    background: linear-gradient(135deg, #ffffff 0%, #f8fff8 100%) !important;
    transform: translateY(-2px);
    box-shadow: 0 8px 25px rgba(40, 167, 69, 0.2) !important;
}

.entity-card.selected::before {
    content: '✓';
    position: absolute;
    top: 10px;
    right: 15px;
    font-size: 20px;
    color: #28a745;
    font-weight: bold;
}

.entity-card {
    position: relative;
    cursor: pointer;
}

.count-input {
    cursor: text !important;
}

.btn-warning {
    background: linear-gradient(135deg, #ffc107 0%, #ff8f00 100%) !important;
    color: white !important;
}
`;
document.head.appendChild(style);