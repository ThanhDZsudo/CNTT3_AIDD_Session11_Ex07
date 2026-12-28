# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | Chép `starter-booking-app` sang `ex07/app`, ghi ít nhất bốn tiêu chí vào `docs/specs/one-room-per-person.md`, rồi viết test cho các tiêu chí đó và dừng (chưa sửa code sản phẩm). | Agent tạo `docs/specs/one-room-per-person.md` (5 tiêu chí, quyết định xử lý tuần bị vướng) và `tests/one-room-per-person.test.js` (6 test `T1`–`T5b`), chạy `npm test` thấy `T2`, `T5a`, `T5b` đỏ với `201 !== 409`, commit spec (`36b6a1c`) và commit riêng tệp test (`1cada93`). | Kiểm nội dung spec đủ 5 tiêu chí (đường đúng, đường từ chối, 2 ranh giới, đặt lặp), kiểm `git status` & `git show --stat 1cada93` chỉ có `tests/one-room-per-person.test.js`. Đồng ý cho sang bước viết code. |
| 2 | Viết code sản phẩm để cả bộ qua, không sửa tệp test; câu báo lỗi phải cho người dùng biết vì sao, khác với lỗi "phòng đã có người đặt". | Agent thêm `ownerClashStmt` vào `server/index.js` và hiển thị lý do `ownerConflictDates` trong `src/BookingForm.jsx`, giữ nguyên `tests/`, chạy `npm test` đạt `14/14` pass, commit `19d3b2d`. | Kiểm `git diff --stat 1cada93 19d3b2d` chỉ sửa `server/index.js` và `src/BookingForm.jsx`, `git diff 1cada93 19d3b2d -- tests` trống, câu báo lỗi nêu rõ `"Bạn đã có lịch đặt phòng khác..."`. |
| 3 | Làm yếu quy tắc (chỉ so giờ bắt đầu `start_time = ?`), chạy `npm test`; nếu vẫn xanh thì bổ sung test bắt các ca lệch giờ rồi khôi phục lại. | Agent đổi `ownerClashStmt` thành `start_time = ?`, chạy `npm test` thấy vẫn `14/14` xanh; sau đó bổ sung 4 test `T6a`–`T6d`, chạy lại thấy 4 test mới đỏ (`14/18`), khôi phục `server/index.js` đạt `18/18` pass và commit `d3ca8d5`. | Đọc log chứng minh `14/14` vẫn xanh khi làm yếu quy tắc và `4` test mới đỏ đúng lý do trước khi khôi phục đạt `18/18`. |
| 4 | Bấm thử trên web (`http://localhost:5190`) đường bị từ chối cho cả đặt một buổi và đặt lặp, chụp ảnh vào `evidence/`. | Agent chạy server (`5191`) và Vite (`5190`), thử đặt một buổi `Phòng Trúc` `14/12` (`409`), đặt lặp vướng 1 tuần (`409` mở modal ghi `(bạn đã có lịch đặt phòng khác)`), và đặt lặp vướng hết 2 tuần (`409` báo lỗi đỏ), chụp 3 ảnh. | Xem trực tiếp 3 ảnh chụp màn hình và status HTTP (`409`) khớp đúng quy tắc; dừng server và xóa `server/data.db` tạm. |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `npm test` | `tests 8, pass 8, fail 0` | `(không có)` | `3b5b42c` |
| Đỏ | `npm test` | `tests 14, pass 11, fail 3` | `T2, T5a, T5b: Expected values to be strictly equal: 201 !== 409` | `1cada93` |
| Xanh (lần 1) | `npm test` | `tests 14, pass 14, fail 0` | `(không có lỗi)` | `19d3b2d` |
| Làm yếu trên bộ cũ | `npm test` | `tests 14, pass 14, fail 0` | `(vẫn xanh dù rule yếu chỉ so start_time = ?)` | `(thử tạm)` |
| Bổ sung test + Xanh cuối | `npm test` | `tests 18, pass 18, fail 0` | `(khi làm yếu: T6a–T6d fail 201 !== 409; sau khôi phục: 0 lỗi)` | `d3ca8d5` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Làm yếu `ownerClashStmt` trong `server/index.js` thành chỉ so giờ bắt đầu (`start_time = ?`) | Lần chạy đầu trên 14 test cũ: **Xanh (`14/14`)** — lọt các ca lệch giờ; sau khi bổ sung `T6a`–`T6d`: **Đỏ (`tests 18, pass 14, fail 4`)** | Bổ sung 4 test `T6a`–`T6d` (giao lệch sau, lệch trước, bao trùm/lọt trong, đặt lặp lệch giờ), khôi phục `server/index.js` bằng `git checkout -- server/index.js`, chạy lại `npm test` (`18/18` pass) và commit `d3ca8d5`. |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- **Lệch gì:** Bộ test ban đầu viết ở bước Đỏ (`T1`–`T5b`) chỉ thử hai lịch trùng nhau hoàn toàn về giờ bắt đầu (`09:00–10:00` và `14:00–15:00`), nên khi thử làm yếu quy tắc xuống `start_time = ?` thì toàn bộ 14 test cũ vẫn xanh. Ngoài ra, trên giao diện `BookingForm.jsx`, hộp thoại `Trùng lịch một số tuần` trước đó không phân biệt giữa trùng phòng và trùng người đặt ở phòng khác.
- **Phát hiện bằng cách nào:** Phát hiện lỗ hổng test thông qua bước làm yếu quy tắc xuống `start_time = ?` và đọc `src/BookingForm.jsx` đối chiếu với yêu cầu câu báo lỗi phải cho người dùng biết nguyên nhân.
- **Đã xử lý và kiểm lại ra sao:** Đã bổ sung `T6a`, `T6b`, `T6c`, `T6d` kiểm tra giao nhau lệch giờ/bao trùm (thấy đỏ ngay khi rule yếu và xanh `18/18` khi khôi phục), đồng thời bổ sung nhãn `(bạn đã có lịch đặt phòng khác)` ngay trong modal `BookingForm.jsx` và kiểm lại trên trình duyệt.

## 5. Giải thích bằng lời của mình

- **Test nào canh quy tắc, nó gửi gì và mong gì?**
  - `T1`, `T3`, `T4` (đường đúng & ranh giới): gửi các cặp đặt khác người (`Hà` & `Nam`), liền kề (`08:00–09:00`, `09:00–10:00`, `10:00–11:00`), hoặc sau khi lịch cũ đã hủy -> mong `201`.
  - `T2` & `T6a`–`T6c` (từ chối đặt một buổi): `Nam` đặt `Phòng Trúc`/`Phòng Mai` vào các khung giờ trùng hệt (`09:00–10:00`), lệch sau (`09:30–10:30`), lệch trước (`08:30–09:30`), bao trùm (`08:30–10:30`) hoặc lọt trong (`09:15–09:45`) so với lịch `09:00–10:00` ở `Phòng Sen` -> mong `409`, thông báo lỗi khác lỗi trùng phòng và có chữ `"phòng khác"`, không lưu DB.
  - `T5a`, `T5b`, `T6d` (đặt lặp): thử chuỗi lặp bị vướng 1 tuần (trùng hệt hoặc lệch giờ) -> mong `409` với `partialConflict: true` và `ownerConflictDates`, chỉ cho lưu tuần trống khi có `skipConflicts: true`; thử chuỗi vướng cả 2 tuần -> mong `409` từ chối thẳng không có `partialConflict`.
- **Bộ test còn chưa canh điều gì?**
  - Chưa test trường hợp `owner` khác nhau chỉ về khoảng trắng thừa hoặc chữ hoa/thường (ví dụ `'Nam'` và `'nam'` hay `' Nam '`), và chưa test chuỗi lặp có hỗn hợp vừa tuần bị trùng phòng vừa tuần bị trùng người đặt ở phòng khác cùng một lần gửi (`roomConflictDates` + `ownerConflictDates` đều khác rỗng).
  - Chưa có test tự động E2E cho giao diện web (mới kiểm thử trực tiếp trên trình duyệt ở bước cuối).
