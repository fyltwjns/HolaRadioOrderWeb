/**
 * Helper to export orders to CSV with UTF-8 BOM for Microsoft Excel compatibility
 */
const { formatDateVN } = require('./helpers');

function escapeCSV(text) {
    if (!text) return '""';
    const str = String(text).replace(/"/g, '""');
    return `"${str}"`;
}

function exportOrdersToCSV(orders) {
    const headers = [
        'Mã đơn',
        'Thời gian gửi',
        'Hình thức',
        'Người gửi',
        'Lớp / KTX',
        'Liên hệ',
        'Người nhận lời chúc',
        'Tiêu đề tâm thư',
        'Nội dung tâm thư',
        'Cho phép MC đọc',
        'Bài hát order',
        'Nghệ sĩ',
        'Ý nghĩa bài hát',
        'Lời nhắn gửi Ban nhạc',
        'Trạng thái',
        'Ghi chú nội bộ'
    ];

    const rows = orders.map(order => [
        escapeCSV(order.id),
        escapeCSV(formatDateVN(order.createdAt)),
        escapeCSV(order.isAnonymous ? 'Ẩn danh' : 'Hiện tên'),
        escapeCSV(order.senderName),
        escapeCSV(order.senderClass),
        escapeCSV(order.senderContact),
        escapeCSV(order.recipientTeacher),
        escapeCSV(order.letterTitle),
        escapeCSV(order.letterContent),
        escapeCSV(order.allowBroadcast ? 'Có' : 'Không'),
        escapeCSV(order.songTitle),
        escapeCSV(order.songArtist),
        escapeCSV(order.songMeaning),
        escapeCSV(order.bandNote),
        escapeCSV(order.status),
        escapeCSV(order.notes)
    ].join(','));

    // UTF-8 BOM (\uFEFF) ensures Excel automatically recognizes UTF-8 Vietnamese encoding
    return '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
}

function exportPerformancesToCSV(performances) {
    const headers = [
        'Mã đăng ký',
        'Thời gian gửi',
        'Người / Nhóm biểu diễn',
        'Phòng KTX / Lớp',
        'SĐT / Zalo',
        'Số lượng thành viên',
        'Tên bài hát',
        'Nghệ sĩ gốc',
        'Hình thức biểu diễn',
        'Nhu cầu hỗ trợ',
        'Yêu cầu kỹ thuật / âm thanh',
        'Link beat / Demo',
        'Lời nhắn cho BTC',
        'Trạng thái',
        'Khung giờ dự kiến',
        'Ghi chú BTC'
    ];

    const rows = performances.map(p => [
        escapeCSV(p.id),
        escapeCSV(formatDateVN(p.createdAt)),
        escapeCSV(p.performerName),
        escapeCSV(p.performerClass),
        escapeCSV(p.performerContact),
        escapeCSV(p.memberCount),
        escapeCSV(p.songTitle),
        escapeCSV(p.songArtist),
        escapeCSV(p.performanceType),
        escapeCSV(p.supportNeed),
        escapeCSV(p.techRequest),
        escapeCSV(p.sampleLink),
        escapeCSV(p.note),
        escapeCSV(p.status),
        escapeCSV(p.scheduledTime),
        escapeCSV(p.adminNotes)
    ].join(','));

    return '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
}

module.exports = {
    exportOrdersToCSV,
    exportPerformancesToCSV
};
