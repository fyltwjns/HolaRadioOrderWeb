const app = require('./app');
const appConfig = require('./config/appConfig');

const server = app.listen(appConfig.port, () => {
    console.log(`===================================================`);
    console.log(`🎶 [Hola Radio • Số 2] Christmas Song Order & Letter Platform`);
    console.log(`🚀 Server is running on: http://localhost:${appConfig.port}`);
    console.log(`📁 Admin & MC Dashboard: http://localhost:${appConfig.port}/admin`);
    console.log(`🎯 Event: ${appConfig.eventTitle}`);
    console.log(`===================================================`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    server.close(() => {
        console.log('HTTP server closed');
    });
});
