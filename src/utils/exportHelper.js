/**
 * Helper to export orders to CSV with UTF-8 BOM for Microsoft Excel compatibility
 */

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
        'Thầy Cô kính gửi',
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
        escapeCSV(order.createdAt),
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

module.exports = {
    exportOrdersToCSV
};
