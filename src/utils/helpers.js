/**
 * Helper utility functions
 */

/**
 * Format ISO date string into readable Vietnamese format
 * @param {string} isoString 
 * @returns {string}
 */
function formatDateVN(isoString) {
    if (!isoString) return '';
    try {
        const date = new Date(isoString);
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${hours}:${minutes} - ${day}/${month}/${year}`;
    } catch (e) {
        return isoString;
    }
}

/**
 * Map status code to human-readable Vietnamese label and badge CSS class
 * @param {string} status 
 * @returns {{ label: string, className: string }}
 */
function getStatusBadge(status) {
    switch (status) {
        case 'selected':
            return { label: 'Đã chọn cho Band', className: 'badge-selected' };
        case 'played':
            return { label: 'Đã biểu diễn / Đọc thư', className: 'badge-played' };
        case 'favorite':
            return { label: 'Yêu thích', className: 'badge-favorite' };
        case 'pending':
        default:
            return { label: 'Chờ duyệt', className: 'badge-pending' };
    }
}

/**
 * Map performance status code to Vietnamese label and badge class
 * @param {string} status 
 * @returns {{ label: string, className: string }}
 */
function getPerformanceStatusBadge(status) {
    switch (status) {
        case 'approved':
            return { label: 'Đã duyệt / Xếp lịch', className: 'badge-selected' };
        case 'completed':
            return { label: 'Đã diễn xong', className: 'badge-played' };
        case 'cancelled':
            return { label: 'Đã hủy', className: 'badge-danger' };
        case 'pending':
        default:
            return { label: 'Chờ duyệt', className: 'badge-pending' };
    }
}

/**
 * Map performance type to human-readable label
 * @param {string} type 
 * @returns {string}
 */
function getPerformanceTypeLabel(type) {
    switch (type) {
        case 'acoustic':
            return 'Nhờ CLB đệm Acoustic';
        case 'beat':
            return 'Hát với Beat có sẵn';
        case 'self_instrument':
            return 'Tự đệm nhạc cụ cá nhân';
        case 'band':
            return 'Band nhạc / Nhóm riêng';
        default:
            return type || 'Giao lưu tự do';
    }
}

module.exports = {
    formatDateVN,
    getStatusBadge,
    getPerformanceStatusBadge,
    getPerformanceTypeLabel
};
