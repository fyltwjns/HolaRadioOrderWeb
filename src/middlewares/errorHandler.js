function notFoundHandler(req, res, next) {
    res.status(404).render('index', {
        pageTitle: 'Trang Không Tìm Thấy | Hola Radio',
        config: require('../config/appConfig'),
        popularSongs: [],
        stats: { total: 0, pending: 0, selected: 0, played: 0 },
        formData: {},
        errors: ['Trang bạn yêu cầu không tồn tại.']
    });
}

function errorHandler(err, req, res, next) {
    console.error('Server Unhandled Error:', err);
    res.status(500).send(`
        <div style="font-family: sans-serif; text-align: center; padding: 50px;">
            <h2>Đã xảy ra sự cố kỹ thuật!</h2>
            <p>Ban tổ chức đang khắc phục, xin vui lòng thử lại sau giây lát.</p>
            <a href="/" style="display:inline-block; margin-top:20px; padding:10px 20px; background:#e05638; color:#fff; text-decoration:none; border-radius:6px;">Về trang chủ</a>
        </div>
    `);
}

module.exports = {
    notFoundHandler,
    errorHandler
};
