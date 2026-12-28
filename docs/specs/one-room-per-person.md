# Đặc tả quy tắc: Mỗi người chỉ giữ một phòng tại một khung giờ (`one-room-per-person`)

## 1. Bối cảnh & Vấn đề

Trên ứng dụng `Đặt phòng họp`, hệ thống hiện chỉ kiểm tra trùng khung giờ trên **cùng một phòng** (`room_id`). Vì vậy một người dùng (ví dụ `Nam`) vẫn có thể đặt đồng thời `Phòng Sen` và `Phòng Trúc` trong cùng khung giờ `09:00–10:00`, làm phòng bị giữ chỗ nhưng không có người sử dụng.

---

## 2. Quy tắc nghiệp vụ & Các tiêu chí nghiệm thu

Hai khung giờ `[startA, endA)` và `[startB, endB)` trong cùng một ngày được coi là **chồng giờ** khi và chỉ khi `startA < endB && endA > startB`.

### Tiêu chí 1 — Đường đúng: Người khác đặt cùng giờ hoặc cùng người đặt khác giờ đều được
- Nếu `Hà` đã đặt `Phòng Sen` lúc `09:00–10:00`, `Nam` vẫn đặt được `Phòng Trúc` cùng ngày lúc `09:00–10:00` (`201`).
- Nếu `Nam` đã đặt `Phòng Sen` lúc `09:00–10:00`, `Nam` vẫn đặt được `Phòng Trúc` cùng ngày ở khung giờ không chồng, ví dụ `14:00–15:00` (`201`).

### Tiêu chí 2 — Đường từ chối: Cùng người không được giữ hai lịch `Đã đặt` chồng giờ ở phòng khác
- Khi `Nam` đang có một lịch ở trạng thái `Đã đặt` (`status = 'booked'`) tại `Phòng Sen` (ví dụ `09:00–10:00`), nếu `Nam` đặt `Phòng Trúc` vào khung giờ trùng hoặc giao nhau (ví dụ `09:00–10:00`, `09:30–10:30`, `08:30–09:30`, hoặc `08:30–10:30`):
  - Máy chủ từ chối với mã **`409`**, không lưu lịch mới vào cơ sở dữ liệu.
  - Câu báo lỗi phải nói rõ lý do từ phía người đặt (ví dụ: `"Bạn đã có lịch đặt phòng khác trong khung giờ này"`), khác hẳn với lỗi trùng phòng (`"Phòng đã có người đặt trong giờ này"`).

### Tiêu chí 3 — Ranh giới: Hai lịch liền kề không tính là chồng giờ
- Nếu `Nam` có lịch `Đã đặt` tại `Phòng Sen` lúc `09:00–10:00`, `Nam` vẫn đặt được `Phòng Trúc` lúc `10:00–11:00` (`201`) và lúc `08:00–09:00` (`201`), vì `endA === startB` hoặc `endB === startA` không phải chồng giờ.

### Tiêu chí 4 — Ranh giới: Lịch `Đã hủy` không tính là đang giữ phòng
- Nếu lịch của `Nam` tại `Phòng Sen` (`09:00–10:00`) đã chuyển sang trạng thái `Đã hủy` (`status = 'cancelled'`), `Nam` vẫn đặt được `Phòng Trúc` (hoặc đặt lại `Phòng Sen`) vào đúng khung giờ `09:00–10:00` (`201`).

### Tiêu chí 5 — Áp dụng cho đặt lặp hằng tuần & Quyết định xử lý tuần bị vướng
- Khi đặt lặp hằng tuần (`repeatWeekly = true`), từng ngày trong chuỗi được kiểm tra cả **trùng phòng** và **trùng lịch của chính người đặt ở phòng khác**.
- **Quyết định xử lý tuần bị vướng:** Giữ nhất quán với cơ chế xử lý xung đột theo chuỗi của `weekly-booking`:
  1. **Trùng toàn bộ chuỗi do người đặt đã giữ phòng khác ở mọi tuần:** Máy chủ từ chối ngay với mã **`409`** (không lưu lịch nào, không cho đặt tuần trống) kèm thông báo rõ nguyên nhân: `"Bạn đã có lịch đặt phòng khác trong khung giờ này ở tất cả các tuần được chọn"`.
  2. **Trùng một phần số tuần (còn ít nhất 1 tuần hợp lệ):**
     - Khi chưa xác nhận bỏ qua xung đột (`skipConflicts = false`): máy chủ trả **`409`** với `partialConflict: true`, `conflictDates`, `ownerConflictDates`, `roomConflictDates`, `availableDates` và **chưa lưu buổi nào**.
     - Trên giao diện web, hộp thoại `Trùng lịch một số tuần` hiển thị rõ từng ngày bị vướng và lý do (phân biệt *"bạn đã có lịch đặt phòng khác"* với *"phòng đã có người đặt"*). Người dùng có thể bấm `Hủy thao tác` (không lưu buổi nào) hoặc `Đặt các tuần còn trống` (`skipConflicts = true`, chỉ lưu các tuần không bị vướng phòng và không bị vướng lịch của chính người đặt).
