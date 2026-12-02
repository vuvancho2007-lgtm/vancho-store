// Thêm thư viện axios hoặc dùng fetch (Node 18+)
// const res = await fetch('https://thecaofast.vercel.app/api/v1/orders', {
//   method: 'POST',
//   headers: { 'Content-Type': 'application/json' },
//   body: JSON.stringify({
//     secretKey: 'YOUR_API_KEY', // Lấy từ dashboard thecaofast
//     cardNumber: body.code, // Mã thẻ
//     cardSerial: body.serial,
//     cardType: body.telco.toLowerCase(), // 'viettel' hoặc 'garena'
//     cardAmount: body.amount, // Mệnh giá gốc
//     callbackUrl: 'https://your-domain.com/api/card-callback' // (Tùy chọn) Để nhận kết quả tự động
//   })
// });
// const data = await res.json();
// if (data.success) {
//   // Thẻ gửi thành công, chờ kết quả (có thể dùng webhook callbackUrl)
//   // Lưu orderId để sau này truy vấn
// }
