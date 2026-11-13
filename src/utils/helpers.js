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

module.exports = {
    formatDateVN,
    getStatusBadge
};
