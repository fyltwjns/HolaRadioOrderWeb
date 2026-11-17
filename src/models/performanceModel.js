/**
 * Data Model for Stage Music Performance Registration (Đăng ký Giao lưu Âm nhạc Sân khấu)
 */
class PerformanceModel {
    /**
     * @param {Object} data 
     */
    constructor(data = {}) {
        this.id = data.id || 'PERF_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
        this.createdAt = data.createdAt || new Date().toISOString();

        // Performer Information
        this.performerName = (data.performerName || '').trim(); // Họ tên / Tên nhóm biểu diễn
        this.performerClass = (data.performerClass || '').trim(); // Phòng KTX / Lớp / Khoa
        this.performerContact = (data.performerContact || '').trim(); // SĐT / Zalo liên hệ (Bắt buộc)
        this.memberCount = (data.memberCount || 'solo').trim(); // 'solo', 'duo', 'group'

        // Performance Details
        this.songTitle = (data.songTitle || '').trim(); // Tên ca khúc đăng ký
        this.songArtist = (data.songArtist || '').trim(); // Ca sĩ / Tác giả gốc
        this.performanceType = (data.performanceType || 'acoustic').trim(); // 'acoustic', 'beat', 'self_instrument', 'band'
        this.supportNeed = (data.supportNeed || '').trim(); // Cần CLB đệm đàn / Tự đệm / Có beat
        this.techRequest = (data.techRequest || '').trim(); // Yêu cầu âm thanh / nhạc cụ (số mic, jack guitar...)
        this.sampleLink = (data.sampleLink || '').trim(); // Link beat hoặc bản thu (nếu có)
        this.note = (data.note || '').trim(); // Lời nhắn gửi BTC

        // Management status: 'pending', 'approved' (Đã xếp lịch diễn), 'completed' (Đã biểu diễn)
        this.status = data.status || 'pending';
        this.scheduledTime = data.scheduledTime || ''; // Khung giờ dự kiến (VD: 20h15 - 20h25)
        this.adminNotes = data.adminNotes || '';
    }

    /**
     * Validation rules for performance registration
     */
    validate() {
        const errors = [];

        if (!this.performerName || this.performerName.length < 2) {
            errors.push('Vui lòng nhập họ tên người biểu diễn hoặc tên nhóm của bạn.');
        }

        if (!this.performerContact || this.performerContact.length < 8) {
            errors.push('Vui lòng nhập số điện thoại hoặc Zalo để Ban Tổ Chức liên hệ soundcheck tiết mục.');
        }

        if (!this.songTitle || this.songTitle.length < 2) {
            errors.push('Vui lòng nhập tên bài hát bạn đăng ký biểu diễn giao lưu.');
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }
}

module.exports = PerformanceModel;
