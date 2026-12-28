import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

test('T1 (tiêu chí 1): người khác đặt cùng giờ khác phòng thì được', async () => {
  assert.equal((await app.book({roomId: 1, owner: 'Hà', date: '2099-09-01', startTime: '09:00', endTime: '10:00', title: 'Họp Hà'})).status, 201);
  const res = await app.book({roomId: 2, owner: 'Nam', date: '2099-09-01', startTime: '09:00', endTime: '10:00', title: 'Họp Nam'});
  assert.equal(res.status, 201);
});

test('T2 (tiêu chí 2): cùng người đặt hai phòng cùng khung giờ bị từ chối 409 với thông báo khác lỗi trùng phòng', async () => {
  assert.equal((await app.book({roomId: 1, owner: 'Nam', date: '2099-09-02', startTime: '09:00', endTime: '10:00', title: 'Họp phòng Sen'})).status, 201);
  const res = await app.book({roomId: 2, owner: 'Nam', date: '2099-09-02', startTime: '09:00', endTime: '10:00', title: 'Giữ thêm phòng Trúc'});
  assert.equal(res.status, 409);
  assert.notEqual(res.body.error, 'Phòng đã có người đặt trong giờ này');
  assert.match(res.body.error, /phòng khác/i);
  const saved = (await app.listBookings()).filter((item) => item.title === 'Giữ thêm phòng Trúc');
  assert.equal(saved.length, 0);
});

test('T3 (tiêu chí 3): cùng người đặt hai phòng ở khung giờ liền kề đều được nhận', async () => {
  assert.equal((await app.book({roomId: 1, owner: 'Nam', date: '2099-09-03', startTime: '09:00', endTime: '10:00', title: 'Ca giữa'})).status, 201);
  assert.equal((await app.book({roomId: 2, owner: 'Nam', date: '2099-09-03', startTime: '10:00', endTime: '11:00', title: 'Ca sau liền kề'})).status, 201);
  assert.equal((await app.book({roomId: 3, owner: 'Nam', date: '2099-09-03', startTime: '08:00', endTime: '09:00', title: 'Ca trước liền kề'})).status, 201);
});

test('T4 (tiêu chí 4): lịch đã hủy của cùng người không tính là đang giữ phòng', async () => {
  await app.book({roomId: 1, owner: 'Nam', date: '2099-09-04', startTime: '09:00', endTime: '10:00', title: 'Lịch sẽ hủy'});
  const target = (await app.listBookings()).find((item) => item.title === 'Lịch sẽ hủy');
  assert.equal((await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'})).status, 200);

  const res = await app.book({roomId: 2, owner: 'Nam', date: '2099-09-04', startTime: '09:00', endTime: '10:00', title: 'Đặt phòng khác sau khi hủy'});
  assert.equal(res.status, 201);
});

test('T5a (tiêu chí 5): đặt lặp vướng một tuần do người đặt đã giữ phòng khác báo xung đột, chưa lưu và có thể đặt tuần còn trống', async () => {
  assert.equal((await app.book({roomId: 1, owner: 'Nam', date: '2099-10-12', startTime: '09:00', endTime: '10:00', title: 'Vướng tuần 2 ở Sen'})).status, 201);

  const blocked = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-10-05',
    startTime: '09:00',
    endTime: '10:00',
    title: 'Chuỗi ở Trúc',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(blocked.status, 409);
  assert.equal(blocked.body.partialConflict, true);
  assert.deepEqual(blocked.body.conflictDates, ['2099-10-12']);
  assert.deepEqual(blocked.body.ownerConflictDates, ['2099-10-12']);
  assert.equal((await app.listBookings()).filter((item) => item.title === 'Chuỗi ở Trúc').length, 0);

  const skipped = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-10-05',
    startTime: '09:00',
    endTime: '10:00',
    title: 'Chuỗi ở Trúc',
    repeatWeekly: true,
    weeks: 3,
    skipConflicts: true,
  });
  assert.equal(skipped.status, 201);
  assert.deepEqual(skipped.body.dates, ['2099-10-05', '2099-10-19']);
});

test('T5b (tiêu chí 5): đặt lặp mà tất cả các tuần đều vướng lịch người đặt ở phòng khác bị từ chối 409, không có partialConflict', async () => {
  assert.equal((await app.book({
    roomId: 1,
    owner: 'Nam',
    date: '2099-11-02',
    startTime: '14:00',
    endTime: '15:00',
    title: 'Chuỗi giữ chỗ ở Sen',
    repeatWeekly: true,
    weeks: 2,
  })).status, 201);

  const res = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-11-02',
    startTime: '14:00',
    endTime: '15:00',
    title: 'Chuỗi trùng ở Trúc',
    repeatWeekly: true,
    weeks: 2,
  });
  assert.equal(res.status, 409);
  assert.equal(res.body.partialConflict, undefined);
  assert.match(res.body.error, /phòng khác/i);
  assert.equal((await app.listBookings()).filter((item) => item.title === 'Chuỗi trùng ở Trúc').length, 0);
});

test('T6a (bổ sung): giao nhau lệch giờ bắt đầu về sau (09:30–10:30 đè 09:00–10:00) bị từ chối 409', async () => {
  assert.equal((await app.book({roomId: 1, owner: 'Nam', date: '2099-12-01', startTime: '09:00', endTime: '10:00', title: 'Lịch gốc 6a'})).status, 201);
  const res = await app.book({roomId: 2, owner: 'Nam', date: '2099-12-01', startTime: '09:30', endTime: '10:30', title: 'Lệch sau 6a'});
  assert.equal(res.status, 409);
  assert.match(res.body.error, /phòng khác/i);
});

test('T6b (bổ sung): giao nhau bắt đầu sớm hơn (08:30–09:30 đè 09:00–10:00) bị từ chối 409', async () => {
  assert.equal((await app.book({roomId: 1, owner: 'Nam', date: '2099-12-02', startTime: '09:00', endTime: '10:00', title: 'Lịch gốc 6b'})).status, 201);
  const res = await app.book({roomId: 2, owner: 'Nam', date: '2099-12-02', startTime: '08:30', endTime: '09:30', title: 'Lệch trước 6b'});
  assert.equal(res.status, 409);
  assert.match(res.body.error, /phòng khác/i);
});

test('T6c (bổ sung): khung giờ bao trùm hoặc nằm lọt bên trong (08:30–10:30, 09:15–09:45) bị từ chối 409', async () => {
  assert.equal((await app.book({roomId: 1, owner: 'Nam', date: '2099-12-03', startTime: '09:00', endTime: '10:00', title: 'Lịch gốc 6c'})).status, 201);
  const outer = await app.book({roomId: 2, owner: 'Nam', date: '2099-12-03', startTime: '08:30', endTime: '10:30', title: 'Bao trùm 6c'});
  assert.equal(outer.status, 409);
  const inner = await app.book({roomId: 3, owner: 'Nam', date: '2099-12-03', startTime: '09:15', endTime: '09:45', title: 'Lọt trong 6c'});
  assert.equal(inner.status, 409);
});

test('T6d (bổ sung): đặt lặp hằng tuần vướng lệch giờ (09:30–10:30 đè 09:00–10:00) bị từ chối 409', async () => {
  assert.equal((await app.book({roomId: 1, owner: 'Nam', date: '2099-12-15', startTime: '09:00', endTime: '10:00', title: 'Lịch gốc 6d'})).status, 201);
  const res = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-12-08',
    startTime: '09:30',
    endTime: '10:30',
    title: 'Chuỗi lệch giờ 6d',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(res.status, 409);
  assert.equal(res.body.partialConflict, true);
  assert.deepEqual(res.body.ownerConflictDates, ['2099-12-15']);
});
