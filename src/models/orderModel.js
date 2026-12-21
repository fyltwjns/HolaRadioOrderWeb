/**
 * Data Model for Hola Radio Song Order & Heartfelt Letter
 */
class OrderModel {
    /**
     * @param {Object} data 
     */
    constructor(data = {}) {
        this.id = data.id || 'ORDER_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
        this.createdAt = data.createdAt || new Date().toISOString();
        
        // Sender Info
        this.isAnonymous = Boolean(data.isAnonymous === true || data.isAnonymous === 'true' || data.isAnonymous === 'on');
        this.senderName = this.isAnonymous ? 'Một bạn sinh viên giấu tên' : (data.senderName || '').trim();
        this.senderClass = (data.senderClass || '').trim(); // Room KTX or Class/Department
        this.senderContact = (data.senderContact || '').trim(); // Optional phone/email for organizer contact
        
        // Letter Recipient (Người nhận lời chúc Giáng Sinh)
        this.recipientTeacher = (data.recipientTeacher || data.recipient || '').trim(); // Tên người nhận lời chúc (bạn bè, người thương, gia đình...)
        this.letterTitle = (data.letterTitle || '').trim(); // Tiêu đề bức thư
        this.letterContent = (data.letterContent || '').trim(); // Nội dung tâm thư
        this.allowBroadcast = data.allowBroadcast === undefined
            ? true
            : Boolean(data.allowBroadcast === true || data.allowBroadcast === 'true' || data.allowBroadcast === 'on'); // MC được đọc trên sân khấu
        
        // Song Order for the Band (Order bài hát cho Ban nhạc của Câu lạc bộ Nghệ thuật)
        this.songTitle = (data.songTitle || '').trim(); // Tên bài hát order
        this.songArtist = (data.songArtist || '').trim(); // Ca sĩ / Nhạc sĩ gốc
        this.songMeaning = (data.songMeaning || '').trim(); // Lý do muốn nghe / Ý nghĩa
        this.bandNote = (data.bandNote || '').trim(); // Lời nhắn gửi riêng đến Ban nhạc của CLB Nghệ thuật
        
        // Event Management Status
        // 'pending' (Chờ duyệt), 'selected' (Đã chọn biểu diễn), 'played' (Đã phát/hát xong), 'favorite' (Yêu thích)
        this.status = data.status || 'pending';
        this.notes = data.notes || ''; // Ghi chú nội bộ của BTC / MC
    }

    /**
     * Validates required fields
     * @returns {{ isValid: boolean, errors: string[] }}
     */
    validate() {
        const errors = [];

        if (!this.isAnonymous && (!this.senderName || this.senderName.length < 2)) {
            errors.push('Vui lòng nhập họ tên của bạn hoặc tích chọn "Gửi ẩn danh".');
        }

        if (!this.recipientTeacher || this.recipientTeacher.length < 2) {
            errors.push('Vui lòng nhập tên người nhận (bạn bè, người thương, gia đình hoặc tập thể) bạn muốn gửi gắm.');
        }

        if (!this.letterContent || this.letterContent.length < 15) {
            errors.push('Nội dung tâm thư quá ngắn, hãy chia sẻ từ 15 ký tự trở lên để gửi trọn vẹn tình cảm nhé.');
        }

        if (!this.songTitle || this.songTitle.length < 2) {
            errors.push('Vui lòng nhập tên bài hát bạn muốn order cho ban nhạc thể hiện.');
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }
}

module.exports = OrderModel;
