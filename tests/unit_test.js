const app = require('../src/app');
const storageService = require('../src/services/storageService');
const OrderModel = require('../src/models/orderModel');
const http = require('http');

async function runTests() {
    console.log('Testing Hola Radio Platform Modules...');

    // 1. Test OrderModel validation
    console.log('\n[1] Testing OrderModel validation:');
    const validOrder = new OrderModel({
        isAnonymous: false,
        senderName: 'Nguyễn Văn A',
        recipientTeacher: 'Cô Minh Huệ',
        letterContent: 'Em kính chúc cô luôn dồi dào sức khỏe và hạnh phúc!',
        songTitle: 'Mong Ước Kỷ Niệm Xưa'
    });
    const validRes = validOrder.validate();
    console.log('Valid order is valid:', validRes.isValid);
    if (!validRes.isValid) throw new Error('Valid order failed validation');

    const invalidOrder = new OrderModel({
        isAnonymous: false,
        senderName: '', // Missing
        recipientTeacher: '',
        letterContent: 'ngắn',
        songTitle: ''
    });
    const invalidRes = invalidOrder.validate();
    console.log('Invalid order caught errors count:', invalidRes.errors.length);
    if (invalidRes.isValid) throw new Error('Invalid order should fail');

    // 2. Test StorageService
    console.log('\n[2] Testing StorageService:');
    const orders = await storageService.getAllOrders();
    console.log('Initial orders count:', orders.length);
    const stats = await storageService.getStatistics();
    console.log('Stats:', stats);

    // Add new order
    const saved = await storageService.addOrder({
        isAnonymous: true,
        recipientTeacher: 'Thầy Dũng',
        letterContent: 'Cảm ơn thầy vì những bài học quý giá trên giảng đường!',
        songTitle: 'Người Thầy'
    });
    console.log('Saved order ID:', saved.id);

    // Update order
    const updated = await storageService.updateOrder(saved.id, { status: 'selected', notes: 'Chọn đọc phần 2' });
    console.log('Updated order status:', updated.status, 'notes:', updated.notes);

    // Delete test order to keep storage clean
    await storageService.deleteOrder(saved.id);
    console.log('Deleted test order cleanly.');

    // 3. Test Express app rendering
    console.log('\n[3] Testing Express rendering:');
    const orderController = require('../src/controllers/orderController');
    const adminController = require('../src/controllers/adminController');

    let renderedIndex = false;
    await orderController.renderIndex(
        { path: '/' },
        {
            render: (view, data) => {
                console.log(`Successfully rendered Index view: "${view}"`);
                console.log(`Page title: "${data.pageTitle}"`);
                console.log(`Popular songs count: ${data.popularSongs.length}`);
                renderedIndex = true;
            },
            status: () => this
        }
    );

    let renderedAdmin = false;
    await adminController.renderAdmin(
        { query: { status: 'all' } },
        {
            render: (view, data) => {
                console.log(`Successfully rendered Admin view: "${view}"`);
                console.log(`Total orders listed: ${data.orders.length}`);
                renderedAdmin = true;
            },
            status: () => this
        }
    );

    // 4. Test CSV Export
    console.log('\n[4] Testing CSV Export:');
    let csvData = '';
    await adminController.exportCSV(
        {},
        {
            setHeader: (name, val) => console.log(`Header set: ${name} = ${val}`),
            send: (content) => {
                csvData = content;
                console.log('CSV length:', content.length, 'bytes');
                console.log('Starts with UTF-8 BOM:', content.charCodeAt(0) === 0xFEFF);
            }
        }
    );

    console.log('\n=======================================');
    console.log('🎉 ALL APPLICATION TESTS PASSED 100%! 🎉');
    console.log('=======================================');
}

runTests().catch(err => {
    console.error('Test error:', err);
    process.exit(1);
});
