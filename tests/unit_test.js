const storageService = require('../src/services/storageService');
const performanceStorageService = require('../src/services/performanceStorageService');
const OrderModel = require('../src/models/orderModel');
const PerformanceModel = require('../src/models/performanceModel');
const orderController = require('../src/controllers/orderController');
const adminController = require('../src/controllers/adminController');

async function runTests() {
    console.log('Testing Hola Radio Platform Modules...');

    // 1. Test OrderModel validation
    console.log('\n[1] Testing OrderModel validation:');
    const validOrder = new OrderModel({
        isAnonymous: false,
        senderName: 'Nguyễn Văn A',
        recipientTeacher: 'Phòng 304 KTX B',
        letterContent: 'Chúc mọi người một mùa Giáng Sinh an lành và ấm áp bên nhau!',
        songTitle: 'Last Christmas'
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

    // 2. Test PerformanceModel validation
    console.log('\n[2] Testing PerformanceModel validation:');
    const validPerf = new PerformanceModel({
        performerName: 'Ban nhạc Tầng 3 KTX B',
        performerClass: 'KTX B',
        performerContact: '0987654321',
        songTitle: 'Snowman',
        performanceType: 'acoustic'
    });
    const validPerfRes = validPerf.validate();
    console.log('Valid performance is valid:', validPerfRes.isValid);
    if (!validPerfRes.isValid) throw new Error('Valid performance failed validation');

    const invalidPerf = new PerformanceModel({
        performerName: '',
        performerContact: '',
        songTitle: ''
    });
    const invalidPerfRes = invalidPerf.validate();
    console.log('Invalid performance caught errors count:', invalidPerfRes.errors.length);
    if (invalidPerfRes.isValid) throw new Error('Invalid performance should fail');

    // 3. Test StorageService for Orders
    console.log('\n[3] Testing StorageService (Orders):');
    const orders = await storageService.getAllOrders();
    console.log('Initial orders count:', orders.length);
    const stats = await storageService.getStatistics();
    console.log('Order Stats:', stats.total);

    const savedOrder = await storageService.addOrder({
        isAnonymous: true,
        recipientTeacher: 'Bạn cùng bàn K19',
        letterContent: 'Chúc cậu một mùa Noel thật nhiều niềm vui và qua môn xuất sắc!',
        songTitle: 'Mistletoe'
    });
    console.log('Saved order ID:', savedOrder.id);

    const updatedOrder = await storageService.updateOrder(savedOrder.id, { status: 'selected', notes: 'Chọn đọc phần 2' });
    console.log('Updated order status:', updatedOrder.status);

    await storageService.deleteOrder(savedOrder.id);
    console.log('Deleted test order cleanly.');

    // 4. Test PerformanceStorageService
    console.log('\n[4] Testing PerformanceStorageService:');
    const performances = await performanceStorageService.getAllPerformances();
    console.log('Initial performances count:', performances.length);
    const perfStats = await performanceStorageService.getStatistics();
    console.log('Perf Stats:', perfStats.total);

    const savedPerf = await performanceStorageService.addPerformance({
        performerName: 'Nguyễn Văn Test',
        performerClass: 'P204 KTX B',
        performerContact: '0912345678',
        songTitle: 'All I Want For Christmas Is You',
        performanceType: 'acoustic',
        techRequest: '1 Micro'
    });
    console.log('Saved performance ID:', savedPerf.id);

    const updatedPerf = await performanceStorageService.updatePerformance(savedPerf.id, {
        status: 'approved',
        scheduledTime: '20h15'
    });
    console.log('Updated performance status:', updatedPerf.status, 'scheduledTime:', updatedPerf.scheduledTime);

    await performanceStorageService.deletePerformance(savedPerf.id);
    console.log('Deleted test performance cleanly.');

    // 5. Test combined Order + Optional Performance submission inside submitOrder
    console.log('\n[5] Testing combined Order + Optional Performance submission:');
    let combinedPayload = null;
    await orderController.submitOrder(
        {
            body: {
                isAnonymous: false,
                senderName: 'Trần Văn Test',
                senderClass: 'P205 KTX B',
                senderContact: '0912345678',
                recipientTeacher: 'Phòng 205 KTX B',
                letterContent: 'Chúc cả phòng mùa Giáng Sinh an lành và thi cuối kỳ thật tốt!',
                allowBroadcast: 'true',
                songTitle: 'Snowman',
                wantPerform: 'true',
                perfPerformerContact: '0912345678',
                perfPerformanceType: 'acoustic'
            },
            xhr: true,
            headers: { accept: 'application/json' }
        },
        {
            status: () => ({
                json: (data) => {
                    combinedPayload = data;
                    console.log('Combined submit status success:', data.success, 'orderId:', data.orderId, 'perfId:', data.perfId);
                }
            })
        }
    );
    if (!combinedPayload || !combinedPayload.orderId || !combinedPayload.perfId) {
        throw new Error('Combined Order + Optional Performance submission failed');
    }

    // Verify real stats increment when combined submission is saved
    let liveStats = null;
    await orderController.getStats(
        {},
        {
            set: () => {},
            json: (data) => { liveStats = data; },
            status: () => ({ json: () => {} })
        }
    );
    if (!liveStats || liveStats.orders.total !== stats.total + 1 || liveStats.performances.total !== perfStats.total + 1) {
        throw new Error('Live stats failed to increment on real combined submission');
    }
    console.log('Verified real-time stats increment -> orders:', liveStats.orders.total, 'performances:', liveStats.performances.total);

    await storageService.deleteOrder(combinedPayload.orderId);
    await performanceStorageService.deletePerformance(combinedPayload.perfId);
    console.log('Cleaned up combined test records.');

    // 6. Test Express controllers rendering
    console.log('\n[5] Testing Controller rendering:');
    let renderedIndex = false;
    await orderController.renderIndex(
        { query: { tab: 'order' } },
        {
            render: (view, data) => {
                console.log(`Successfully rendered Index view: "${view}"`);
                console.log(`Page title: "${data.pageTitle}"`);
                console.log(`Popular songs count: ${data.popularSongs.length}`);
                renderedIndex = true;
            },
            status: () => ({ send: () => {} })
        }
    );

    let renderedAdminOrders = false;
    await adminController.renderAdmin(
        { query: { tab: 'orders', status: 'all' } },
        {
            render: (view, data) => {
                console.log(`Successfully rendered Admin orders view: "${view}"`);
                console.log(`Total orders listed: ${data.orders.length}`);
                renderedAdminOrders = true;
            },
            status: () => ({ send: () => {} })
        }
    );

    let renderedAdminPerfs = false;
    await adminController.renderAdmin(
        { query: { tab: 'performances', status: 'all' } },
        {
            render: (view, data) => {
                console.log(`Successfully rendered Admin perfs view: "${view}"`);
                console.log(`Total performances listed: ${data.performances.length}`);
                renderedAdminPerfs = true;
            },
            status: () => ({ send: () => {} })
        }
    );

    // 6. Test CSV Exports
    console.log('\n[6] Testing CSV Exports:');
    let orderCsvData = '';
    await adminController.exportCSV(
        {},
        {
            setHeader: (name, val) => console.log(`Header set: ${name} = ${val}`),
            send: (content) => {
                orderCsvData = content;
                console.log('Orders CSV length:', content.length, 'bytes');
                console.log('Orders CSV UTF-8 BOM:', content.charCodeAt(0) === 0xFEFF);
            }
        }
    );

    let perfCsvData = '';
    await adminController.exportPerformancesCSV(
        {},
        {
            setHeader: (name, val) => console.log(`Header set: ${name} = ${val}`),
            send: (content) => {
                perfCsvData = content;
                console.log('Performances CSV length:', content.length, 'bytes');
                console.log('Performances CSV UTF-8 BOM:', content.charCodeAt(0) === 0xFEFF);
            }
        }
    );

    // 7. Test Admin Auth Middleware & Password 9876
    console.log('\n[7] Testing Admin Auth (Password 9876 & Signed Cookie):');
    const appConfig = require('../src/config/appConfig');
    if (appConfig.adminSecret !== '9876' && !process.env.ADMIN_SECRET) {
        throw new Error(`Expected default adminSecret to be "9876", got "${appConfig.adminSecret}"`);
    }
    const adminAuth = require('../src/middlewares/adminAuth');
    if (!adminAuth.verifyAdminPassword(appConfig.adminSecret)) {
        throw new Error('Expected configured admin password to verify cleanly');
    }
    if (adminAuth.verifyAdminPassword('wrong-pass')) {
        throw new Error('Expected wrong password to fail verification');
    }

    const token = adminAuth.createAdminToken();
    if (!adminAuth.verifyAdminToken(token)) {
        throw new Error('Expected signed admin token to verify cleanly');
    }
    if (adminAuth.verifyAdminToken(token + 'tampered')) {
        throw new Error('Expected tampered token to fail verification');
    }

    let unauthRedirect = null;
    adminAuth.requireAdminAuth(
        { headers: {}, method: 'GET', originalUrl: '/admin?tab=orders', xhr: false },
        {
            redirect: (url) => { unauthRedirect = url; },
            status: () => ({ json: () => {} })
        },
        () => { throw new Error('Unauthenticated request should not pass requireAdminAuth'); }
    );
    if (!unauthRedirect || !unauthRedirect.startsWith('/admin/login')) {
        throw new Error(`Expected unauthenticated request redirect to /admin/login, got ${unauthRedirect}`);
    }

    let passedAuth = false;
    adminAuth.requireAdminAuth(
        { headers: { cookie: `hola_admin_auth=${encodeURIComponent(token)}` }, method: 'GET', originalUrl: '/admin' },
        { redirect: () => { throw new Error('Authenticated request should not redirect'); } },
        () => { passedAuth = true; }
    );
    if (!passedAuth) {
        throw new Error('Expected valid cookie to pass requireAdminAuth');
    }
    console.log('Admin Auth verification & protection passed cleanly.');

    // 8. Test Vietnam Timezone (UTC+7) formatting regardless of server TZ
    console.log('\n[8] Testing formatDateVN timezone (Asia/Ho_Chi_Minh UTC+7):');
    const { formatDateVN } = require('../src/utils/helpers');
    const vnMorning = formatDateVN('2026-12-22T07:36:00.000Z');
    const vnRollover = formatDateVN('2026-12-22T18:15:00.000Z');
    if (vnMorning !== '14:36 - 22/12/2026') {
        throw new Error(`Expected 07:36Z to format as "14:36 - 22/12/2026", got "${vnMorning}"`);
    }
    if (vnRollover !== '01:15 - 23/12/2026') {
        throw new Error(`Expected 18:15Z to format as "01:15 - 23/12/2026", got "${vnRollover}"`);
    }
    console.log('Timezone UTC+7 formatting passed cleanly:', vnMorning, '|', vnRollover);

    // 9. Test JsonCollectionStore (Upstash Redis REST driver + Concurrent File Lock)
    console.log('\n[9] Testing Persistent Store (Upstash Redis REST + Concurrent Lock):');
    const JsonCollectionStore = require('../src/services/jsonCollectionStore');
    const fakeRedisHash = {};
    const mockFetch = async (_url, opts) => {
        const cmd = JSON.parse(opts.body);
        const [op, _key, field, value] = cmd;
        if (op === 'HSET') {
            const isNew = !(field in fakeRedisHash);
            fakeRedisHash[field] = value;
            return { ok: true, json: async () => ({ result: isNew ? 1 : 0 }) };
        }
        if (op === 'HGET') {
            return { ok: true, json: async () => ({ result: fakeRedisHash[field] ?? null }) };
        }
        if (op === 'HGETALL') {
            // Alternate flat array format to test parser robustness
            const flat = [];
            for (const [k, v] of Object.entries(fakeRedisHash)) {
                flat.push(k, v);
            }
            return { ok: true, json: async () => ({ result: flat }) };
        }
        if (op === 'HDEL') {
            const existed = field in fakeRedisHash;
            delete fakeRedisHash[field];
            return { ok: true, json: async () => ({ result: existed ? 1 : 0 }) };
        }
        throw new Error(`Unexpected Redis op: ${op}`);
    };

    const redisStore = new JsonCollectionStore({
        Model: OrderModel,
        redisKey: 'test:orders',
        redisUrl: 'https://example.upstash.io/',
        redisToken: 'test-token',
        fetchImpl: mockFetch
    });
    if (redisStore.driver !== 'upstash-redis') {
        throw new Error(`Expected upstash-redis driver, got ${redisStore.driver}`);
    }

    const r1 = await redisStore.add({
        senderName: 'Bạn A',
        recipientTeacher: 'Phòng 101',
        letterContent: 'Lời chúc số 1 gửi tới phòng 101 nhân dịp Giáng Sinh!',
        songTitle: 'Last Christmas',
        createdAt: '2026-12-22T07:00:00.000Z'
    });
    const r2 = await redisStore.add({
        senderName: 'Bạn B',
        recipientTeacher: 'Phòng 102',
        letterContent: 'Lời chúc số 2 gửi tới phòng 102 nhân dịp Giáng Sinh!',
        songTitle: 'Snowman',
        createdAt: '2026-12-22T07:10:00.000Z'
    });
    const allRedis = await redisStore.getAll();
    if (allRedis.length !== 2 || allRedis[0].id !== r2.id || allRedis[1].id !== r1.id) {
        throw new Error('Expected Redis store getAll to return 2 items sorted newest first');
    }
    const updatedRedis = await redisStore.update(r1.id, (item) => {
        item.status = 'selected';
    });
    if (!updatedRedis || updatedRedis.status !== 'selected') {
        throw new Error('Expected Redis store update to persist status');
    }
    const deletedRedis = await redisStore.delete(r2.id);
    if (!deletedRedis || (await redisStore.getAll()).length !== 1) {
        throw new Error('Expected Redis store delete to remove item cleanly');
    }

    // Concurrent local file adds should preserve all items without clobbering
    const [c1, c2, c3] = await Promise.all([
        storageService.addOrder({ isAnonymous: true, recipientTeacher: 'P1', letterContent: 'Chúc Giáng Sinh an lành số một!', songTitle: 'Snowman' }),
        storageService.addOrder({ isAnonymous: true, recipientTeacher: 'P2', letterContent: 'Chúc Giáng Sinh an lành số hai!', songTitle: 'Snowman' }),
        storageService.addOrder({ isAnonymous: true, recipientTeacher: 'P3', letterContent: 'Chúc Giáng Sinh an lành số ba!', songTitle: 'Snowman' })
    ]);
    const afterConcurrent = await storageService.getAllOrders();
    const preservedAll = [c1.id, c2.id, c3.id].every(id => afterConcurrent.some(o => o.id === id));
    await Promise.all([
        storageService.deleteOrder(c1.id),
        storageService.deleteOrder(c2.id),
        storageService.deleteOrder(c3.id)
    ]);
    if (!preservedAll) {
        throw new Error('Concurrent local file adds lost an order!');
    }
    console.log('Persistent store (Upstash Redis + concurrent local file lock) passed cleanly.');

    // 10. Test JsonCollectionStore (Vercel Private Blob driver)
    console.log('\n[10] Testing Persistent Store (Vercel Private Blob driver):');
    const fakeBlobs = new Map();
    let getCalls = 0;
    const mockBlobClient = {
        put: async (pathname, body, opts) => {
            if (opts.access !== 'private' || !opts.allowOverwrite || opts.addRandomSuffix !== false) {
                throw new Error('Expected private overwrite put options');
            }
            const uploadedAt = new Date().toISOString();
            const etag = `etag-${Date.now()}-${Math.random()}`;
            fakeBlobs.set(pathname, { pathname, body, uploadedAt, etag });
            return { pathname, uploadedAt, etag };
        },
        get: async (pathname, opts) => {
            if (opts.access !== 'private' || opts.useCache !== false) {
                throw new Error('Expected private get with useCache: false');
            }
            getCalls++;
            const entry = fakeBlobs.get(pathname);
            if (!entry) return null;
            return { statusCode: 200, stream: new Response(entry.body).body };
        },
        list: async ({ prefix = '' }) => {
            const blobs = [];
            for (const entry of fakeBlobs.values()) {
                if (entry.pathname.startsWith(prefix)) {
                    blobs.push({ pathname: entry.pathname, uploadedAt: entry.uploadedAt, etag: entry.etag });
                }
            }
            return { blobs, hasMore: false };
        },
        del: async (pathname) => {
            fakeBlobs.delete(pathname);
        }
    };

    const blobStore = new JsonCollectionStore({
        Model: OrderModel,
        blobPrefix: 'orders/',
        blobToken: 'vercel_blob_rw_test_token',
        blobClient: mockBlobClient
    });
    if (blobStore.driver !== 'vercel-blob') {
        throw new Error(`Expected vercel-blob driver, got ${blobStore.driver}`);
    }

    const b1 = await blobStore.add({
        senderName: 'Sinh viên Blob 1',
        recipientTeacher: 'KTX B',
        letterContent: 'Lời chúc lưu bền vững trên Vercel Private Blob số 1!',
        songTitle: 'Last Christmas',
        createdAt: '2026-12-22T08:00:00.000Z'
    });
    const b2 = await blobStore.add({
        senderName: 'Sinh viên Blob 2',
        recipientTeacher: 'KTX C',
        letterContent: 'Lời chúc lưu bền vững trên Vercel Private Blob số 2!',
        songTitle: 'Snowman',
        createdAt: '2026-12-22T08:15:00.000Z'
    });
    if (await blobStore.getCount() !== 2) {
        throw new Error('Expected blobStore.getCount() to equal 2 without calling get()');
    }
    if (getCalls !== 0) {
        throw new Error(`Expected 0 blob get() calls for getCount(), got ${getCalls}`);
    }
    const allBlobs = await blobStore.getAll();
    if (allBlobs.length !== 2 || allBlobs[0].id !== b2.id || allBlobs[1].id !== b1.id) {
        throw new Error('Expected blobStore.getAll() to return 2 sorted items');
    }
    const updatedBlob = await blobStore.update(b1.id, (item) => {
        item.status = 'selected';
    });
    if (!updatedBlob || updatedBlob.status !== 'selected') {
        throw new Error('Expected blobStore.update() to persist updated status');
    }
    const deletedBlob = await blobStore.delete(b2.id);
    if (!deletedBlob || (await blobStore.getCount()) !== 1) {
        throw new Error('Expected blobStore.delete() to remove blob cleanly');
    }
    console.log('Vercel Private Blob store passed cleanly.');

    console.log('\n=======================================');
    console.log('🎉 ALL APPLICATION TESTS PASSED 100%! 🎉');
    console.log('=======================================');
}

runTests().catch(err => {
    console.error('Test error:', err);
    process.exit(1);
});