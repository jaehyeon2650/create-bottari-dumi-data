// 엔티티별 생성 관리자
class EntityGenerator {
    constructor() {
        this.dataGenerator = new DataGenerator();
        this.entityDependencies = this.defineEntityDependencies();
        this.generationOrder = [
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
        this.eventBus = new EventTarget();
    }

    // 엔티티 간 의존성 정의
    defineEntityDependencies() {
        return {
            member: [],
            bottari_template: ['member'],
            bottari_template_item: ['bottari_template'],
            team_bottari: ['member'],
            team_member: ['team_bottari', 'member'],
            team_shared_item_info: ['team_bottari'],
            team_assigned_item_info: ['team_bottari'],
            team_shared_item: ['team_shared_item_info', 'team_member'],
            team_assigned_item: ['team_assigned_item_info', 'team_member'],
            team_personal_item: ['team_member'],
            report: ['bottari_template', 'member'],
            bottari_template_history: ['member', 'bottari_template']
        };
    }

    // 이벤트 발송
    emitEvent(type, data) {
        this.eventBus.dispatchEvent(new CustomEvent(type, { detail: data }));
    }

    // 이벤트 리스너 등록
    on(type, listener) {
        this.eventBus.addEventListener(type, listener);
    }

    // 단일 엔티티 생성
    async generateEntity(entityType, count, batchSize = 5000) {
        if (count <= 0) return [];

        this.emitEvent('generation_start', { entityType, count });

        const dependencies = this.getDependencies(entityType);
        const totalBatches = Math.ceil(count / batchSize);
        let allData = [];
        let generated = 0;

        try {
            for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
                if (this.dataGenerator.shouldCancel) {
                    break;
                }

                const startIndex = batchIndex * batchSize;
                const currentBatchSize = Math.min(batchSize, count - startIndex);

                this.emitEvent('batch_start', {
                    entityType,
                    batch: batchIndex + 1,
                    totalBatches,
                    batchSize: currentBatchSize
                });

                const result = await this.dataGenerator.generateBatch(
                    entityType,
                    startIndex,
                    currentBatchSize,
                    count,
                    dependencies
                );

                if (result.cancelled) {
                    this.emitEvent('generation_cancelled', { entityType });
                    break;
                }

                allData = allData.concat(result.batch);
                generated += result.batch.length;

                this.emitEvent('batch_complete', {
                    entityType,
                    batch: batchIndex + 1,
                    totalBatches,
                    generated,
                    total: count,
                    progress: Math.round((generated / count) * 100)
                });

                // UI가 반응할 시간을 줌
                await this.sleep(10);
            }

            if (!this.dataGenerator.shouldCancel) {
                // 생성된 데이터 저장
                this.dataGenerator.setData(entityType, allData);

                this.emitEvent('generation_complete', {
                    entityType,
                    count: allData.length,
                    data: allData
                });
            }

            return allData;

        } catch (error) {
            this.emitEvent('generation_error', {
                entityType,
                error: error.message
            });
            throw error;
        }
    }

    // 의존성 데이터 가져오기
    getDependencies(entityType) {
        const deps = this.entityDependencies[entityType] || [];
        const dependencies = {};

        for (const dep of deps) {
            const data = this.dataGenerator.getData(dep);

            // 의존성 데이터를 적절한 키로 매핑
            switch (dep) {
                case 'member':
                    dependencies.members = data;
                    break;
                case 'bottari_template':
                    dependencies.templates = data;
                    break;
                case 'team_bottari':
                    dependencies.teamBottaris = data;
                    break;
                case 'team_member':
                    dependencies.teamMembers = data;
                    break;
                case 'team_shared_item_info':
                    dependencies.sharedItemInfos = data;
                    break;
                case 'team_assigned_item_info':
                    dependencies.assignedItemInfos = data;
                    break;
                default:
                    dependencies[dep] = data;
            }
        }

        return dependencies;
    }

    // 모든 엔티티 생성 (의존성 순서대로)
    async generateAllEntities(entityCounts, batchSize = 5000) {
        this.dataGenerator.resetGenerationState();
        this.dataGenerator.isGenerating = true;

        const totalEntities = Object.keys(entityCounts).length;
        let completedEntities = 0;

        this.emitEvent('all_generation_start', { totalEntities, entityCounts });

        try {
            for (const entityType of this.generationOrder) {
                const count = entityCounts[entityType] || 0;

                if (count > 0) {
                    this.emitEvent('entity_start', {
                        entityType,
                        count,
                        completedEntities,
                        totalEntities
                    });

                    await this.generateEntity(entityType, count, batchSize);

                    if (this.dataGenerator.shouldCancel) {
                        this.emitEvent('all_generation_cancelled', {});
                        break;
                    }

                    completedEntities++;

                    this.emitEvent('entity_complete', {
                        entityType,
                        completedEntities,
                        totalEntities,
                        overallProgress: Math.round((completedEntities / totalEntities) * 100)
                    });
                }
            }

            if (!this.dataGenerator.shouldCancel) {
                this.emitEvent('all_generation_complete', {
                    generatedCounts: this.getGeneratedCounts()
                });
            }

        } catch (error) {
            this.emitEvent('all_generation_error', { error: error.message });
            throw error;
        } finally {
            this.dataGenerator.isGenerating = false;
        }
    }

    // 생성된 데이터 개수 조회
    getGeneratedCounts() {
        const counts = {};
        for (const entityType of this.generationOrder) {
            const data = this.dataGenerator.getData(entityType);
            counts[entityType] = data.length;
        }
        return counts;
    }

    // 특정 엔티티 데이터 조회
    getEntityData(entityType) {
        return this.dataGenerator.getData(entityType);
    }

    // 모든 데이터 조회
    getAllData() {
        const allData = {};
        for (const entityType of this.generationOrder) {
            allData[entityType] = this.dataGenerator.getData(entityType);
        }
        return allData;
    }

    // 모든 데이터 삭제
    clearAllData() {
        this.dataGenerator.clearAllData();
        this.emitEvent('all_data_cleared', {});
    }

    // 생성 중단
    cancelGeneration() {
        this.dataGenerator.cancelGeneration();
        this.emitEvent('generation_cancel_requested', {});
    }

    // 생성 중 여부 확인
    isGenerating() {
        return this.dataGenerator.isGenerating;
    }

    // 유틸리티: 딜레이
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // 엔티티 정보 조회
    getEntityInfo(entityType) {
        const entityInfos = {
            member: {
                name: 'Member',
                displayName: '회원',
                description: '기본 엔티티 - 모든 연관관계의 시작점',
                fields: ['id', 'ssaid', 'name', 'deleted_at'],
                icon: '👤'
            },
            bottari_template: {
                name: 'BottariTemplate',
                displayName: '보따리 템플릿',
                description: 'Member와 N:1 관계',
                fields: ['id', 'title', 'member_id', 'taken_count', 'created_at', 'deleted_at'],
                icon: '📋'
            },
            bottari_template_item: {
                name: 'BottariTemplateItem',
                displayName: '템플릿 아이템',
                description: 'BottariTemplate과 N:1 관계',
                fields: ['id', 'name', 'bottari_template_id', 'deleted_at'],
                icon: '📝'
            },
            team_bottari: {
                name: 'TeamBottari',
                displayName: '팀 보따리',
                description: 'Member(owner)와 N:1 관계',
                fields: ['id', 'title', 'owner_id', 'invite_code', 'created_at', 'deleted_at'],
                icon: '👥'
            },
            team_member: {
                name: 'TeamMember',
                displayName: '팀 멤버',
                description: 'TeamBottari, Member와 N:1 관계',
                fields: ['id', 'team_bottari_id', 'member_id', 'created_at', 'deleted_at'],
                icon: '🤝'
            },
            team_shared_item_info: {
                name: 'TeamSharedItemInfo',
                displayName: '공유 아이템 정보',
                description: 'TeamBottari와 N:1 관계',
                fields: ['id', 'name', 'team_bottari_id', 'created_at', 'deleted_at'],
                icon: '📦'
            },
            team_assigned_item_info: {
                name: 'TeamAssignedItemInfo',
                displayName: '할당 아이템 정보',
                description: 'TeamBottari와 N:1 관계',
                fields: ['id', 'name', 'team_bottari_id', 'created_at', 'deleted_at'],
                icon: '🎯'
            },
            team_shared_item: {
                name: 'TeamSharedItem',
                displayName: '공유 아이템',
                description: 'TeamSharedItemInfo, TeamMember와 N:1 관계',
                fields: ['id', 'is_checked', 'team_shared_item_info_id', 'team_member_id', 'deleted_at'],
                icon: '✅'
            },
            team_assigned_item: {
                name: 'TeamAssignedItem',
                displayName: '할당 아이템',
                description: 'TeamAssignedItemInfo, TeamMember와 N:1 관계',
                fields: ['id', 'is_checked', 'team_assigned_item_info_id', 'team_member_id', 'deleted_at'],
                icon: '🔖'
            },
            team_personal_item: {
                name: 'TeamPersonalItem',
                displayName: '개인 아이템',
                description: 'TeamMember와 N:1 관계',
                fields: ['id', 'name', 'is_checked', 'team_member_id', 'deleted_at'],
                icon: '📱'
            },
            report: {
                name: 'Report',
                displayName: '신고',
                description: 'BottariTemplate, Member(reporter)와 N:1 관계',
                fields: ['id', 'bottari_template_id', 'reporter_id', 'reason', 'deleted_at'],
                icon: '🚨'
            },
            bottari_template_history: {
                name: 'BottariTemplateHistory',
                displayName: '템플릿 사용 이력',
                description: 'Member, BottariTemplate과 N:N 관계 (복합키)',
                fields: ['receiver_id', 'template_id'],
                icon: '📚'
            }
        };

        return entityInfos[entityType] || null;
    }

    // 전체 엔티티 정보 조회
    getAllEntityInfos() {
        const infos = {};
        for (const entityType of this.generationOrder) {
            infos[entityType] = this.getEntityInfo(entityType);
        }
        return infos;
    }

    // 데이터 유효성 검증
    validateData(entityType, data) {
        if (!data || !Array.isArray(data)) {
            return { valid: false, error: '데이터가 유효하지 않습니다.' };
        }

        const entityInfo = this.getEntityInfo(entityType);
        if (!entityInfo) {
            return { valid: false, error: '알 수 없는 엔티티입니다.' };
        }

        // 필수 필드 검증
        const requiredFields = entityInfo.fields.filter(field =>
            field !== 'deleted_at' // deleted_at은 nullable
        );

        for (let i = 0; i < Math.min(data.length, 100); i++) { // 처음 100개만 검증
            const item = data[i];

            for (const field of requiredFields) {
                if (item[field] === undefined || item[field] === null) {
                    return {
                        valid: false,
                        error: `${i+1}번째 항목에서 필수 필드 '${field}'가 누락되었습니다.`
                    };
                }
            }
        }

        return { valid: true };
    }

    // 생성 통계 조회
    getGenerationStats() {
        const stats = {
            totalEntities: this.generationOrder.length,
            generatedEntities: 0,
            totalRecords: 0,
            entityStats: {}
        };

        for (const entityType of this.generationOrder) {
            const data = this.dataGenerator.getData(entityType);
            const count = data.length;

            if (count > 0) {
                stats.generatedEntities++;
                stats.totalRecords += count;
            }

            stats.entityStats[entityType] = {
                count,
                info: this.getEntityInfo(entityType)
            };
        }

        return stats;
    }

    // 메모리 사용량 추정
    estimateMemoryUsage() {
        let totalBytes = 0;
        const stats = this.getGenerationStats();

        for (const [entityType, stat] of Object.entries(stats.entityStats)) {
            if (stat.count > 0) {
                const data = this.dataGenerator.getData(entityType);
                if (data.length > 0) {
                    // 첫 번째 항목의 JSON 크기를 기준으로 추정
                    const sampleSize = JSON.stringify(data[0]).length;
                    totalBytes += sampleSize * data.length;
                }
            }
        }

        return {
            bytes: totalBytes,
            mb: (totalBytes / 1024 / 1024).toFixed(2),
            readableSize: this.formatBytes(totalBytes)
        };
    }

    // 바이트를 읽기 쉬운 형태로 변환
    formatBytes(bytes) {
        if (bytes === 0) return '0 Bytes';

        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));

        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
}