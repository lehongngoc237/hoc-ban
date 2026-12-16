# Học Bàn: chuẩn bị bài ở nhà cùng Puppy

> **Học trước ở nhà – Lên lớp cùng Bàn.** *Học không khó – Có Puppy lo.*
> (Tên cũ của dự án là "Góc Phân Tử". Thư mục và khóa lưu trữ `goc-phan-tu.*` vẫn giữ nguyên để không mất dữ liệu đã lưu.)

Kho tư liệu tự học **trước khi lên lớp** cho chủ đề *Phân tử – Liên kết hóa học* (KHTN 7, bộ Kết nối tri thức: Bài 5, 6, 7).
Trợ lý là **Puppy**, một chú cún trắng tai nâu đeo khăn xanh biển. Puppy **chỉ gợi ý** để học sinh tự nghĩ, không đưa đáp án.

## 1. Học được gì từ truongnha.com (và trang này khác ở đâu)

| truongnha.com | Học Bàn |
|---|---|
| Ứng dụng một trang, viết bằng JS thuần, chia nhỏ mã, có máy chủ API riêng | Cũng là ứng dụng một trang bằng JS thuần, không cần bước build. Máy chủ Node nhỏ, chỉ dùng thư viện chuẩn và SDK Claude |
| Màu xanh chàm `#203ABA`/`#2F4FD8`, phông Inter | Nền kem ấm, xanh biển `#1769C8` (màu khăn Puppy), cam san hô. Phông Lexend + Nunito |
| Trình chiếu slide toàn màn hình, thanh công cụ có laser và bút vẽ | Bố cục "trang vở": cột các bước bên trái, bảng học ở giữa, hình động có thể bấm vào được |
| Trợ lý "bạn đồng hành" (mặc định là mèo), gợi ý theo nấc "Xem gợi ý tiếp theo" | Puppy (cún) có chế độ AI và chế độ ngoại tuyến. Gợi ý theo bậc thang, có lưới an toàn chặn lộ đáp án |
| Giọng đọc lấy từ máy chủ `/api/ai/tts`, popup "Ngôn ngữ, phụ đề, giọng, tốc độ" | Cũng có popup chọn Ngôn ngữ, Giọng nam/nữ, Tốc độ, Phụ đề. Thêm **bộ lập ngữ điệu kiểu giáo viên** |
| Kho bài nhiều môn, có lớp học và đăng nhập | Chỉ một chủ đề. Đăng nhập không cần mật khẩu, mở đầu bằng cảnh **hòm thư – lá thư** riêng. Có **Sổ chuẩn bị bài** và **Xưởng phân tử** riêng |

## 2. Chạy thử

Cần cài Node.js 18 trở lên.

```bash
cd puppy-phan-tu
```

```bash
npm install
```

```bash
cp .env.example .env
```

Mở tệp `.env` và đặt `ADMIN_PASSWORD`. Có thể điền thêm khóa AI hoặc khóa giọng đọc (xem mục 4).

```bash
npm start
```

Sau đó mở:
- Trang học sinh: http://localhost:8080
- Trang soạn học liệu cho giáo viên: http://localhost:8080/editor.html

Nếu không có khóa nào, trang vẫn chạy đầy đủ. Puppy khi đó dùng các gợi ý do thầy cô soạn sẵn, còn giọng đọc lấy từ trình duyệt.

## 3. Sửa học liệu (không cần biết lập trình)

Vào `editor.html` và nhập mật khẩu giáo viên. Ở đây thầy cô sửa được:
- **Thông tin bài**: mục tiêu và câu hỏi khởi động.
- **Từng bước học**: nội dung, hình minh họa và kịch bản Puppy giảng (tiếng Việt và tiếng Anh). Có nút ▶ Nghe thử.
  - Hình minh họa có sẵn: mô hình phân tử, mô hình lớp electron, hoạt hình liên kết ion và cộng hóa trị, cân quy tắc hóa trị, biểu đồ phần trăm khối lượng.
  - Thầy cô cũng có thể tải ảnh hoặc video lên, dán link YouTube, hoặc nhúng trang Canva, PhET, Google Slides.
- **Câu hỏi**: 4 lựa chọn, đáp án đúng, các gợi ý từ nhẹ đến rõ và lời giải thích.
- **Gợi ý của Puppy**: từ khóa học sinh hay hỏi, kèm các bước gợi ý tương ứng.

Bấm **Lưu lên máy chủ** thì học sinh thấy ngay. Trước mỗi lần lưu, máy chủ tự sao lưu bản cũ vào `data/backups/`.
Muốn xem trước khi lưu thì bấm **Xem trước**. Mọi học liệu nằm trong một tệp duy nhất là `data/content.json`.

### Cách viết kịch bản để Puppy giảng có hồn
| Viết | Puppy sẽ |
|---|---|
| `*từ khóa*` | đọc chậm lại, cao giọng nhẹ, ngắt hơi trước và sau từ đó |
| `\|\|` | dừng lâu, như cô giáo chờ học sinh suy nghĩ |
| câu kết thúc bằng `?` | lên giọng ở cuối câu và dừng lâu hơn |
| câu kết thúc bằng `!` | đọc tươi và nhanh hơn một chút |
| `bằng…` | kéo dài, tạo chút hồi hộp |
| `[[H2O\|hát hai ô]]` | hiện chữ H₂O nhưng đọc theo cách thầy cô ghi |

Công thức như `H2O`, `Fe2O3`, `Na^+` được tự đọc thành "hát hai ô", "ép e hai ô ba", "en a cộng".
Các dấu `×`, `=` và `→` được đọc thành "nhân", "bằng" và "suy ra".

## 4. Giọng Puppy: tự nhiên, có nhấn nhá

Mỗi câu được tách thành nhiều cụm, và mỗi cụm có tốc độ, cao độ và khoảng nghỉ riêng (xem `public/js/speech-text.js`):
- đầu câu đọc chậm rãi; câu kể thì hạ giọng ở cuối; câu hỏi thì lên giọng;
- từ được nhấn đọc chậm và cao hơn;
- dừng sau dấu phẩy, sau câu và sau mỗi đoạn;
- thêm một chút dao động nhỏ để giọng không đều đều như máy.

Có hai bộ máy đọc, nằm trong `public/js/voice.js`:
1. **Giọng thần kinh trên máy chủ (khuyên dùng, tự nhiên nhất).** Điền `AZURE_SPEECH_KEY` và `AZURE_SPEECH_REGION` vào `.env`. Azure có gói miễn phí 0,5 triệu ký tự mỗi tháng.
   - Các giọng: `vi-VN-HoaiMyNeural` (nữ), `vi-VN-NamMinhNeural` (nam), `en-US-JennyNeural` và `en-US-GuyNeural` (dùng phong cách *friendly*).
   - Ngữ điệu ở trên được chuyển thành SSML (`<prosody>`, `<break>`). Âm thanh được lưu đệm trong `data/tts-cache/`, nên mỗi câu chỉ tốn phí một lần.
2. **Giọng của trình duyệt (miễn phí, dùng khi không có khóa).** Puppy tự chọn giọng tốt nhất có trên máy.
   - Trên máy tính, **Microsoft Edge** có sẵn giọng Việt rất tự nhiên (HoaiMy, NamMinh). Chrome có giọng Google Tiếng Việt, nhưng chỉ có giọng nữ.
   - Nếu máy thiếu giọng nam hoặc giọng nữ, Puppy chỉnh cao độ để nghe gần giống, và ghi rõ điều đó trong bảng giọng nói.

## 5. Puppy hỏi gợi mở

- **Có `ANTHROPIC_API_KEY`**: Puppy dùng Claude. Lời dặn cho Puppy nằm trong `server.js`, hàm `puppySystem`. Puppy:
  - không nói đáp án, không chọn A/B/C/D thay học sinh;
  - mỗi lượt chỉ đưa một bước nhỏ, và gợi ý rõ dần theo mức học sinh bí;
  - khi học sinh trả lời đúng thì hỏi lại "vì sao".
- **Lưới an toàn**: nếu câu trả lời của AI lộ đáp án của câu hỏi đang làm, máy chủ yêu cầu AI viết lại thành một câu hỏi gợi mở.
- **Giới hạn số câu hỏi**: mỗi học sinh hỏi tối đa `AI_LIMIT` câu trong 10 phút, để kiểm soát chi phí.
- **Mô hình AI**: mặc định là `claude-opus-5-5`. Muốn rẻ hơn thì đặt `PUPPY_MODEL=claude-haiku-5-5` trong `.env`.
- **Không có khóa**: Puppy dùng bộ gợi ý ngoại tuyến trong `public/js/hint-engine.js`. Bộ này:
  - nhận ra câu kiểu "cho mình đáp án", từ chối nhẹ nhàng rồi đưa gợi ý;
  - kiểm tra câu trả lời của học sinh và yêu cầu giải thích;
  - nhận ra câu hỏi lạc đề.
- Học sinh có thể hỏi bằng giọng nói (micro). Thắc mắc được ghi vào **Sổ chuẩn bị bài** để mang lên lớp.

## 6. Đưa lên mạng

- **Có AI và giọng máy chủ**: dùng bất kỳ dịch vụ nào chạy được Node, ví dụ Render, Railway hoặc một VPS. Lệnh chạy là `npm start`, và nhớ khai báo các biến trong `.env`.
- **Chỉ trang tĩnh** (miễn phí, ví dụ GitHub Pages hoặc Netlify): chạy lệnh dưới đây rồi đăng thư mục `dist/` lên.

```bash
npm run build:static
```

Khi sửa học liệu ở bản tĩnh, dùng nút "Xuất JSON" trong trang soạn, rồi thay tệp `dist/data/content.json` bằng tệp vừa xuất.

## 7. Cấu trúc thư mục
```
server.js              máy chủ: học liệu, tải tệp, Puppy AI, giọng Azure
data/content.json      TOÀN BỘ học liệu (thầy cô sửa qua editor.html)
public/index.html      trang học sinh
public/editor.html     trang soạn học liệu
public/js/app.js       điều hướng, trang chủ, bài học, xưởng phân tử, sổ chuẩn bị
public/js/voice.js     chọn giọng, phát, phụ đề
public/js/speech-text.js  lập ngữ điệu, đọc công thức, sinh SSML
public/js/puppy-mascot.js  linh vật Puppy (SVG, 3 biểu cảm)
public/js/puppy.js     nút trợ lý & khung hỏi đáp
public/js/login.js     màn mở đầu (nhà – hòm thư – lá thư) và đăng nhập · public/js/auth.js tài khoản
public/img/intro/      ảnh của màn mở đầu và logo Học Bàn (cắt từ file thiết kế)
public/fonts/          phông Lato 2.015 (giấy phép SIL OFL 1.1, xem OFL.txt)
public/js/hint-engine.js  bộ gợi ý ngoại tuyến
public/js/visuals.js   hình minh họa động
```

Tiến độ, điểm thử sức và sổ ghi chép được lưu ngay trên máy học sinh (localStorage), nên tài khoản chỉ dùng để biết vở nào là của ai, không cần mật khẩu.

## 8. Bảng tuần hoàn 20 nguyên tố (tích hợp từ công cụ của giáo viên)

Mã gốc lấy từ trang Google Sites "Bảng tuần hoàn 20 nguyên tố hóa học". Mã được chuyển thành các mô-đun của trang, không dùng iframe trỏ ra ngoài.
Màu và phông chữ được đổi theo giao diện của trang. Tailwind, Font Awesome và Tone.js trong bản gốc không còn cần nữa.

- **Trang `#/bang-tuan-hoan`** (mục "Bảng tuần hoàn" trên thanh điều hướng) gồm:
  - ô nguyên tố lớn có chú thích (số hiệu, kí hiệu, tên, khối lượng nguyên tử);
  - phát âm IUPAC bằng giọng Puppy: chuẩn, chậm 0.6× và đánh vần kí hiệu; kèm phiên âm IPA và cách đọc gợi ý tiếng Việt;
  - mẹo ghi nhớ và mô hình Bohr có các lớp electron quay;
  - lọc theo 5 nhóm màu, tìm kiếm, tô màu theo số e lớp ngoài cùng hoặc xu hướng liên kết;
  - nút "Đọc 1 → 20", câu thơ thuộc thứ tự, bảng tra phiên âm nhanh;
  - **Góc trò chơi**: Đố phát âm, Thẻ ghi nhớ, Căn phòng khám phá 14 đồ vật;
  - **Mô phỏng liên kết** kéo-thả: H₂, H₂O, NH₃, CH₄, NaCl, MgO, LiF;
  - **Chia sẻ**: sao chép liên kết và tóm tắt.
- **Nút nổi "Tra cứu BTH"** nằm ngay trên Puppy, chỉ hiện trong Bài 5, 6, 7 và Xưởng phân tử. Nút mở bảng trượt từ cạnh phải:
  - tra nhanh Kí hiệu, Tên IUPAC, KLNT (amu), số e lớp ngoài cùng, hóa trị thường gặp;
  - gợi ý nguyên tố thường tạo liên kết ion hay cộng hóa trị, và gợi ý theo cặp với nguyên tố đang có trong khay Xưởng;
  - nút "Thêm vào Xưởng phân tử" thêm nguyên tố ngay mà không rời trang.
- Khay Xưởng và các đáp án học sinh đang chọn được lưu trên máy, nên mở bảng tra cứu hay sang trang khác cũng không mất.
- Tệp liên quan: `public/js/ptable-data.js` (dữ liệu, sửa được), `ptable.js`, `ptable-games.js`, `room-scene.js`, `bond-sim.js`, `lab-tray.js`, `modal.js`, `chime.js`.

## 9. Ba vai trò: Học sinh · Giáo viên · Phụ huynh

Góc trên bên phải có bộ chuyển vai trò **🎒 Học sinh | 🍎 Giáo viên | 🏠 Phụ huynh**. Mỗi vai trò nhớ trang đang mở, nên chuyển qua lại không mất chỗ.
Cả ba vai trò dùng chung một kho dữ liệu (`public/js/store.js`). Khi học sinh làm bài hoặc ghi thắc mắc, trang Giáo viên và Phụ huynh cập nhật ngay, kể cả khi mở ở tab trình duyệt khác.

**Học sinh**
- **Sao tích lũy và cấp độ**, từ "Hạt nguyên tử" tới "Ngôi sao Chủ đề 2". Cách tính sao được ghi rõ trên trang Thành tích.
- **Chuỗi ngày học** (🔥) và **huy hiệu**: hoàn thành từng bài, hoàn thành cả chủ đề, chuỗi 3 ngày, Thợ sửa lỗi, Người hay hỏi.
- **Luyện lại câu làm sai** (`#/thanh-tich`): tự gom mọi câu đang sai ở cả 3 bài. Làm đúng thì câu tự rời danh sách và được +3 sao.
- **Sổ chuẩn bị**: mỗi thắc mắc gắn với một Bài và một Bước, rồi tự gửi tới giáo viên. Phản hồi của thầy cô hiện ngay dưới câu hỏi.
  - Ghi được ở cuối mỗi bước học, ở trang Tổng kết, ở trang Sổ chuẩn bị, hoặc bằng nút trong khung chat Puppy.
- **Đăng nhập bằng thẻ**: bấm tên ở góc trên, nhập mã lớp và mã PIN.
- Trang chủ hiện **bài thầy cô giao** kèm hạn nộp.

**Giáo viên** (`#/gv/...`)
- **Lớp học**: lớp mẫu 7A1 có 6 học sinh với dữ liệu mẫu. Xem chỉ số của cả lớp; thêm hoặc xóa học sinh, cấp lại PIN; tạo lớp mới từ danh sách tên.
- **Thẻ đăng nhập**: thẻ dạng lưới gồm họ tên, mã lớp, mã PIN 6 kí tự; bấm **In thẻ**.
- **Giao bài & tiến độ**: chọn Bài 5, 6 hoặc 7 và hạn nộp. Bảng tiến độ từng em có % hoàn thành, điểm thử sức, số câu còn sai, thắc mắc mở và trạng thái (kể cả quá hạn).
- **Sổ chuẩn bị cả lớp**:
  - gom mọi thắc mắc theo Bài và Bước, có thanh tỉ lệ học sinh còn thắc mắc và tỉ lệ học sinh đang làm sai ở bước đó;
  - mục **"Phần nhiều học sinh chưa hiểu nhất"** xếp hạng các bước nên giảng kỹ trên lớp;
  - mỗi câu có nút **✓ Đã giải đáp** và ô **phản hồi nhanh**.
- **Tin nhắn phụ huynh**: đọc và trả lời.

**Phụ huynh** (`#/ph/...`)
- **Báo cáo**: % hoàn thành Chủ đề 2, sao, chuỗi ngày, huy hiệu, điểm từng bài, phần kiến thức cần ôn thêm, thắc mắc của con và phản hồi của thầy cô, bài được giao.
- **Giờ học tập trung**: dùng Page Visibility API (`document.visibilitychange`). Khi chế độ đang bật, mỗi lần chuyển sang tab hoặc ứng dụng khác rồi quay lại sẽ được ghi vào nhật ký (giờ rời, giờ quay lại, thời gian rời, trang đang học). Góc phụ huynh hiện cảnh báo đỏ; học sinh được Puppy nhắc khi quay lại.
- **Nhắn giáo viên**: có sẵn vài câu mẫu để chọn nhanh.

**Lưu ý về dữ liệu:** bản này lưu trong `localStorage` của trình duyệt, đủ để chạy thử 3 vai trò trên cùng một máy. Muốn dùng thật cho cả lớp trên nhiều máy, hãy thay các hàm `read`/`write` trong `store.js` bằng lời gọi API máy chủ cùng cơ sở dữ liệu; giao diện không cần đổi.

## 10. Màn mở đầu "Học Bàn": Puppy, hòm thư và lá thư đăng nhập

Màn mở đầu (`public/js/login.js`, CSS ở khối "MÀN MỞ ĐẦU HỌC BÀN" trong `public/css/style.css`) dựng theo file thiết kế *Hướng dẫn.pdf* (2 trang).

**Tên và logo**
- Tên trang: **HỌC BÀN**, khẩu hiệu "HỌC TRƯỚC Ở NHÀ – LÊN LỚP CÙNG BÀN", hai chữ "HỌC" và "BÀN" có gạch lượn sóng vàng như trang 2 của file.
- Logo: ô vuông xanh `#2347C5` với hình ngôi nhà đội mũ tốt nghiệp (`public/img/intro/logo.png`), dùng cả ở thanh menu, favicon, thẻ in đăng nhập và trang soạn học liệu.
- Màu chính: xanh `#2347C5`, vàng nắng `#F2B226`, nền trắng ngà kẻ dòng. Phông chữ **Lato** (đậm 900 cho tiêu đề), giống file thiết kế.

**Cảnh mở đầu (khoảng 7 giây)**
1. **Trước cửa nhà:** Puppy đứng trước ngôi nhà, vẫy đuôi, vẫy tay, nhún nhảy; bong bóng "Gâu! Có thư cho bạn!" hiện lên.
2. **Hòm thư mở:** cờ vàng hạ xuống, nắp hòm thư bật xuống theo phối cảnh 3D.
3. **Phong bì bay ra:** phong bì xanh navy, miệng dán tem vàng hình dấu chân Puppy, trượt từ hòm thư ra giữa trang và lớn dần. Ngôi nhà mờ đi, Puppy thứ hai xuất hiện ở cột phải.
4. **Mở phong bì:** tem bật ra, nắp phong bì lật mở về phía người xem rồi ngả ra sau (lộ lớp lót sọc xanh bên trong).
5. **Lá thư trượt ra:** lá thư đang gấp đôi trượt lên khỏi túi, mặt sau ghi "Gửi: Bạn nhỏ chăm học", có tem và dấu bưu điện "Học Bàn".
6. **Lá thư mở:** nửa trên lật mở quanh nếp gấp như giấy thật (có đổ bóng, bật nhẹ rồi nằm phẳng). Nếp gấp mờ vẫn còn giữa lá thư.
7. **Trang đăng nhập (giống trang 2 của file):** tờ thư là ô đăng nhập; bên phải là "Chuẩn bị ở nhà, / tự tin trên lớp.", dòng mô tả học liệu, câu vàng "Học không khó – Có Puppy lo", 3 thẻ tính năng và Puppy vẫy chào.

Thêm cho tiện:
- **Bấm vào hòm thư** để mở ngay, không phải chờ.
- Nút **"Bỏ qua ›"** ở góc trên, và nút **"↺ Xem lại cảnh mở thư"** ở dưới.
- Cảnh chỉ chạy **một lần mỗi phiên**. Đăng xuất rồi quay lại thì lá thư đã mở sẵn.
- Máy bật "giảm chuyển động" thì vào thẳng trang đăng nhập.
- Trên điện thoại, lá thư lên trước để đăng nhập ngay, chữ giới thiệu xuống dưới, không bị tràn ngang. Phong bì được nâng lên cho thấy trọn lúc mở, rồi hạ dần về chỗ khi lá thư trượt ra.
- Mọi chuyển động chỉ dùng `transform` và `opacity` nên mượt cả trên điện thoại (đo được 60 khung hình/giây kể cả khi giả lập máy chậm gấp 4 lần).

**Ô đăng nhập trong lá thư** có 3 chế độ, chuyển mượt:
- **Mặc định:** Đăng nhập bằng Google, hoặc nhập email để nhận mã 6 số.
- **Nhập mã:** nhập mã 6 số, chọn vai trò Học sinh / Giáo viên / Phụ huynh.
- **Học sinh: đăng nhập bằng thẻ:** nhập Mã lớp và Mã thẻ (mã PIN thầy cô in ở mục "Thẻ đăng nhập").

Nút **Hướng dẫn ?** mở hướng dẫn nhanh. Nút **⚡ Vào học thử nhanh (Lớp 7A1)** vào ngay bằng vở của học sinh mẫu. Sau khi vào, thanh menu hiện **tên người dùng** và nút **Đăng xuất**.

**Hình ảnh lấy từ chính file thiết kế** (thư mục `public/img/intro/`):
- `house.webp`: ngôi nhà.
- `mailbox-body.webp`, `mailbox-door.webp`, `mailbox-flag.webp`: hòm thư được tách thành 3 lớp (thân, nắp, cờ) để nắp và cờ chuyển động được. Chỗ cờ che trên thân hòm được tô lại bằng màu thân hòm.
- `logo.png`, `favicon.png`: logo.

Phong bì, tem, lá thư và các nút được vẽ bằng SVG/CSS (không dùng ảnh scan), nên sắc nét ở mọi cỡ màn hình và trên màn hình Retina.

**Form đăng nhập:** ô nhập có viền bo, biểu tượng và vòng sáng khi đang gõ; báo lỗi đỏ ngay dưới ô; nút chính xanh đậm; chữ trong ô nhập 16px để iPhone không tự phóng to khi bấm vào.

Puppy là linh vật SVG của trang (mục dưới), không phải ảnh trong file, nên cử động được.

**Phông Lato:** bản Lato 2.015 có đủ dấu tiếng Việt (bản trên Google Fonts thiếu). Tệp được dùng nguyên bản, không chỉnh sửa, theo giấy phép SIL Open Font License 1.1 (`public/fonts/OFL.txt`).

**Lưu ý:** file thiết kế ghi "Số chuẩn bị". Trang dùng **"Sổ chuẩn bị"** cho khớp với tên mục trong trang.

**Chế độ chạy thử:** nút Google và mã email **chưa nối với dịch vụ thật**, và màn hình có ghi rõ điều này.
- Mọi email, mọi mã thẻ đều vào được.
- Mã thẻ khớp với lớp (ví dụ lớp `7A1` cùng mã PIN của em) sẽ mở đúng vở của học sinh đó.

Muốn dùng thật, cần:
- tạo OAuth Client ID trên Google Cloud Console cho nút Google;
- dịch vụ gửi email (SMTP hoặc API) cùng bảng lưu mã 6 số có hạn dùng cho đăng nhập bằng mã;
- kiểm tra mã ở máy chủ, rồi thay các hàm `signIn` / `signOut` trong `auth.js` bằng lời gọi API.

**Linh vật Puppy mới** (`public/js/puppy-mascot.js`) được vẽ lại theo ảnh cún mẫu.
- **Ngoại hình:**
  - mặt tròn, lông trắng xù ở má, mõm, ngực và thân;
  - vệt trắng giữa trán chạy xuống sống mũi;
  - mảng lông vàng nâu (#D9B382 → #C49660) quanh mắt, kéo ra đôi tai cụp;
  - mắt đen long lanh, mũi đen như nút áo;
  - khăn quàng xanh #2347C5 thắt nút.
- **Cách dùng (cùng tham số):**
  - Trong chuỗi HTML: `PuppyMascot({ mood: 'happy' | 'thinking' | 'cheering', size: 120, waving: false })`
  - Thẻ HTML: `<puppy-mascot mood="thinking" size="96"></puppy-mascot>` (đổi thuộc tính `mood` là Puppy đổi biểu cảm ngay)
- **Biểu cảm:**
  - `happy`: cười thân thiện.
  - `thinking`: nghiêng đầu, mắt liếc lên, lông mày nhướng, bong bóng "?". Tự bật khi học sinh mở gợi ý.
  - `cheering`: tai dựng nhẹ, mắt cười cong, sao lấp lánh, đuôi vẫy nhanh. Tự bật khi trả lời đúng.
- **Chuyển động:** nhấp nháy mắt, nhún nhẹ, đuôi vẫy, miệng mấp máy khi đọc, nhún và chớp mắt khi di chuột vào nút trợ lý. Tất cả tắt khi máy bật "giảm chuyển động".
