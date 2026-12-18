# Học Bàn: chuẩn bị bài ở nhà cùng Puppy

> **Học trước ở nhà – Lên lớp cùng Bàn.** *Học không khó – Có Puppy lo.*
> (Tên cũ của dự án là "Góc Phân Tử". Các khóa lưu trữ trên trình duyệt `goc-phan-tu.*` vẫn giữ nguyên để không mất dữ liệu đã lưu.)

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

Cần cài Node.js 18 trở lên. Mã nguồn: https://github.com/lehongngoc237/hoc-ban

```bash
git clone https://github.com/lehongngoc237/hoc-ban.git
```

```bash
cd hoc-ban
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
| `*ý chính*` | lấy một nhịp hơi ngắn ngay trước ý chính, đọc câu đó chậm và rõ hơn một chút; phụ đề in đậm màu vàng |
| `\|\|` | chuyển ý: nghỉ hơi lâu hơn giữa hai câu một chút |
| câu kết thúc bằng `?` | máy đọc tự lên giọng; Puppy chừa thêm khoảng 0,3 giây cho học sinh nghĩ |
| câu kết thúc bằng `!` | đọc tươi và nhanh hơn một chút |
| `bằng…` | kéo dài, tạo chút hồi hộp |
| `[[H2O\|hát hai ô]]` | hiện chữ H₂O nhưng đọc theo cách thầy cô ghi |

Mẹo: mỗi câu chỉ nên có **một** ý chính được nhấn. Nhấn quá nhiều thì không còn gì nổi bật. Câu nên ngắn, như đang nói chuyện với học sinh.

Puppy tự đọc đúng:
- Công thức: `H2O`, `H₂O`, `Fe2O3`, `Na^+`, `Na⁺` → "hát hai ô", "ép e hai ô ba", "en a cộng".
- Tên IUPAC trong câu tiếng Việt: oxygen → "óc xi dần", sodium chloride → "xâu đi ầm cờ lo rai", carbon dioxide → "ca bần đai óc xai"… (giống cách đọc gợi ý ở trang Bảng tuần hoàn).
- Kí hiệu và viết tắt: `×` "nhân", `=` "bằng", `→` "suy ra", `%` "phần trăm", `°C` "độ xê", `amu` "a mu", `HS` "học sinh", `KHTN` "khoa học tự nhiên"; "Gợi ý 1/3" đọc là "Gợi ý 1".
- Ngoặc đơn và gạch nối được đọc thành nhịp ngắt nhẹ. Emoji không bị đọc ra thành chữ.

## 4. Giọng Puppy: liền mạch, mềm, nhấn ý chính như giáo viên

Cách đọc được thiết kế theo nghiên cứu về giọng giảng và ngữ âm tiếng Việt (xem `public/js/speech-text.js`):
1. **Mỗi câu đọc một lượt, không cắt vụn.** Trình duyệt cần 0,2–0,6 giây để "khởi động" mỗi lượt đọc (nhất là trên iPhone). Bản cũ cắt một câu thành 4–5 mẩu nên giọng bị ngắt quãng lâu. Bản mới để máy đọc tự xử lí dấu phẩy và ngữ điệu trong câu, nên liền mạch. Câu rất ngắn ("Đúng rồi!") được đọc liền với câu sau. Câu quá dài được chia ở dấu phẩy gần giữa (Chrome cắt lời đọc dài quá khoảng 15 giây).
2. **Ngắt nghỉ ngắn, đúng ranh giới nghĩa.** Nghỉ ở cuối câu, khi chuyển ý (`||`) và sau câu hỏi (chờ học sinh nghĩ). Không nghỉ lắt nhắt giữa cụm từ.
3. **Nhấn ý chính bằng nhịp và độ dài, không đẩy cao độ.** Tiếng Việt có thanh điệu: nâng/hạ cao độ nhân tạo làm méo thanh và làm giọng gắt. Puppy dừng một nhịp ngắn trước ý chính (như "…gọi là, *phân tử*") và đọc câu chứa ý chính chậm hơn khoảng 5%.
4. **Chất giọng** (bảng giọng › Chất giọng), cao độ nâng **đều cho cả câu** nên đường nét thanh điệu giữ nguyên:
   - 🐶 **Đáng yêu** (mặc định): cao độ ×1,12, tốc độ 0,9. Giọng trẻ, trong, nói chậm và êm.
   - 🌙 **Nhẹ nhàng**: cao độ ×1,05, tốc độ 0,86. Dịu và chậm hơn nữa.
   - 🙂 **Tự nhiên**: giữ nguyên giọng của máy, tốc độ 0,93.

   Không nâng cao hơn nữa vì giọng của Apple/Google sẽ méo. "Puppy nam" trên máy chỉ có giọng nữ (iPhone) được hạ nhẹ thành giọng trẻ con. Bỏ hẳn rung cao độ ngẫu nhiên.
   Giới hạn: giọng trình duyệt chỉ đổi được cao độ và tốc độ, **không đổi được chất giọng gốc** (iPhone chỉ có giọng Linh). Muốn Puppy có giọng nhân vật thật sự đáng yêu như nhau trên mọi máy, cần tạo sẵn âm thanh bằng giọng AI (Google Chirp 3 HD, ElevenLabs hoặc Vbee) rồi phát file. Tổng lời giảng và gợi ý chỉ khoảng 18.000 kí tự.
5. **Chọn giọng tốt nhất trên máy:** ưu tiên giọng thần kinh (Edge "Online (Natural)") và giọng "Nâng cao/Enhanced" (iPhone, Mac); không bao giờ chọn các giọng "đồ chơi" của Apple (robot, hát, thì thầm).
6. **Phụ đề theo lời:** ý chính in đậm màu vàng; trên trình duyệt báo được vị trí đang đọc, phụ đề sáng dần theo lời.

Có hai bộ máy đọc, nằm trong `public/js/voice.js`:
1. **Giọng thần kinh trên máy chủ (khuyên dùng, tự nhiên nhất).** Điền `AZURE_SPEECH_KEY` và `AZURE_SPEECH_REGION` vào `.env`. Azure có gói miễn phí 0,5 triệu ký tự mỗi tháng.
   - Các giọng: `vi-VN-HoaiMyNeural` (nữ), `vi-VN-NamMinhNeural` (nam), `en-US-JennyNeural` và `en-US-GuyNeural` (dùng phong cách *friendly*).
   - Mỗi câu được chuyển thành SSML: ý chính dùng `<prosody rate>` chậm hơn, không đổi cao độ. Khoảng lặng đầu/cuối được cắt sạch (`mstts:silence` Leading-exact/Tailing-exact = 0) để các câu ghép khít. Câu sau được tải trước trong lúc câu trước đang phát. Âm thanh được lưu đệm trong `data/tts-cache/`, nên mỗi câu chỉ tốn phí một lần.
   - Muốn thật sự tự nhiên và mềm nhất cho tiếng Việt thì nên dùng giọng máy chủ này hoặc trình duyệt Microsoft Edge.
2. **Giọng của trình duyệt (miễn phí, dùng khi không có khóa).** Puppy tự chọn giọng tốt nhất có trên máy.
   - Trên máy tính, **Microsoft Edge** có sẵn giọng Việt rất tự nhiên (HoaiMy, NamMinh). Chrome có giọng Google Tiếng Việt, nhưng chỉ có giọng nữ.
   - iPhone/iPad: vào Cài đặt › Trợ năng › Nội dung được đọc › Giọng nói › Tiếng Việt, tải giọng **Linh (Nâng cao)** để giọng mềm và rõ hơn hẳn.
   - Nếu máy thiếu giọng nam hoặc giọng nữ, Puppy chỉnh cao độ nhẹ để nghe gần giống, và ghi rõ điều đó trong bảng giọng nói.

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
public/js/island-map.js  bản đồ đảo học tập (mở khóa đảo theo tiến độ)
public/js/island-ambient.js  bản đồ "sống": thuyền, khói, thác nước, chim, cá, lấp lánh
public/js/sound.js     nhạc chờ, nhạc nền & âm phản hồi thao tác (không lời, tự tổng hợp bằng Web Audio)
public/sw.js           service worker: mở lại được khi mất mạng
public/css/fonts.css   phông chữ tự lưu trữ (Lexend, Nunito, Patrick Hand)
public/img/map/        ảnh bản đồ đảo, lớp mây mù cho đảo khóa, 2 ảnh thuyền, mặt nạ bảng tên
public/img/intro/      ảnh của màn mở đầu và logo Học Bàn (cắt từ file thiết kế)
public/fonts/          phông Lato 2.015 (giấy phép SIL OFL 1.1, xem OFL.txt)
public/js/hint-engine.js  bộ gợi ý ngoại tuyến
public/js/visuals.js   hình minh họa động
```

Tiến độ, điểm thử sức và sổ ghi chép được lưu ngay trên máy học sinh (localStorage), nên tài khoản chỉ dùng để biết vở nào là của ai, không cần mật khẩu.

## 8. Bảng tuần hoàn 20 nguyên tố (dựng lại đúng công cụ của giáo viên)

Mã gốc lấy từ trang Google Sites "Bảng tuần hoàn 20 nguyên tố hóa học". Mã được chuyển thành các mô-đun của trang, không dùng iframe trỏ ra ngoài. Tailwind, Font Awesome và Tone.js trong bản gốc không còn cần nữa; các biểu tượng được vẽ lại bằng SVG.

**Giữ đúng bản gốc:**
- **Dữ liệu:** `public/js/ptable-data.js` lấy nguyên văn 20 nguyên tố của bản gốc: tên IUPAC, tên cũ, khối lượng (`35.5`), phiên âm IPA, cách đọc gợi ý, hóa trị thường gặp (ví dụ N: "III, II, IV...", Cl: "I, III, V, VII"), câu "Ứng dụng & Ghi nhớ".
- **Màu 5 nhóm như bản gốc:**
  - Phi kim `#72d5ff`
  - Kim loại kiềm `#ff8a93`
  - Kim loại kiềm thổ `#f3a833`
  - Nhóm B, Al, Si `#9be564`
  - Khí hiếm `#c87df2`
- **Bố cục, chữ, cách hoạt động:**
  - Ô nguyên tố lớn có 4 chú thích chỉ đúng vào số hiệu, kí hiệu, tên, khối lượng.
  - Khung "Phiên âm Tiếng Anh" có các nút Phát âm chuẩn (1x), Đọc chậm (0.6x), Đánh vần Ký hiệu.
  - "Ứng dụng & Ghi nhớ" kèm lớp electron và hóa trị.
  - Mô hình Bohr: hạt nhân đỏ, electron xanh, các lớp quay.
  - Lọc màu, tìm kiếm, "Đọc 1 → 20".
  - Lưới có tiêu đề nhóm và chu kỳ màu navy.
  - Mẹo thuộc thứ tự tô ba màu; nút Nguyên tố trước/sau (không tự đọc, như bản gốc).
  - Bảng tra cứu nhanh phiên âm 4 cột.
- **Phát âm:** tên IUPAC được đọc bằng giọng tiếng Anh tự nhiên, không dùng chất giọng "Đáng yêu" của Puppy, với tốc độ như bản gốc (0,9 / chậm 0,55 / đánh vần 0,85).
- **Góc Trò Chơi Hóa Học:**
  - Đố vui nghe nhìn (Điểm số, Chuỗi đúng).
  - Lật thẻ 3D: mặt trước màu nhóm, mặt sau phiên âm.
  - Căn phòng kì diệu 14 đồ vật, hiện trọn căn phòng không bị cắt.
- **Mô phỏng liên kết** kéo-thả H₂, H₂O, NH₃, CH₄, NaCl, MgO, LiF:
  - Hạt nhân đỏ, cặp electron dùng chung, thông báo "Unstable…" / "Stable…".
  - Giải thích và công thức phân tử.
  - Sửa thêm một lỗi của bản gốc: dòng "Lực hút tĩnh điện…" từng đè lên nhãn ion, nay đặt dưới vòng elip.
- **Chia sẻ:** liên kết tới nguyên tố và "Thẻ tóm tắt kiến thức" đúng mẫu bản gốc.

**Hài hòa với Học Bàn:**
- Toàn bộ công cụ nằm trong một khung navy, cùng màu phong bì ở màn mở đầu.
- Nút chính màu xanh Học Bàn `#2347C5`, nút Trò chơi màu vàng Học Bàn `#F2B226`.
- Phông chữ Lexend/Nunito của trang.

**Thêm cho Học Bàn:**
- Nút "Thêm vào Xưởng phân tử" và "Hỏi Puppy".
- Tô màu theo số e lớp ngoài cùng hoặc xu hướng liên kết. Mặc định là màu nhóm của bản gốc.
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
- Logo: ô vuông xanh `#2347C5`; trong đó là ngôi nhà có quyển sách, mũi tên, rồi mũ tốt nghiệp trên bánh răng. Logo được vẽ lại bằng vector (`public/img/logo.svg`) theo file thiết kế, nên viền sắc nét, không nhoè. Logo dùng ở màn mở đầu, thanh menu, biểu tượng tab, thẻ in đăng nhập và trang soạn học liệu. Bản PNG `img/favicon.png` (64), `img/logo-180.png` (iPhone) và `img/logo-512.png` (cài như ứng dụng) được xuất từ chính file SVG.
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

## 11. Bản đồ đảo học tập (Chủ đề 2)

Mục **Bài học** trên thanh menu, nút **"🗺️ Bắt đầu học trên bản đồ"** ở trang chủ, và khu "Chủ đề 2" ở trang chủ đều mở **bản đồ đảo** thay cho ba thẻ bài cũ. Ảnh bản đồ là của giáo viên (`public/img/map/ban-do.webp`, kèm bản 1200 px cho điện thoại).

**Luật mở đảo:**
- **Đảo Bài 5** (đảo Phòng thí nghiệm) mở sẵn.
- **Đảo Bài 6** (đảo Pha lê) chỉ mở khi Bài 5 đạt **100%**. **Đảo Bài 7** (đảo Cân hóa trị) chỉ mở khi Bài 6 đạt 100%.
- 100% nghĩa là đã xem hết các bước, trả lời đúng mọi câu hỏi nhanh và **đúng ít nhất 3/4 câu Thử sức** (cách tính `lessonPct` trong `store.js`).

**Trên bản đồ:**
- Đảo đang khóa bị **mây mù** phủ (ảnh `dao-bai6-khoa.webp`, `dao-bai7-khoa.webp`), có **ổ khóa** trên đồng xu số và nhãn "Hoàn thành Bài … để mở".
- Đảo đang mở có vòng % tiến độ. Đảo đã xong có dấu ✓. **Puppy** đứng ở đảo đang học, kèm câu "Học ở đây nè!".
- Bấm vào đảo, đồng xu số hoặc chip bên dưới bản đồ sẽ hiện **thẻ thông tin**: mục tiêu bài, thời gian, số bước, nút "Vào đảo học / Học tiếp / Ôn lại". Đảo khóa thì thẻ cho biết cần hoàn thành bài nào (kèm % hiện tại) và nút "Tới Bài …". Nhấp đúp vào đảo đang mở để vào học ngay.
- Lần đầu ra bản đồ sau khi một đảo vừa mở: **mây tan dần**, ổ khóa bật ra, có tiếng "ting" và lời chúc "🎉 Đã mở khóa…". Hiệu ứng chỉ chạy một lần cho mỗi học sinh.
- Điện thoại: thẻ thông tin hiện ngay dưới bản đồ.

**Ở trong bài:**
- Nút "← Bản đồ" thay cho "← Trang chủ". Các nút chuyển bài có 🔒 cho bài còn khóa.
- Mở thẳng địa chỉ của bài còn khóa (ví dụ `#/bai/bai6`) sẽ hiện trang **"Bài 6 đang bị khóa"**, kèm thanh tiến độ của bài trước và nút "Học tiếp Bài 5" / "Về bản đồ".
- Trang **Tổng kết** và kết quả **Thử sức** báo đảo tiếp theo đã mở, hoặc còn thiếu bao nhiêu %. Khi chưa đủ 100%, trang Tổng kết liệt kê **từng việc còn thiếu** (kèm đường dẫn tới đúng bước), và tiêu đề đổi theo tiến độ ("Tổng kết Bài 5" → "Sắp xong Bài 5 rồi!" → "Mình đã chuẩn bị xong Bài 5!").

**Vị trí các đảo:** đo theo % kích thước ảnh, gồm đường viền từng đảo và tọa độ đồng xu, khai báo ở đầu `public/js/island-map.js`. Nếu thay ảnh bản đồ khác thì chỉnh các tọa độ này.

**Bản đồ sống** (`public/js/island-ambient.js`): để bản đồ trông sinh động, hút mắt học sinh hơn:
- **3 con thuyền** đi chậm theo dòng nước: một thuyền vòng quanh vùng biển phía nam, một thuyền trong eo biển giữa Đảo 6 và Đảo 7, một thuyền nhỏ quanh hòn đảo dừa gần phòng thí nghiệm. Thuyền tự quay đầu ở khúc ngoặt, nhấp nhô theo sóng, có gợn sóng loang sau đuôi và nhỏ đi khi ở xa. Hai thuyền vẽ sẵn trong ảnh gốc đã được tách ra thành `thuyen-a.webp`, `thuyen-b.webp` và xóa khỏi nền.
- **Khói** trắng bốc nhẹ và bay lệch theo gió từ bình cầu và ống đồng của phòng thí nghiệm (Đảo 5); khói tím từ bình trên tháp đồng hồ (Đảo 7).
- **Thác nước** chảy (2 thác ở Đảo 5, 1 thác ở Đảo 7), vòi phun phân tử nước, bụi nước ở chân thác, vòng sóng lan trên hồ.
- **Bọt khí** sủi trong bình và ống nghiệm; **electron** bay quanh mái vòm và nguyên tử, ion (+)(−) phát sáng ở Đảo 6.
- Mặt biển **lấp lánh** và có gợn sóng nhỏ, **cá** thỉnh thoảng nhảy khỏi mặt nước, **hải âu** bay ngang trời, vệt sáng lướt qua bảng tên, mây mù trên đảo khóa khẽ "thở".
- Đảo đang khóa vẫn có hoạt động nhưng chỉ thấp thoáng sau mây mù; khi mở khóa thì hiện rõ.
- Hiệu ứng chỉ dùng transform/opacity nên chạy trên GPU, và tự tạm dừng khi bản đồ khuất màn hình. Máy bật **"Giảm chuyển động"** thì bản đồ đứng yên (thuyền nằm ở chỗ cũ). Trên điện thoại bớt một số hiệu ứng phụ.
- Muốn đổi đường đi của thuyền hay vị trí khói, thác: sửa các mảng `BOATS`, `SMOKE`, `FALLS`… ở đầu file. Tọa độ tính theo % ảnh bản đồ, giống `island-map.js`.

## 12. Nhạc & âm thanh (đều là nhạc không lời)

Toàn bộ âm thanh do trình duyệt **tự tổng hợp bằng Web Audio** (`public/js/sound.js`). Không có file nhạc nào phải tải, không vướng bản quyền và hoàn toàn **không có lời hát hay giọng nói**.

| Ở đâu | Âm thanh |
|---|---|
| Trang đăng nhập | Nhạc chờ vui tươi **"Lá thư vui"**: giai điệu soạn sẵn ở Đô trưởng, 112 nhịp/phút, gồm kalimba/hộp nhạc, đàn gảy rải hợp âm, bass, chuông glockenspiel, nhịp lắc nhẹ. Màn mở thư cũng có tiếng: nắp hòm thư, phong bì bay "vút", tem bật, giấy sột soạt, chuông khi lá thư mở. |
| Trong trang (cả 3 vai trò) | Nhạc nền nhẹ **"Góc học bài"**: Fa trưởng, 74 nhịp/phút, piano điện êm, nền hợp âm, bass mềm. Giai điệu kalimba tự biến tấu nên không lặp lại nhàm. Âm lượng mặc định nhỏ. |
| Khi bấm & làm bài | Bấm nút: tiếng "tách" gỗ nhỏ. Sang trang: "vút". Chuyển bước bài học: lật giấy. Chọn đáp án: "ting". Mở / đóng: "póp". **Đúng**: chuỗi chuông đi lên. **Sai**: hai nốt êm đi xuống (không dùng còi chói tai). Gợi ý: "ding-dong". Nộp bài: điểm tuyệt đối thì kèn mừng, từ một nửa trở lên thì giai điệu vui, thấp hơn thì hợp âm động viên. Mở khóa đảo, lên cấp: kèn mừng. Đảo còn khóa / chưa chọn đáp án: "cốc cốc" gỗ trầm. Xưởng phân tử: "póp" khi thêm/bớt nguyên tử, chuông khi phân tử vừa cân bằng hóa trị. Mô phỏng liên kết, trò chơi BTH, đăng nhập thành công hay nhập lỗi đều có âm riêng. |

**Điều khiển:**
- Nút **♪** trên thanh công cụ mở bảng **Nhạc & âm thanh**: bật/tắt và chỉnh âm lượng riêng cho *nhạc nền* và *âm thanh khi bấm*, có nút nghe thử. Cài đặt được lưu trên máy (`hoc-ban.sound`).
- Trang đăng nhập có nút **"Bật nhạc / Nhạc: Bật"** ở góc trên. Trên điện thoại đó là nút tròn ♪ ở góc dưới bên trái.
- Trình duyệt chỉ cho phát tiếng **sau lần chạm/bấm/gõ phím đầu tiên**, nên nhạc chờ bắt đầu từ lúc đó. Nút nhạc nhấp nháy để mời bấm.
- Khi **Puppy nói**, nhạc nền tự nhỏ còn khoảng 30%, nói xong thì to lại.
- Ẩn tab thì tạm dừng hẳn. Không có nhạc và không thao tác trong 4 giây thì bộ âm thanh "ngủ" để đỡ tốn pin, bấm gì là thức dậy ngay.

**Muốn sửa nhạc:** giai điệu nhạc chờ nằm ở `MEL_A`, `MEL_B` (mỗi ô là một móc đơn, `null` = ngân tiếp, `0` = nghỉ) và hợp âm ở `CH_A`, `CH_B`. Hợp âm của nhạc nền nằm ở `SITE_PROG`. Âm phản hồi khai báo trong `SFX`. Gắn âm riêng cho một nút bằng `data-sfx="tên"` (ví dụ `data-sfx="confirm"`), hoặc tắt bằng `data-sfx="none"`.

## 13. Cột menu dọc bên trái

Thanh công cụ ngang đã được thay bằng **cột menu dọc bên trái**. Trên máy tính bảng và điện thoại, cột này là **ngăn kéo** mở bằng nút **☰** ở thanh nhỏ phía trên; đóng bằng ✕, chạm ra ngoài hoặc phím Esc.

**Menu của học sinh** gồm 3 mục chính:
1. **Trang chủ**: giữ nguyên như cũ.
2. **Thư viện học liệu số** (bấm để thu gọn/mở; trang tự nhớ lựa chọn):
   - Bài giảng điện tử → bản đồ đảo học tập (`#/ban-do`)
   - Trò chơi luyện tập · *Sắp có*
   - Kho mô hình 3D · *Sắp có*
   - Bảng tuần hoàn 20 nguyên tố hóa học → `#/bang-tuan-hoan`
   - Xưởng ghép phân tử → `#/xuong`
   - Sổ chuẩn bị → `#/so-tay`
3. **Liên hệ** · *Sắp có*

Mục *Sắp có* chưa dẫn đi đâu: bấm vào chỉ kêu "cốc cốc". Khi làm xong trang mới, chỉ cần điền đường dẫn vào mảng `LIBRARY` (hoặc vào mục Liên hệ trong `sideNav`) ở đầu `public/js/app.js`, thay `null` bằng địa chỉ trang, ví dụ `'#/tro-choi'`.

**Phía dưới cột menu:** thẻ ⭐ sao · 🔥 chuỗi ngày (bấm để xem thành tích), nút **Nhạc & âm thanh**, nút **Giọng Puppy**, bộ chuyển vai trò Học sinh / Giáo viên / Phụ huynh, tên tài khoản và nút đăng xuất. Giáo viên và phụ huynh vẫn có menu riêng của mình, trình bày cùng kiểu cột dọc.

## 14. Thử sức, đáp án trộn, Puppy khi chưa có AI, nút nổi

**Thử sức có ngân hàng câu hỏi.**
- Mỗi bài có 10–11 câu trong `quiz` (4 câu gốc của giáo viên và các câu bổ sung). Mỗi lượt, Puppy rút ngẫu nhiên `quizSize` = 4 câu.
- Cần **đúng ít nhất 3/4 câu** thì đảo mới đạt 100%.
- Nộp bài xong, học sinh xem lời giải rồi bấm **"Làm lượt mới (câu hỏi khác)"**. Lượt mới ưu tiên những câu chưa có ở lượt trước, và kết quả tốt nhất được giữ lại.
- **Thầy cô nên đọc lại 18 câu bổ sung** (câu thứ 5 đến 10 của mỗi bài) trong `data/content.json` hoặc trang soạn học liệu. Muốn đổi số câu mỗi lượt thì sửa `quizSize`.

**Thứ tự phương án A–D được trộn.**
- Áp dụng cho cả câu hỏi nhanh lẫn Thử sức.
- Mỗi học sinh có một thứ tự riêng, cố định khi tải lại trang; mỗi lượt Thử sức mới thì trộn lại.
- Đáp án được lưu theo chỉ số gốc, nên chấm điểm và thống kê của giáo viên không thay đổi. Puppy cũng hiểu khi học sinh gõ "chọn B" theo đúng thứ tự đang hiển thị.

**Puppy khi chưa có AI** (chạy trên máy học sinh, không cần mạng) trả lời theo 3 lớp:
1. Gợi ý từng nấc cho câu hỏi đang làm, và không bao giờ nói đáp án.
2. **Câu hỏi khái niệm thường gặp** (mục `faq` trong `data/content.json`, 12 chủ đề như: vì sao dùng amu mà không dùng gam, nguyên tử khác phân tử thế nào, vì sao nước muối dẫn điện, ion là gì…). Puppy giải thích từng bước rồi hỏi ngược lại học sinh. Thầy cô thêm câu bằng cách bổ sung `keys` (từ khóa, viết không dấu cũng được) và `steps`.
3. Gặp câu "vì sao / là gì" mà Puppy chưa có dữ liệu: Puppy nói thật là **chưa chắc** và gợi ý ghi vào **Sổ chuẩn bị** để hỏi thầy cô, không đoán bừa.

**Máy không có giọng tiếng Việt** (hay gặp ở Chrome trên Windows): Puppy **không** đọc bằng giọng tiếng Anh nữa. Trang hiện phụ đề chạy theo tốc độ đọc và báo một lần "Máy này chưa có giọng tiếng Việt…". Khi có khóa Google TTS, giọng máy chủ sẽ dùng được ở mọi máy.

**Nút nổi (Puppy, Tra cứu BTH) không che nội dung:**
- Máy tính: trang chừa sẵn một cột bên phải cho hai nút này, và nút Tra cứu BTH thu gọn thành ô vuông.
- Máy tính bảng và điện thoại: cuộn xuống thì hai nút lánh đi, cuộn lên thì hiện lại. Trên điện thoại, nút BTH chỉ còn biểu tượng.
- Lời mời "Bí chỗ nào thì bấm vào Puppy nhé!" chỉ hiện một lần mỗi phiên học.

**Điện thoại:**
- Trang chủ đưa tiêu đề và nút "Bắt đầu học" lên đầu; Puppy nhỏ gọn bên dưới.
- Bản đồ đảo to gần gấp đôi, vuốt ngang để xem, tự cuộn tới đảo đang học, và có lời nhắc "↔ Vuốt để xem cả bản đồ".
- Trang đăng nhập: khẩu hiệu xuống dòng để nút "Bỏ qua" không bị cắt.

## 15. Học liệu bổ sung & tối ưu kỹ thuật

**Học liệu (cần thầy cô đọc lại):**
- **Bài 7 thêm bước 5 "Lập công thức khi biết phần trăm khối lượng"**: ví dụ SO2 (khối lượng phân tử 64 amu, S chiếm 50%), có hình phần trăm khối lượng, lời giảng, câu hỏi nhanh (CH4). Ngân hàng Thử sức thêm 1 câu (NO2). Mục tiêu bài 7 bổ sung yêu cầu này.
- **Bài 6, bước "Liên kết cộng hóa trị"**: thêm ví dụ NH3 (3 cặp electron dùng chung) và CH4 (4 cặp).
- **Ví dụ quy tắc hóa trị** ở Bài 7 đổi từ Al2O3 (chất ion) sang **CO2** (chất cộng hóa trị), cho khớp với định nghĩa hóa trị ở bước trước. Câu Thử sức CaO đổi thành **SiO2**.
- **Tên IUPAC thống nhất:** sodium (natri), sulfur (lưu huỳnh), copper (đồng), iron (sắt), aluminium (nhôm). Tên tiếng Việt chỉ ghi trong ngoặc. Lời giảng của Puppy cũng đọc theo tên IUPAC.
- **Tên mục thống nhất với menu:** "Xưởng ghép phân tử", "Bảng Tuần Hoàn 20 Nguyên Tố Hóa Học", "Bài giảng điện tử". Ba dòng ở trang đăng nhập giờ là danh sách tính năng, không còn trông giống nút bấm.

**Tốc độ tải:**
- Phông Lato được cắt chỉ còn chữ Latin và tiếng Việt: 530 KB → 106 KB.
- Lexend, Nunito, Patrick Hand được **tự lưu trữ** (`public/css/fonts.css`, `public/fonts/`), không còn tải từ máy chủ Google. Giấy phép ghi trong `public/fonts/FONTS.txt`.
- Trò chơi BTH (kèm căn phòng khám phá) và mô phỏng liên kết **chỉ tải khi mở**, nên trang đầu nhẹ hơn khoảng 80 KB.
- `npm run build:static` nén JS và CSS bằng esbuild (cần `npm install` để có esbuild; thiếu thì bỏ qua bước nén).

**Khả năng truy cập:**
- Chữ đạt độ tương phản WCAG AA (thêm màu `--coral-ink`, `--mint-ink`; chữ dùng màu của bài được làm đậm).
- Ô nhập có nhãn; các nút có tên đọc được khớp với chữ hiển thị.
- Mình kiểm tra bằng axe-core trên 13 trang: không còn lỗi mức nghiêm trọng.

**Dùng được khi mất mạng:** `public/sw.js` (service worker). Khi có mạng, trang luôn lấy bản mới nhất và lưu một bản sao; khi mất mạng thì mở bản đã lưu (các trang đã từng mở). Puppy AI và giọng máy chủ vẫn cần mạng.

**Ảnh xem trước khi chia sẻ link** (Zalo, Facebook, Messenger): `public/img/og.jpg` (1200×630) cùng các thẻ Open Graph trong `index.html`. Facebook và Zalo cần **đường dẫn đầy đủ**, nên khi đưa lên mạng hãy build bằng lệnh:

```bash
SITE_URL=https://ten-mien-cua-ban npm run build:static
```


## 16. Tài khoản thật, dữ liệu trên máy chủ và quyền riêng tư

Khi chạy bằng `npm start` (Node ≥ 22.13), Học Bàn **lưu dữ liệu trên máy chủ** (tệp SQLite `data/hocban.db`, không cần cài thêm gì) thay cho trình duyệt. Bản xem trước / bản tĩnh không có máy chủ nên vẫn là **bản chạy thử** như cũ (đổi vai trò tự do, dữ liệu trong trình duyệt).

**Đăng nhập theo đúng vai trò** – vai trò gắn với tài khoản, không còn nút chuyển vai trò:

| Ai | Đăng nhập bằng | Thấy được |
|---|---|---|
| Học sinh | Mã lớp + Mã PIN 6 kí tự (thẻ thầy cô in) | Chỉ vở học của mình |
| Giáo viên | Email + mật khẩu | Chỉ các lớp của mình (mã PIN, mã phụ huynh, tiến độ, sổ chuẩn bị, tin nhắn) |
| Phụ huynh | Mã phụ huynh riêng `PH-XXX-XXX` (thẻ phụ huynh) | Chỉ báo cáo của con mình |

Máy chủ kiểm tra quyền ở **từng lệnh** (học sinh gõ địa chỉ trang giáo viên sẽ bị đưa về trang của mình; gọi API giáo viên bị từ chối 403).

**Tạo tài khoản giáo viên:**

```bash
npm run add-teacher -- co.lan@truong.edu.vn "Cô Lan"
```

Lệnh in ra mật khẩu tạm 12 kí tự (hoặc thêm mật khẩu ở cuối lệnh). Chạy lại lệnh với cùng email để đặt lại mật khẩu. Cũng có thể đặt `TEACHER_EMAIL`, `TEACHER_PASSWORD`, `TEACHER_NAME` trong `.env`. Muốn có sẵn lớp mẫu 7A1 để thử: `SEED_DEMO=1`. Giáo viên đổi mật khẩu trong trang **Lớp học → Tài khoản của thầy cô**.

**Bảo mật đã có:**
- Phiên đăng nhập là cookie `HttpOnly`, `SameSite=Lax` (thêm `Secure` khi chạy HTTPS); mã phiên lưu dạng băm. Học sinh/phụ huynh giữ phiên 30 ngày, giáo viên 14 ngày.
- Mật khẩu băm bằng scrypt. Mọi lệnh ghi cần tiêu đề `X-HB` (chống giả mạo yêu cầu từ trang khác).
- Chống dò mã: sai quá nhiều lần (theo IP, theo mã lớp, theo email) thì phải đợi 10 phút.
- Mã PIN và mã phụ huynh **ẩn mặc định** trong trang giáo viên (bấm “Hiện” khi cần). Thẻ bị mất/lộ: bấm **↻** để cấp mã mới – mã cũ hết hiệu lực và máy đang dùng mã cũ bị đăng xuất ngay.
- Trình duyệt không lưu dữ liệu của người khác: bản sao chỉ nằm trong bộ nhớ của tab; service worker không lưu bất kì API cá nhân nào. Đăng xuất thì xóa sạch.
- Học sinh mất mạng vẫn học tiếp được: tiến độ giữ tạm trên máy em và **tự gửi lên máy chủ khi có mạng** (thanh bên hiện “☁ đã lưu” / “⚠ chưa lưu được”). Học trên 2 máy thì máy chủ gộp, không mất bước đã xem hay điểm tốt nhất.

**Quyền riêng tư của trẻ em (Nghị định 13/2023/NĐ-CP):** lần đầu phụ huynh đăng nhập, trang hiện khung **“Quyền riêng tư của con”** nói rõ lưu gì, ai xem được, lưu ở đâu, quyền của phụ huynh; phụ huynh tích xác nhận (thay mặt mình và con) rồi mới bật được Giờ học tập trung. Giáo viên thấy cột **“Phụ huynh: Đã đồng ý / Chưa xác nhận”**. Xóa học sinh khỏi lớp = **xóa hẳn** mọi dữ liệu của em (tiến độ, thắc mắc, tin nhắn, nhật ký). Nhà trường nên đối chiếu nội dung khung đồng ý với quy định hiện hành (Luật Bảo vệ dữ liệu cá nhân 2025) và quy chế của trường.

**Khi đưa lên mạng:**
- Bắt buộc dùng **HTTPS** (đặt sau Nginx/Caddy hoặc dịch vụ có sẵn HTTPS; máy chủ đọc `X-Forwarded-Proto` để bật cookie `Secure`).
- **Sao lưu** `data/hocban.db` thường xuyên (VD mỗi đêm). Tệp này chứa toàn bộ dữ liệu – không đưa lên GitHub (đã có trong `.gitignore`).
- `ACCOUNTS=0` tắt tài khoản (quay về chế độ chạy thử). `DB_FILE` đổi chỗ lưu dữ liệu.

## 17. Đưa lên mạng miễn phí bằng Cloudflare

Trang chính thức: **https://hoc-ban.lehongngoc237.workers.dev/**

Học Bàn chạy được trên **Cloudflare Workers** (gói miễn phí) với cơ sở dữ liệu **D1** (cũng là SQLite). Phần tài khoản dùng chung mã với máy chủ Node (`lib/accounts.js`), chỉ khác lớp nối cơ sở dữ liệu: `lib/sqlite-node.js` (Node) và `cloudflare/worker.js` (Cloudflare).

**Cách chạy:** trang, ảnh, phông, học liệu được Cloudflare phục vụ thẳng từ `dist/`; chỉ các đường dẫn `/api/*` mới chạy Worker. Cấu hình nằm trong `wrangler.jsonc`. Mỗi khi nhánh `main` trên GitHub thay đổi, Cloudflare tự chạy `npm run build:cloudflare` rồi đăng bản mới. Lần đăng đầu tiên, Cloudflare tự tạo cơ sở dữ liệu D1 tên `hocban`, và bảng được tạo ở lần truy cập đầu.

**Tạo tài khoản giáo viên đầu tiên:** vào Cloudflare → **Workers & Pages** → **hoc-ban** → **Settings** → **Variables and Secrets** → **Add**, chọn kiểu **Secret**:

| Tên | Giá trị |
|---|---|
| `TEACHER_EMAIL` | email đăng nhập của thầy cô |
| `TEACHER_PASSWORD` | mật khẩu (ít nhất 8 kí tự) – đổi lại trong trang Lớp học sau khi đăng nhập |
| `TEACHER_NAME` | tên hiển thị, VD: Cô Lan |

Tài khoản được tạo ở lần đầu có người mở trang sau khi lưu. Muốn có lớp mẫu 7A1 để thử: thêm `SEED_DEMO` = `1` (chỉ tạo khi giáo viên chưa có lớp nào).

**Giới hạn gói miễn phí (đủ cho vài lớp):** 100 000 lượt ghi và 5 triệu lượt đọc cơ sở dữ liệu mỗi ngày, cơ sở dữ liệu tối đa 500 MB. D1 cho khôi phục dữ liệu về thời điểm bất kì trong 7 ngày gần nhất (Time Travel).

**Khác với máy chủ Node:** chưa có Puppy AI và trang sửa học liệu online (sửa `data/content.json` trên GitHub là trang tự cập nhật). Giọng đọc Azure dùng được nếu thêm `AZURE_SPEECH_KEY` và `AZURE_SPEECH_REGION` vào Variables and Secrets.

**Thử trên máy trước khi đăng:**

```bash
npm install
```

```bash
npm run cf:dev
```

Đặt tài khoản giáo viên thử trong tệp `.dev.vars` (đã có trong `.gitignore`, không đưa lên GitHub):

```
TEACHER_EMAIL=co.lan@truong.edu.vn
TEACHER_PASSWORD=MatKhauThu123
SEED_DEMO=1
```
