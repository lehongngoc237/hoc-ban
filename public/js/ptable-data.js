// ptable-data.js — dữ liệu 20 nguyên tố đầu, lấy NGUYÊN VĂN từ "Bảng tuần hoàn 20 nguyên tố hóa học" của giáo viên
// (tên IUPAC, tên cũ, khối lượng, phiên âm, cách đọc gợi ý, hóa trị thường gặp, câu "Ứng dụng & Ghi nhớ", màu 5 nhóm).
// Trường thêm cho Học Bàn: vi (tên tiếng Việt quen dùng, để tìm kiếm) · type: 'kl' kim loại · 'pk' phi kim · 'kh' khí hiếm
// (dùng cho gợi ý liên kết) · val: hóa trị dạng số (dùng trong Xưởng phân tử) · color: màu "quả cầu" nguyên tử trong Xưởng.

// Màu 5 nhóm đúng như bản gốc (tham khảo sơ đồ bài giảng Hóa học). Chữ trên ô màu luôn là slate-900.
export const CATS = {
  alkali:           { name: 'Kim loại kiềm',     label: 'Kim loại kiềm (IA)',               bg: '#ff8a93', dot: '#9f1239', ink: '#0f172a' },
  'alkaline-earth': { name: 'Kim loại kiềm thổ', label: 'Kim loại kiềm thổ (IIA)',          bg: '#f3a833', dot: '#78350f', ink: '#0f172a' },
  'metalloid-metal':{ name: 'Nhóm B, Al, Si',    label: 'Nhóm B, Al, Si',                   bg: '#9be564', dot: '#365314', ink: '#0f172a' },
  nonmetal:         { name: 'Phi kim',           label: 'Phi kim (H, C, N, O, F, P, S, Cl)', bg: '#72d5ff', dot: '#0c4a6e', ink: '#0f172a' },
  'noble-gas':      { name: 'Khí hiếm',          label: 'Khí hiếm (VIIIA)',                 bg: '#c87df2', dot: '#581c87', ink: '#0f172a' },
};

export const PT = [
  { s: 'H', z: 1, en: 'Hydrogen', vnOld: 'Hiđrô', vi: 'hydrogen', m: 1, mass: '1', cat: 'nonmetal', catName: 'Phi kim', type: 'pk', p: 1, g: 1, valence: 'I', val: [1], ipa: '/ˈhaɪ.drə.dʒən/', viP: 'HAI-đrơ-dần', color: '#FFFFFF',
    fact: 'Nguyên tố nhẹ nhất và phổ biến nhất vũ trụ, tạo nên nước (H₂O) và nhiên liệu sạch.' },
  { s: 'He', z: 2, en: 'Helium', vnOld: 'Hêli', vi: 'helium', m: 4, mass: '4', cat: 'noble-gas', catName: 'Khí hiếm', type: 'kh', p: 1, g: 8, valence: 'Không', val: [], ipa: '/ˈhiː.li.əm/', viP: 'HI-li-ầm', color: '#D9F5FF',
    fact: 'Khí hiếm nhẹ, không cháy, thường dùng để bơm khinh khí cầu và bóng bay an toàn.' },
  { s: 'Li', z: 3, en: 'Lithium', vnOld: 'Liti', vi: 'lithium', m: 7, mass: '7', cat: 'alkali', catName: 'Kim loại kiềm', type: 'kl', p: 2, g: 1, valence: 'I', val: [1], ipa: '/ˈlɪθ.i.əm/', viP: 'LÍT-thi-ầm', color: '#C8A8F5',
    fact: 'Kim loại nhẹ nhất, được ứng dụng rộng rãi để chế tạo pin sạc cho điện thoại, xe điện.' },
  { s: 'Be', z: 4, en: 'Beryllium', vnOld: 'Beri', vi: 'beryllium', m: 9, mass: '9', cat: 'alkaline-earth', catName: 'Kim loại kiềm thổ', type: 'kl', p: 2, g: 2, valence: 'II', val: [2], ipa: '/bəˈrɪl.i.əm/', viP: 'bờ-RÍL-li-ầm', color: '#A8DCA0',
    fact: 'Kim loại cứng, nhẹ, chịu nhiệt cao, có mặt trong đá quý ngọc lục bảo.' },
  { s: 'B', z: 5, en: 'Boron', vnOld: 'Bo', vi: 'boron', m: 11, mass: '11', cat: 'metalloid-metal', catName: 'Á kim', type: 'pk', p: 2, g: 3, valence: 'III', val: [3], ipa: '/ˈbɔː.rɒn/', viP: 'BO-ron', color: '#F3B48C',
    fact: 'Dùng để sản xuất thủy tinh chịu nhiệt Pyrex trong phòng thí nghiệm và chất tẩy rửa.' },
  { s: 'C', z: 6, en: 'Carbon', vnOld: 'Cacbon', vi: 'carbon', m: 12, mass: '12', cat: 'nonmetal', catName: 'Phi kim', type: 'pk', p: 2, g: 4, valence: 'II, IV', val: [4, 2], ipa: '/ˈkɑː.bən/', viP: 'CA-bần', color: '#3A3F4B',
    fact: 'Nền tảng của sự sống hữu cơ; tồn tại ở dạng ruột bút chì và kim cương.' },
  { s: 'N', z: 7, en: 'Nitrogen', vnOld: 'Nitơ', vi: 'nitrogen', m: 14, mass: '14', cat: 'nonmetal', catName: 'Phi kim', type: 'pk', p: 2, g: 5, valence: 'III, II, IV...', val: [3], ipa: '/ˈnaɪ.trə.dʒən/', viP: 'NAI-trơ-dần', color: '#4C6FE7',
    fact: 'Chiếm khoảng 78% thể tích không khí chúng ta hít thở và giúp cây trồng phát triển xanh tốt.' },
  { s: 'O', z: 8, en: 'Oxygen', vnOld: 'Oxi', vi: 'oxygen', m: 16, mass: '16', cat: 'nonmetal', catName: 'Phi kim', type: 'pk', p: 2, g: 6, valence: 'II', val: [2], ipa: '/ˈɒk.sɪ.dʒən/', viP: 'ÓC-xi-dần', color: '#E5484D',
    fact: 'Chiếm khoảng 21% không khí, duy trì sự hô hấp của sinh vật và sự cháy.' },
  { s: 'F', z: 9, en: 'Fluorine', vnOld: 'Flo', vi: 'fluorine', m: 19, mass: '19', cat: 'nonmetal', catName: 'Phi kim', type: 'pk', p: 2, g: 7, valence: 'I', val: [1], ipa: '/ˈflʊə.riːn/', viP: 'PHơ-LUA-rin', color: '#A6E07E',
    fact: 'Phi kim hoạt động mạnh nhất; hợp chất của nó có trong kem đánh răng giúp ngừa sâu răng.' },
  { s: 'Ne', z: 10, en: 'Neon', vnOld: 'Nêon', vi: 'neon', m: 20, mass: '20', cat: 'noble-gas', catName: 'Khí hiếm', type: 'kh', p: 2, g: 8, valence: 'Không', val: [], ipa: '/ˈniː.ɒn/', viP: 'NI-on', color: '#FFB46B',
    fact: 'Phát ra ánh sáng đỏ cam rực rỡ khi có dòng điện chạy qua, dùng làm đèn hiệu quảng cáo.' },
  { s: 'Na', z: 11, en: 'Sodium', vnOld: 'Natri', vi: 'natri', m: 23, mass: '23', cat: 'alkali', catName: 'Kim loại kiềm', type: 'kl', p: 3, g: 1, valence: 'I', val: [1], ipa: '/ˈsəʊ.di.əm/', viP: 'Sâu-đi-ầm', color: '#A77BF3',
    fact: 'Kim loại mềm có thể cắt bằng dao; kết hợp với Chlorine tạo ra muối ăn (NaCl) hàng ngày.' },
  { s: 'Mg', z: 12, en: 'Magnesium', vnOld: 'Magiê', vi: 'magnesium', m: 24, mass: '24', cat: 'alkaline-earth', catName: 'Kim loại kiềm thổ', type: 'kl', p: 3, g: 2, valence: 'II', val: [2], ipa: '/mæɡˈniː.zi.əm/', viP: 'mác-NI-zi-ầm', color: '#7BC86C',
    fact: 'Cháy với ngọn lửa sáng chói lòa trong pháo hoa và có mặt trong chất diệp lục của lá cây.' },
  { s: 'Al', z: 13, en: 'Aluminium', vnOld: 'Nhôm', vi: 'nhôm', m: 27, mass: '27', cat: 'metalloid-metal', catName: 'Kim loại', type: 'kl', p: 3, g: 3, valence: 'III', val: [3], ipa: '/ˌæl.jəˈmɪn.i.əm/', viP: 'a-lu-MI-ni-ầm', color: '#B6BCC8',
    fact: 'Kim loại nhẹ, dẫn nhiệt tốt, dùng làm vỏ máy bay, xoong nồi, lon nước giải khát và giấy bạc.' },
  { s: 'Si', z: 14, en: 'Silicon', vnOld: 'Silic', vi: 'silicon', m: 28, mass: '28', cat: 'metalloid-metal', catName: 'Á kim', type: 'pk', p: 3, g: 4, valence: 'IV', val: [4], ipa: '/ˈsɪl.ɪ.kən/', viP: 'SI-li-cần', color: '#C9B48A',
    fact: 'Vật liệu bán dẫn quan trọng nhất để chế tạo vi mạch máy tính, điện thoại và tấm pin mặt trời.' },
  { s: 'P', z: 15, en: 'Phosphorus', vnOld: 'Photpho', vi: 'phosphorus', m: 31, mass: '31', cat: 'nonmetal', catName: 'Phi kim', type: 'pk', p: 3, g: 5, valence: 'III, V', val: [3, 5], ipa: '/ˈfɒs.fər.əs/', viP: 'PHÓT-phơ-rợt', color: '#FF8A3D',
    fact: 'Cần thiết cho xương và răng chắc khỏe; dùng ở vỏ bao diêm và sản xuất phân bón nông nghiệp.' },
  { s: 'S', z: 16, en: 'Sulfur', vnOld: 'Lưu huỳnh', vi: 'lưu huỳnh', m: 32, mass: '32', cat: 'nonmetal', catName: 'Phi kim', type: 'pk', p: 3, g: 6, valence: 'II, IV, VI', val: [2, 4, 6], ipa: '/ˈsʌl.fər/', viP: 'SÂU-phờ', color: '#F2C230',
    fact: 'Chất rắn màu vàng chanh, tìm thấy gần núi lửa; dùng để lưu hóa cao su và sản xuất axit.' },
  { s: 'Cl', z: 17, en: 'Chlorine', vnOld: 'Clo', vi: 'chlorine', m: 35.5, mass: '35.5', cat: 'nonmetal', catName: 'Phi kim', type: 'pk', p: 3, g: 7, valence: 'I, III, V, VII', val: [1], ipa: '/ˈklɔː.riːn/', viP: 'CLO-rin', color: '#3CC46E',
    fact: 'Dùng để khử trùng nước sinh hoạt, nước hồ bơi và kết hợp với Sodium tạo muối ăn (NaCl).' },
  { s: 'Ar', z: 18, en: 'Argon', vnOld: 'Acgon', vi: 'argon', m: 40, mass: '40', cat: 'noble-gas', catName: 'Khí hiếm', type: 'kh', p: 3, g: 8, valence: 'Không', val: [], ipa: '/ˈɑː.ɡɒn/', viP: 'A-gon', color: '#9FD8F0',
    fact: 'Khí hiếm phổ biến nhất trong không khí, dùng bơm vào bóng đèn dây tóc để bảo vệ dây tóc.' },
  { s: 'K', z: 19, en: 'Potassium', vnOld: 'Kali', vi: 'kali', m: 39, mass: '39', cat: 'alkali', catName: 'Kim loại kiềm', type: 'kl', p: 4, g: 1, valence: 'I', val: [1], ipa: '/pəˈtæs.i.əm/', viP: 'pờ-TÁT-xi-ầm', color: '#C08BF0',
    fact: 'Khoáng chất thiết yếu có nhiều trong quả chuối, giúp điều hòa nhịp tim và làm phân bón.' },
  { s: 'Ca', z: 20, en: 'Calcium', vnOld: 'Canxi', vi: 'calcium', m: 40, mass: '40', cat: 'alkaline-earth', catName: 'Kim loại kiềm thổ', type: 'kl', p: 4, g: 2, valence: 'II', val: [2], ipa: '/ˈkæl.si.əm/', viP: 'CAN-xi-ầm', color: '#9AD39A',
    fact: 'Thành phần chính cấu tạo nên xương, răng, vỏ sò, đá vôi và phấn viết bảng.' },
];
export const BY = Object.fromEntries(PT.map((e) => [e.s, e]));
export const GROUPS = ['IA', 'IIA', 'IIIA', 'IVA', 'VA', 'VIA', 'VIIA', 'VIIIA'];
export const GROUP_NUM = [1, 2, 13, 14, 15, 16, 17, 18];
export const TYPE_NAME = { kl: 'Kim loại', pk: 'Phi kim', kh: 'Khí hiếm' };
const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
export const roman = (n) => ROMAN[n] ?? String(n);
export const valText = (e) => e.valence; // nguyên văn bản gốc, VD: "III, II, IV..."
const ANION = new Set(['N', 'O', 'F', 'S', 'Cl']); // phi kim hay nhận electron tạo ion âm ở lớp 7
const NOBLE = [[2, 'He'], [10, 'Ne'], [18, 'Ar']];

export function shells(z) { const out = []; let left = z; for (const cap of [2, 8, 8, 18]) { if (left <= 0) break; out.push(Math.min(cap, left)); left -= cap; } return out; }
export const outer = (z) => shells(z).at(-1);
export const fmtMass = (m) => String(m); // như bản gốc: 35.5
const sup = (n, sign) => `^${n > 1 ? n : ''}${sign}`;
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');

// Tìm kiếm: kí hiệu, tên IUPAC, tên tiếng Việt (cả tên cũ), số hiệu
export function matches(e, q) {
  if (!q) return true;
  const n = norm(q.trim());
  return e.s.toLowerCase() === n || String(e.z) === n || [e.en, e.vi, e.vnOld].some((x) => norm(x).includes(n)) || (n.length <= 2 && e.s.toLowerCase().startsWith(n));
}

// Nguyên tố ở dạng dữ liệu cho visuals.js / Xưởng phân tử
export function asElements() {
  return Object.fromEntries(PT.map((e) => [e.s, { name: `${e.en}${norm(e.vi) !== norm(e.en) ? ' (' + e.vi + ')' : ''}`, mass: e.m, z: e.z, valence: e.val.length ? e.val : [0], color: e.color }]));
}

// Gợi ý: nguyên tố này thường tạo liên kết gì?
export function bondInfo(sym) {
  const e = BY[sym]; if (!e) return null;
  const n = outer(e.z);
  if (e.type === 'kh') return { kind: 'none', title: 'Hầu như không tạo liên kết', text: `Lớp ngoài cùng đã có ${n} electron – cấu trúc bền vững của khí hiếm.` };
  if (e.type === 'kl') {
    const noble = [...NOBLE].reverse().find(([zz]) => zz < e.z)?.[1];
    return { kind: 'ion', title: 'Thường tạo liên kết ion', text: `Kim loại có ${n} e lớp ngoài cùng → dễ *nhường ${n} e* thành ion ${sym}${sup(n, '+')} (giống ${noble}). Gặp phi kim như O, Cl → *liên kết ion*.` };
  }
  const need = e.z <= 2 ? 2 - n : 8 - n;
  const noble = NOBLE.find(([zz]) => zz > e.z)?.[1];
  const cov = `Gặp phi kim khác → *dùng chung ${need} cặp e* → *liên kết cộng hóa trị*.`;
  if (ANION.has(sym)) return { kind: 'both', title: 'Ion hoặc cộng hóa trị', text: `Phi kim có ${n} e lớp ngoài cùng, cần thêm ${need} e (để giống ${noble}). Gặp kim loại → *nhận ${need} e* thành ion ${sym}${sup(need, '-')} → *liên kết ion*. ${cov}` };
  return { kind: 'cov', title: 'Thường tạo liên kết cộng hóa trị', text: `Phi kim có ${n} e lớp ngoài cùng, cần thêm ${need} e. ${cov}` };
}

// Gợi ý cho một cặp nguyên tố (bảng trượt, khi khay Xưởng đã có nguyên tố khác)
export function pairType(a, b) {
  const A = BY[a], B = BY[b]; if (!A || !B) return null;
  if (A.type === 'kh' || B.type === 'kh') return 'Khí hiếm hầu như không liên kết';
  if (A.type === 'kl' && B.type === 'kl') return 'Hai kim loại – không tạo hợp chất ion/cộng hóa trị ở lớp 7';
  if (A.type !== B.type) { const nm = A.type === 'pk' ? a : b; return ANION.has(nm) ? 'Kim loại + phi kim → thường là *liên kết ion*' : 'Kim loại + phi kim (ít gặp ở lớp 7)'; }
  return 'Phi kim + phi kim → *liên kết cộng hóa trị*';
}
