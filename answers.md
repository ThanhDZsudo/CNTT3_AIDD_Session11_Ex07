# Trả lời yêu cầu bài toán — S11 Bài 07: Một người giữ hai phòng cùng giờ (`ex07/app`)

## 1. Ghi ít nhất bốn tiêu chí vào `docs/specs/one-room-per-person.md`

Đã viết đầy đủ 5 tiêu chí (có đường đúng, đường từ chối, hai ranh giới và quy tắc cho đặt lặp hằng tuần kèm quyết định xử lý tuần bị vướng) tại [docs/specs/one-room-per-person.md](docs/specs/one-room-per-person.md) (commit `36b6a1c`).

**Tóm tắt quyết định xử lý tuần bị vướng khi đặt lặp:**
- Nếu một phần tuần trong chuỗi bị vướng lịch người đặt ở phòng khác (nhưng vẫn còn tuần hợp lệ), giữ nhất quán với `weekly-booking`: máy chủ trả `409` với `partialConflict: true`, tách rõ `ownerConflictDates` và `roomConflictDates`, chưa lưu buổi nào; trên web, hộp thoại ghi rõ `(bạn đã có lịch đặt phòng khác)` để người dùng chọn `Hủy thao tác` hoặc `Đặt các tuần còn trống`.
- Nếu tất cả các tuần đều bị vướng lịch người đặt ở phòng khác: máy chủ từ chối ngay `409` (không cho đặt tuần trống) với câu báo lỗi riêng: `"Bạn đã có lịch đặt phòng khác trong khung giờ này ở tất cả các tuần được chọn"`.

---

## 2. Viết test rồi dừng — Đọc lý do đỏ & Commit tệp test

Tạo mới [tests/one-room-per-person.test.js](tests/one-room-per-person.test.js) (ban đầu gồm `T1`, `T2`, `T3`, `T4`, `T5a`, `T5b`), chạy `npm test` khi chưa sửa code sản phẩm (`tests 14 | pass 11 | fail 3`):

| Test | Kết quả ở bước Đỏ | Lý do đỏ / Giải thích |
|---|---|---|
| `T1 (tiêu chí 1)`: người khác đặt cùng giờ khác phòng | Qua ngay (`ok 9`) | Hai người khác nhau vốn không bị chặn, đặt được `201`. |
| `T2 (tiêu chí 2)`: cùng người đặt hai phòng cùng giờ | **Đỏ (`not ok 10`)** | `Expected values to be strictly equal: 201 !== 409` — máy chủ chỉ kiểm tra `room_id` nên cho `Nam` đặt luôn `Phòng Trúc` (`201`). |
| `T3 (tiêu chí 3)`: cùng người đặt liền kề | Qua ngay (`ok 11`) | Chưa có kiểm tra trùng theo người nên các ca liền kề qua `201`. |
| `T4 (tiêu chí 4)`: lịch đã hủy không tính | Qua ngay (`ok 12`) | Chưa có kiểm tra trùng theo người nên đặt sau khi hủy qua `201`. |
| `T5a (tiêu chí 5)`: đặt lặp vướng 1 tuần ở phòng khác | **Đỏ (`not ok 13`)** | `Expected values to be strictly equal: 201 !== 409` — đặt lặp qua luôn `201` dù tuần 2 `Nam` đã giữ `Phòng Sen`. |
| `T5b (tiêu chí 5)`: đặt lặp vướng toàn bộ tuần ở phòng khác | **Đỏ (`not ok 14`)** | `Expected values to be strictly equal: 201 !== 409` — đặt lặp qua luôn `201` dù cả 2 tuần `Nam` đã giữ `Phòng Sen`. |

Commit riêng tệp test ở bước Đỏ: `1cada93` (`test: add failing tests for one-room-per-person criteria (RED)`).

---

## 3. Viết code sản phẩm, không sửa test & Câu báo lỗi phân biệt

- Cập nhật [server/index.js](server/index.js): thêm `ownerClashStmt` (`WHERE owner = ? AND date = ? AND status = 'booked' AND start_time < ? AND end_time > ?`) kiểm tra sau `clashStmt` trên cả đặt một buổi và từng tuần đặt lặp.
- Cập nhật [src/BookingForm.jsx](src/BookingForm.jsx): hiển thị rõ lý do `(bạn đã có lịch đặt phòng khác)` cho từng ngày vướng trong hộp thoại đặt lặp.
- **Câu báo lỗi phân biệt rõ với lỗi trùng phòng (`"Phòng đã có người đặt trong giờ này"`):**
  - Đặt một buổi: `"Bạn đã có lịch đặt phòng khác trong khung giờ này"`
  - Đặt lặp vướng tất cả các tuần: `"Bạn đã có lịch đặt phòng khác trong khung giờ này ở tất cả các tuần được chọn"`
  - Đặt lặp vướng một phần: `"Một số tuần bạn đã có lịch đặt phòng khác trong khung giờ này"`
- Kiểm tra `git diff --stat 1cada93 19d3b2d`: chỉ sửa `server/index.js` và `src/BookingForm.jsx` (`34 insertions(+), 5 deletions(-)`), `tests/` không đổi. Kết quả `npm test`: `tests 14 | pass 14 | fail 0` (commit `19d3b2d`).

---

## 4. Làm yếu quy tắc (chỉ so giờ bắt đầu), chạy test & Bổ sung test

- **Bước 1 — Làm yếu quy tắc trong `server/index.js`:** đổi `ownerClashStmt` từ `start_time < ? AND end_time > ?` sang chỉ so giờ bắt đầu `start_time = ?`.
- **Bước 2 — Chạy `npm test` trên bộ test cũ:** kết quả **vẫn xanh toàn bộ (`tests 14 | pass 14 | fail 0`)**! Nguyên nhân là `T2`, `T5a`, `T5b` ban đầu đều dùng cùng mốc `09:00–10:00` hoặc `14:00–15:00` nên không phát hiện được các ca giao nhau lệch giờ.
- **Bước 3 — Bổ sung 4 test vào [tests/one-room-per-person.test.js](tests/one-room-per-person.test.js):**
  - `T6a`: giao nhau lệch giờ bắt đầu về sau (`09:30–10:30` đè `09:00–10:00`) -> `409`
  - `T6b`: giao nhau bắt đầu sớm hơn (`08:30–09:30` đè `09:00–10:00`) -> `409`
  - `T6c`: bao trùm (`08:30–10:30`) và nằm lọt bên trong (`09:15–09:45`) -> `409`
  - `T6d`: đặt lặp vướng lệch giờ (`09:30–10:30` đè `09:00–10:00`) -> `409` với `ownerConflictDates`
- **Bước 4 — Chạy lại trên bản làm yếu & khôi phục:** trên bản chỉ so `start_time = ?`, 4 test mới đều đỏ (`tests 18 | pass 14 | fail 4`); sau khi khôi phục quy tắc đầy đủ `start_time < ? AND end_time > ?`, cả bộ xanh `tests 18 | pass 18 | fail 0` (commit `d3ca8d5`).

---

## 5. Bấm thử trên web (`http://localhost:5190`) đường bị từ chối

| Luồng thử trên web | Dữ liệu nhập | Phản hồi API & Hiển thị trên giao diện | Ảnh chụp màn hình |
|---|---|---|---|
| Đặt một buổi bị từ chối | `Phòng Trúc`, `14/12/2026 · 09:00–10:00` (trùng lịch `Phòng Sen` của `Nam`) | `POST /api/bookings` trả **`409`**, hiện thông báo đỏ: `Bạn đã có lịch đặt phòng khác trong khung giờ này` | [evidence/07-browser-single-rejected.png](evidence/07-browser-single-rejected.png) |
| Đặt lặp vướng 1 tuần (modal) | `Phòng Trúc`, `14/12/2026 · 09:00–10:00`, lặp `3` tuần | `POST /api/bookings` trả **`409`** (`partialConflict: true`), mở hộp thoại ghi rõ `14/12/2026 (bạn đã có lịch đặt phòng khác)` | [evidence/08-browser-weekly-partial-conflict.png](evidence/08-browser-weekly-partial-conflict.png) |
| Đặt lặp vướng toàn bộ các tuần | Sau khi đặt `Chuỗi Sen` (`16/12` & `23/12`), đặt `Phòng Trúc` cùng giờ lặp `2` tuần | `POST /api/bookings` trả **`409`**, hiện thông báo đỏ: `Bạn đã có lịch đặt phòng khác trong khung giờ này ở tất cả các tuần được chọn` | [evidence/09-browser-weekly-all-rejected.png](evidence/09-browser-weekly-all-rejected.png) |
