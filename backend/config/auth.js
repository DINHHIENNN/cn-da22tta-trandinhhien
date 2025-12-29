// backend/config/auth.js (Ví dụ)

// Đảm bảo bạn đã cài đặt và sử dụng dotenv để load các biến môi trường
// require('dotenv').config(); 

module.exports = {
    // Phải có một giá trị chuỗi hợp lệ ở đây. 
    // KHÔNG ĐƯỢC ĐỂ LÀ undefined hoặc chuỗi rỗng.
    secret: process.env.JWT_SECRET || 'mot-chuoi-bi-mat-mac-dinh-rat-dai-va-phuc-tap',
    tokenExpiresIn: '30m' // Token hết hạn sau 30 phút
};