/**
 * Helper utility functions
 */

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

/**
 * Format ISO date string into readable Vietnamese format (always UTC+7 / Asia/Ho_Chi_Minh)
 * @param {string} isoString 
 * @returns {string}
 */
function formatDateVN(isoString) {
    if (!isoString) return '';
    try {
        const parsed = new Date(isoString);
        if (Number.isNaN(parsed.getTime())) {
            return String(isoString);
        }
        const vnDate = new Date(parsed.getTime() + VN_OFFSET_MS);
        const hours = String(vnDate.getUTCHours()).padStart(2, '0');
        const minutes = String(vnDate.getUTCMinutes()).padStart(2, '0');
        const day = String(vnDate.getUTCDate()).padStart(2, '0');
        const month = String(vnDate.getUTCMonth() + 1).padStart(2, '0');
        const year = vnDate.getUTCFullYear();
        return `${hours}:${minutes} - ${day}/${month}/${year}`;
    } catch (e) {
        return isoString;
    }
}

/**
 * Get YYYY-MM-DD date string in Vietnam timezone (UTC+7)
 * @param {Date} date
 * @returns {string}
 */
function getVNDateSlug(date = new Date()) {
    const vnDate = new Date(date.getTime() + VN_OFFSET_MS);
    return vnDate.toISOString().slice(0, 10);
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
    getVNDateSlug,
    getStatusBadge,
    getPerformanceStatusBadge,
    getPerformanceTypeLabel
};
