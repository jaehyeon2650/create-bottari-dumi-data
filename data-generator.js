// 더미데이터 생성 핵심 로직
class DataGenerator {
    constructor() {
        this.generatedData = new Map();
        this.isGenerating = false;
        this.shouldCancel = false;
        this.batchSize = 5000;
        this.startDate = new Date('2022-01-01');
        this.endDate = new Date('2025-09-15');
    }

    // 랜덤 날짜 생성 (최근 3년)
    randomDate() {
        const start = this.startDate.getTime();
        const end = this.endDate.getTime();
        return new Date(start + Math.random() * (end - start));
    }

    // 날짜를 MySQL TIMESTAMP 형식으로 변환
    formatTimestamp(date) {
        return date.toISOString().slice(0, 19).replace('T', ' ');
    }

    // 랜덤 정수 생성
    randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    // 랜덤 불린 생성
    randomBoolean(trueRate = 0.5) {
        return Math.random() < trueRate;
    }

    // 배열에서 랜덤 선택
    randomChoice(array) {
        return array[Math.floor(Math.random() * array.length)];
    }

    // UUID 생성 (SSAID용)
    generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c == 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    // 초대 코드 생성
    generateInviteCode() {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let result = '';
        for (let i = 0; i < 8; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }

    // FCM 토큰 생성
    generateFCMToken() {
        const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let token = '';
        for (let i = 0; i < 152; i++) {
            token += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return token;
    }

    // 한국어 이름 생성
    generateKoreanName() {
        const firstNames = [
            '김', '이', '박', '최', '정', '강', '조', '윤', '장', '임',
            '한', '오', '서', '신', '권', '황', '안', '송', '류', '전',
            '홍', '고', '문', '양', '손', '배', '조', '백', '허', '유',
            '남', '심', '노', '정', '하', '곽', '성', '차', '주', '우',
            '구', '신', '임', '나', '전', '민', '유', '진', '지', '엄'
        ];

        const lastNames = [
            '민준', '서준', '도윤', '예준', '시우', '하준', '주원', '지호', '준서', '준우',
            '현우', '도현', '건우', '우진', '선우', '연우', '유준', '정우', '승우', '승현',
            '시윤', '지우', '승민', '지훈', '유찬', '준혁', '윤우', '민재', '현준', '인우',
            '서아', '지유', '서윤', '지윤', '서현', '민서', '하은', '하윤', '윤서', '지민',
            '지아', '하린', '다은', '사랑', '예은', '채원', '지원', '다인', '수아', '소율',
            '예린', '소은', '지안', '유나', '채윤', '시은', '연서', '수빈', '예나', '하연'
        ];

        return this.randomChoice(firstNames) + this.randomChoice(lastNames);
    }

    // 보따리 템플릿 제목 생성
    generateTemplateTitle() {
        const templates = [
            '국내 여행 준비물', '해외 여행 필수템', '캠핑 체크리스트', '등산 준비물',
            '출장 짐싸기', '결혼식 참석 준비', '졸업식 준비물', '생일파티 준비',
            '바베큐 파티 준비', '피크닉 준비물', '해수욕장 준비물', '스키장 준비물',
            '낚시 준비물', '카페 창업 준비', '이사 체크리스트', '신혼집 준비물',
            '아기용품 준비', '반려동물 여행', '자전거 여행', '백패킹 준비',
            '글램핑 준비물', '겨울 여행 준비', '여름 휴가 준비', '한달살기 준비',
            '워케이션 준비', '펜션 준비물', '콘도 여행 준비', '크루즈 여행',
            '기차 여행 준비', '자동차 여행', '혼행 준비물', '가족 여행 준비',
            '커플 여행 준비', '친구들과 여행', '동창회 준비물', '체육대회 준비',
            '축제 참가 준비', '콘서트 관람', '전시회 관람', '박물관 견학'
        ];
        return this.randomChoice(templates);
    }

    // 템플릿 아이템명 생성 (카테고리별)
    generateTemplateItemName(templateTitle = '') {
        const generalItems = [
            '휴대폰 충전기', '보조배터리', '이어폰', '선글라스', '모자', '우산',
            '지갑', '신분증', '카드', '현금', '휴지', '물티슈', '손소독제',
            '마스크', '약', '비상약', '밴드', '멀미약', '두통약', '감기약'
        ];

        const travelItems = [
            '여권', '항공권', '호텔 예약증', '여행자 보험', '환전', '가이드북',
            '카메라', '삼각대', '셀카봉', '여행용 베개', '수면안대', '귀마개',
            '슬리퍼', '세면도구', '샴푸', '린스', '바디워시', '수건', '속옷', '양말'
        ];

        const campingItems = [
            '텐트', '침낭', '매트', '랜턴', '헤드램프', '버너', '코펠', '식기',
            '아이스박스', '의자', '테이블', '타프', '팩', '등산화', '등산복',
            '레인코트', '등산스틱', '배낭', '물병', '정수기', '라면', '통조림'
        ];

        const eventItems = [
            '드레스', '정장', '구두', '하이힐', '넥타이', '액세서리', '화장품',
            '향수', '헤어스프레이', '손거울', '립밤', '핸드크림', '축의금',
            '선물', '꽃다발', '카메라', '축하카드', '봉투', '펜', '메모장'
        ];

        // 템플릿 제목에 따라 관련 아이템 우선 선택
        if (templateTitle.includes('여행') || templateTitle.includes('출장')) {
            return Math.random() < 0.7 ? this.randomChoice(travelItems) : this.randomChoice(generalItems);
        } else if (templateTitle.includes('캠핑') || templateTitle.includes('등산') || templateTitle.includes('낚시')) {
            return Math.random() < 0.7 ? this.randomChoice(campingItems) : this.randomChoice(generalItems);
        } else if (templateTitle.includes('결혼식') || templateTitle.includes('파티') || templateTitle.includes('축제')) {
            return Math.random() < 0.7 ? this.randomChoice(eventItems) : this.randomChoice(generalItems);
        } else {
            return this.randomChoice([...generalItems, ...travelItems, ...campingItems, ...eventItems]);
        }
    }

    // 팀 보따리 제목 생성
    generateTeamBottariTitle() {
        const teamTypes = [
            '회사 워크샵', '동아리 엠티', '가족 여행', '친구들 여행', '졸업여행',
            '신혼여행 준비', '동창회 모임', '스터디 모임', '프로젝트 팀',
            '봉사활동팀', '등산 동호회', '사진 동호회', '요리 모임', '독서 모임',
            '영화 동호회', '게임 길드', '운동 모임', '취미 동호회', '여행 동호회'
        ];
        return this.randomChoice(teamTypes);
    }

    // 공유/할당 아이템명 생성
    generateSharedItemName() {
        const sharedItems = [
            '텐트', '타프', '테이블', '의자', '버너', '코펠', '아이스박스',
            '랜턴', '스피커', '게임', '카드', '보드게임', '공', '배드민턴',
            '프리스비', '돗자리', '파라솔', '바베큐 그릴', '숯', '라이터',
            '일회용 그릇', '젓가락', '컵', '접시', '냄비', '후라이팬',
            '칼', '도마', '키친타올', '휴지', '물티슈', '세제', '스펀지'
        ];
        return this.randomChoice(sharedItems);
    }

    // 개인 아이템명 생성
    generatePersonalItemName() {
        const personalItems = [
            '속옷', '양말', '잠옷', '세면도구', '칫솔', '치약', '샴푸', '린스',
            '바디워시', '수건', '화장품', '선크림', '립밤', '개인 컵', '물병',
            '개인 약', '비타민', '안경', '렌즈', '렌즈케이스', '충전기',
            '이어폰', '책', '노트', '펜', '개인 간식', '개인 음료', '담요',
            '베개', '슬리퍼', '모자', '선글라스', '시계', '목걸이', '팔찌'
        ];
        return this.randomChoice(personalItems);
    }

    // 신고 사유 생성
    generateReportReason() {
        const reasons = [
            '부적절한 내용이 포함되어 있습니다.',
            '욕설이나 비방이 포함되어 있습니다.',
            '광고성 내용입니다.',
            '저작권 침해 내용입니다.',
            '개인정보가 노출되어 있습니다.',
            '스팸 또는 도배성 내용입니다.',
            '허위 정보가 포함되어 있습니다.',
            '불쾌감을 주는 내용입니다.',
            '혐오 표현이 포함되어 있습니다.',
            '기타 부적절한 내용입니다.'
        ];
        return this.randomChoice(reasons);
    }

    // Soft Delete 적용 (10% 확률로 삭제됨)
    shouldSoftDelete() {
        return Math.random() < 0.1;
    }

    // 배치 처리로 데이터 생성
    async generateBatch(entityType, startIndex, batchSize, totalCount, dependencies = {}) {
        return new Promise((resolve) => {
            // 브라우저가 멈추지 않도록 작업을 다음 이벤트 루프로 미룸
            setTimeout(() => {
                const batch = [];
                const endIndex = Math.min(startIndex + batchSize, totalCount);

                for (let i = startIndex; i < endIndex; i++) {
                    if (this.shouldCancel) {
                        resolve({ batch: [], cancelled: true });
                        return;
                    }

                    const entity = this.generateEntity(entityType, i + 1, dependencies);
                    if (entity) {
                        batch.push(entity);
                    }
                }

                resolve({ batch, cancelled: false });
            }, 0);
        });
    }

    // 단일 엔티티 생성
    generateEntity(entityType, id, dependencies = {}) {
        const generators = {
            member: () => this.generateMember(id),
            bottari_template: () => this.generateBottariTemplate(id, dependencies.members),
            bottari_template_item: () => this.generateBottariTemplateItem(id, dependencies.templates),
            team_bottari: () => this.generateTeamBottari(id, dependencies.members),
            team_member: () => this.generateTeamMember(id, dependencies.teamBottaris, dependencies.members),
            team_shared_item_info: () => this.generateTeamSharedItemInfo(id, dependencies.teamBottaris),
            team_assigned_item_info: () => this.generateTeamAssignedItemInfo(id, dependencies.teamBottaris),
            team_shared_item: () => this.generateTeamSharedItem(id, dependencies.sharedItemInfos, dependencies.teamMembers),
            team_assigned_item: () => this.generateTeamAssignedItem(id, dependencies.assignedItemInfos, dependencies.teamMembers),
            team_personal_item: () => this.generateTeamPersonalItem(id, dependencies.teamMembers),
            report: () => this.generateReport(id, dependencies.templates, dependencies.members),
            bottari_template_history: () => this.generateBottariTemplateHistory(dependencies.members, dependencies.templates),
        };

        return generators[entityType]?.() || null;
    }

    // Member 엔티티 생성
    generateMember(id) {
        const deletedAt = this.shouldSoftDelete() ? this.formatTimestamp(this.randomDate()) : null;
        return {
            id,
            ssaid: this.generateUUID(),
            name: this.generateKoreanName(),
            deleted_at: deletedAt
        };
    }

    // BottariTemplate 엔티티 생성
    generateBottariTemplate(id, members) {
        if (!members || members.length === 0) return null;

        const memberId = this.randomChoice(members).id;
        const createdAt = this.randomDate();
        const deletedAt = this.shouldSoftDelete() ?
            new Date(createdAt.getTime() + this.randomInt(1, 365) * 24 * 60 * 60 * 1000) : null;

        return {
            id,
            title: this.generateTemplateTitle(),
            member_id: memberId,
            taken_count: this.randomInt(0, 1000),
            created_at: this.formatTimestamp(createdAt),
            deleted_at: deletedAt ? this.formatTimestamp(deletedAt) : null
        };
    }

    // BottariTemplateItem 엔티티 생성
    generateBottariTemplateItem(id, templates) {
        if (!templates || templates.length === 0) return null;

        const template = this.randomChoice(templates);
        const deletedAt = this.shouldSoftDelete() ? this.formatTimestamp(this.randomDate()) : null;

        return {
            id,
            name: this.generateTemplateItemName(template.title),
            bottari_template_id: template.id,
            deleted_at: deletedAt
        };
    }

    // TeamBottari 엔티티 생성
    generateTeamBottari(id, members) {
        if (!members || members.length === 0) return null;

        const ownerId = this.randomChoice(members).id;
        const createdAt = this.randomDate();
        const deletedAt = this.shouldSoftDelete() ?
            new Date(createdAt.getTime() + this.randomInt(1, 365) * 24 * 60 * 60 * 1000) : null;

        return {
            id,
            title: this.generateTeamBottariTitle(),
            owner_id: ownerId,
            invite_code: this.generateInviteCode(),
            created_at: this.formatTimestamp(createdAt),
            deleted_at: deletedAt ? this.formatTimestamp(deletedAt) : null
        };
    }

    // TeamMember 엔티티 생성
    generateTeamMember(id, teamBottaris, members) {
        if (!teamBottaris || teamBottaris.length === 0 || !members || members.length === 0) return null;

        const teamBottari = this.randomChoice(teamBottaris);
        const member = this.randomChoice(members);
        const createdAt = new Date(new Date(teamBottari.created_at).getTime() + this.randomInt(0, 30) * 24 * 60 * 60 * 1000);
        const deletedAt = this.shouldSoftDelete() ?
            new Date(createdAt.getTime() + this.randomInt(1, 180) * 24 * 60 * 60 * 1000) : null;

        return {
            id,
            team_bottari_id: teamBottari.id,
            member_id: member.id,
            created_at: this.formatTimestamp(createdAt),
            deleted_at: deletedAt ? this.formatTimestamp(deletedAt) : null
        };
    }

    // TeamSharedItemInfo 엔티티 생성
    generateTeamSharedItemInfo(id, teamBottaris) {
        if (!teamBottaris || teamBottaris.length === 0) return null;

        const teamBottari = this.randomChoice(teamBottaris);
        const createdAt = new Date(new Date(teamBottari.created_at).getTime() + this.randomInt(0, 7) * 24 * 60 * 60 * 1000);
        const deletedAt = this.shouldSoftDelete() ?
            new Date(createdAt.getTime() + this.randomInt(1, 90) * 24 * 60 * 60 * 1000) : null;

        return {
            id,
            name: this.generateSharedItemName(),
            team_bottari_id: teamBottari.id,
            created_at: this.formatTimestamp(createdAt),
            deleted_at: deletedAt ? this.formatTimestamp(deletedAt) : null
        };
    }

    // TeamAssignedItemInfo 엔티티 생성
    generateTeamAssignedItemInfo(id, teamBottaris) {
        if (!teamBottaris || teamBottaris.length === 0) return null;

        const teamBottari = this.randomChoice(teamBottaris);
        const createdAt = new Date(new Date(teamBottari.created_at).getTime() + this.randomInt(0, 7) * 24 * 60 * 60 * 1000);
        const deletedAt = this.shouldSoftDelete() ?
            new Date(createdAt.getTime() + this.randomInt(1, 90) * 24 * 60 * 60 * 1000) : null;

        return {
            id,
            name: this.generateSharedItemName(), // 할당 아이템도 공유 아이템과 비슷한 항목들
            team_bottari_id: teamBottari.id,
            created_at: this.formatTimestamp(createdAt),
            deleted_at: deletedAt ? this.formatTimestamp(deletedAt) : null
        };
    }

    // TeamSharedItem 엔티티 생성
    generateTeamSharedItem(id, sharedItemInfos, teamMembers) {
        if (!sharedItemInfos || sharedItemInfos.length === 0 || !teamMembers || teamMembers.length === 0) return null;

        const sharedItemInfo = this.randomChoice(sharedItemInfos);
        const teamMember = this.randomChoice(teamMembers);
        const deletedAt = this.shouldSoftDelete() ? this.formatTimestamp(this.randomDate()) : null;

        return {
            id,
            is_checked: this.randomBoolean(0.7), // 70% 확률로 체크됨
            team_shared_item_info_id: sharedItemInfo.id,
            team_member_id: teamMember.id,
            deleted_at: deletedAt
        };
    }

    // TeamAssignedItem 엔티티 생성
    generateTeamAssignedItem(id, assignedItemInfos, teamMembers) {
        if (!assignedItemInfos || assignedItemInfos.length === 0 || !teamMembers || teamMembers.length === 0) return null;

        const assignedItemInfo = this.randomChoice(assignedItemInfos);
        const teamMember = this.randomChoice(teamMembers);
        const deletedAt = this.shouldSoftDelete() ? this.formatTimestamp(this.randomDate()) : null;

        return {
            id,
            is_checked: this.randomBoolean(0.6), // 60% 확률로 체크됨
            team_assigned_item_info_id: assignedItemInfo.id,
            team_member_id: teamMember.id,
            deleted_at: deletedAt
        };
    }

    // TeamPersonalItem 엔티티 생성
    generateTeamPersonalItem(id, teamMembers) {
        if (!teamMembers || teamMembers.length === 0) return null;

        const teamMember = this.randomChoice(teamMembers);
        const deletedAt = this.shouldSoftDelete() ? this.formatTimestamp(this.randomDate()) : null;

        return {
            id,
            name: this.generatePersonalItemName(),
            is_checked: this.randomBoolean(0.8), // 80% 확률로 체크됨
            team_member_id: teamMember.id,
            deleted_at: deletedAt
        };
    }

    // Report 엔티티 생성
    generateReport(id, templates, members) {
        if (!templates || templates.length === 0 || !members || members.length === 0) return null;

        const template = this.randomChoice(templates);
        const reporter = this.randomChoice(members);
        const deletedAt = this.shouldSoftDelete() ? this.formatTimestamp(this.randomDate()) : null;

        return {
            id,
            bottari_template_id: template.id,
            reporter_id: reporter.id,
            reason: this.generateReportReason(),
            deleted_at: deletedAt
        };
    }

    // BottariTemplateHistory 엔티티 생성 (복합키)
    generateBottariTemplateHistory(members, templates) {
        if (!members || members.length === 0 || !templates || templates.length === 0) return null;

        const receiver = this.randomChoice(members);
        const template = this.randomChoice(templates);

        return {
            receiver_id: receiver.id,
            template_id: template.id
        };
    }

    // 데이터 저장
    setData(entityType, data) {
        this.generatedData.set(entityType, data);
    }

    // 데이터 가져오기
    getData(entityType) {
        return this.generatedData.get(entityType) || [];
    }

    // 모든 데이터 삭제
    clearAllData() {
        this.generatedData.clear();
    }

    // 생성 중단
    cancelGeneration() {
        this.shouldCancel = true;
    }

    // 생성 상태 초기화
    resetGenerationState() {
        this.shouldCancel = false;
        this.isGenerating = false;
    }
}