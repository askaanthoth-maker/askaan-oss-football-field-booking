const http = require('http');
const { server } = require('../backend/server');

const TEST_PORT = 5095;
const TEST_DATE = '2026-12-16';
const TOTAL_CCU = 100;

function sendCheckAvailabilityRequest(index) {
  return new Promise((resolve) => {
    const startReqTime = Date.now();
    const options = {
      hostname: 'localhost',
      port: TEST_PORT,
      path: `/api/bookings/check-availability?date=${TEST_DATE}`,
      method: 'GET'
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => {
        const latency = Date.now() - startReqTime;
        try {
          const parsed = JSON.parse(body);
          resolve({
            index,
            statusCode: res.statusCode,
            success: parsed.success === true,
            latency,
            dataLength: parsed.data ? parsed.data.length : 0
          });
        } catch (e) {
          resolve({
            index,
            statusCode: res.statusCode,
            success: false,
            latency,
            dataLength: 0
          });
        }
      });
    });

    req.on('error', (err) => {
      resolve({
        index,
        statusCode: 0,
        success: false,
        latency: Date.now() - startReqTime,
        dataLength: 0,
        error: err.message
      });
    });

    req.end();
  });
}

async function runStressTest() {
  console.log('===============================================================');
  console.log('⚡ [TASK-P5-03] KIỂM THỬ TẢI STRESS TESTING (100 CCU CAO ĐIỂM)');
  console.log('===============================================================\n');

  // Khởi chạy server
  await new Promise(resolve => server.listen(TEST_PORT, resolve));
  console.log(`[1] Test HTTP Server đã sẵn sàng tại http://localhost:${TEST_PORT}`);
  console.log(`[2] Đang giả lập ${TOTAL_CCU} thiết bị (Web & Mobile) cùng truy vấn API check-availability...\n`);

  const totalStartTime = Date.now();

  // Bắn đồng thời 100 CCU
  const promises = [];
  for (let i = 1; i <= TOTAL_CCU; i++) {
    promises.push(sendCheckAvailabilityRequest(i));
  }

  const results = await Promise.all(promises);
  const totalDuration = Date.now() - totalStartTime;

  // Tính toán số liệu thống kê
  const successCount = results.filter(r => r.statusCode === 200 && r.success).length;
  const failCount = TOTAL_CCU - successCount;
  const latencies = results.map(r => r.latency);
  const minLatency = Math.min(...latencies);
  const maxLatency = Math.max(...latencies);
  const avgLatency = (latencies.reduce((a, b) => a + b, 0) / latencies.length).toFixed(1);
  const rps = ((TOTAL_CCU / totalDuration) * 1000).toFixed(1);

  console.log('📊 KẾT QUẢ ĐO ĐẠC HIỆU NĂNG (PERFORMANCE METRICS):');
  console.log(` - Tổng số CCU truy vấn:             ${TOTAL_CCU} requests`);
  console.log(` - Số request thành công (HTTP 200):  ${successCount} / ${TOTAL_CCU} (${((successCount / TOTAL_CCU) * 100).toFixed(0)}%)`);
  console.log(` - Số request thất bại:              ${failCount}`);
  console.log(` - Tổng thời gian xử lý 100 CCU:     ${totalDuration} ms`);
  console.log(` - Tốc độ thông lượng (Throughput):  ${rps} requests/giây (RPS)`);
  console.log(` - Độ trễ nhanh nhất (Min Latency):  ${minLatency} ms`);
  console.log(` - Độ trễ trung bình (Avg Latency):  ${avgLatency} ms / request`);
  console.log(` - Độ trễ cao nhất (Max Latency):    ${maxLatency} ms`);

  // Đánh giá: 100% thành công và thời gian xử lý trung bình dưới 500ms khi 100 CCU đồng thời
  const isPassed = successCount === TOTAL_CCU && Number(avgLatency) < 500;

  console.log('\n===============================================================');
  if (isPassed) {
    console.log('🎉 [PASS] BÀI KIỂM THỬ TẢI 100 CCU ĐẠT CHUẨN HIỆU NĂNG XUẤT SẮC!');
    console.log('   Nhờ 2 Composite Indexes tối ưu trong Phase 1, hệ thống phản hồi');
    console.log(`   cực nhanh (${avgLatency} ms/req) và chịu tải mượt mà không có lỗi!`);
  } else {
    console.log('❌ [FAIL] Chưa đạt yêu cầu hiệu năng!');
  }
  console.log('===============================================================\n');

  server.close();
  process.exit(isPassed ? 0 : 1);
}

runStressTest().catch(err => {
  console.error('[CRASH] Lỗi stress test:', err);
  process.exit(1);
});
