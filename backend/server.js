// File: backend/server.js (ĐÃ CHỈNH SỬA)

const app = require('./app'); // Import ứng dụng Express từ app.js
const { sequelize } = require('./config/db'); // Chỉ cần import sequelize
require('dotenv').config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        // Always authenticate only. Do NOT run sequelize.sync() here to avoid
        // any automatic creation/modification of database tables. The project
        // expects existing schema and data managed outside of runtime.
        await sequelize.authenticate();
        console.log('✅ Database connection OK - auto-sync disabled.');

        // 2. Khởi động Server sau khi DB sẵn sàng
        app.listen(PORT, () => {
            console.log(`🚀 Server đang chạy trên cổng ${PORT}`);
        });

    } catch (error) {
        console.error('❌ Khởi động Server thất bại:', error.message);
        process.exit(1);
    }
};

startServer();