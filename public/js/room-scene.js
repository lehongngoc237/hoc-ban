// room-scene.js — "Căn phòng khám phá": cảnh và 14 đồ vật chuyển từ mã nguồn Bảng tuần hoàn 20 nguyên tố của giáo viên.
// (Hình vẽ và màu giữ nguyên như bản gốc; chỉ đổi onclick → data-room để gắn sự kiện.)
export const ROOM_OBJECTS = {
  balloon: { z: 2, title: "Quả bóng bay trên trần nhà", desc: "Quả bóng bay lơ lửng trên trần nhà vì được bơm khí Helium nhẹ hơn không khí và rất an toàn, không gây cháy nổ.", svg: `<svg viewBox="0 0 64 64" class="obj-ico"><ellipse cx="32" cy="26" rx="18" ry="22" fill="#d946ef" stroke="#701a75" stroke-width="2"/><ellipse cx="25" cy="18" rx="4" ry="8" transform="rotate(-20 25 18)" fill="#fff" opacity="0.6"/><polygon points="29,48 35,48 37,52 27,52" fill="#86198f"/><path d="M32,52 Q28,58 34,63" fill="none" stroke="#475569" stroke-width="2"/></svg>` },
  rocket: { z: 1, title: "Mô hình Tên lửa & Nước", desc: "Hydrogen lỏng là nhiên liệu siêu sạch cho tàu vũ trụ và kết hợp với Oxygen tạo thành nước (H₂O).", svg: `<svg viewBox="0 0 64 64" class="obj-ico"><path d="M32,6 C44,20 44,40 42,50 L22,50 C20,40 20,20 32,6 Z" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/><path d="M32,6 C37,14 39,20 39,20 L25,20 C25,20 27,14 32,6 Z" fill="#ef4444"/><polygon points="22,38 12,52 22,48" fill="#ef4444"/><polygon points="42,38 52,52 42,48" fill="#ef4444"/><circle cx="32" cy="32" r="5" fill="#38bdf8" stroke="#1e293b" stroke-width="2"/><path d="M27,50 Q32,64 37,50 Z" fill="#f97316"/></svg>` },
  battery: { z: 3, title: "Viên pin sạc điện thoại", desc: "Bên trong pin điện thoại và máy tính xách tay sử dụng nguyên tố kim loại nhẹ nhất là Lithium để tích trữ điện năng.", svg: `<svg viewBox="0 0 64 64" class="obj-ico"><rect x="18" y="14" width="28" height="42" rx="5" fill="#1e293b" stroke="#475569" stroke-width="2"/><rect x="25" y="8" width="14" height="6" rx="2" fill="#94a3b8"/><rect x="18" y="14" width="28" height="14" rx="4" fill="#f43f5e"/><polygon points="34,26 25,38 32,38 29,50 40,36 33,36" fill="#4ade80"/></svg>` },
  pencil: { z: 6, title: "Ruột bút chì trên bàn học", desc: "Ruột bút chì được làm từ than chì (Graphite) – một dạng thù hình phổ biến của nguyên tố Carbon.", svg: `<svg viewBox="0 0 64 64" class="obj-ico"><g transform="translate(32,32) rotate(-35)"><rect x="-22" y="-6" width="36" height="12" fill="#f59e0b" stroke="#78350f" stroke-width="1.5"/><rect x="-30" y="-6" width="8" height="12" rx="2" fill="#f472b6" stroke="#9d174d" stroke-width="1.5"/><polygon points="14,-6 28,0 14,6" fill="#fde68a" stroke="#78350f" stroke-width="1.5"/><polygon points="22,-2.5 28,0 22,2.5" fill="#1e293b"/></g></svg>` },
  plant: { z: 8, title: "Chậu cây xanh & Không khí", desc: "Cây xanh quang hợp nhả ra khí Oxygen giúp duy trì sự hô hấp của con người và động vật trong phòng.", svg: `<svg viewBox="0 0 64 64" class="obj-ico"><polygon points="20,38 44,38 40,56 24,56" fill="#c2410c" stroke="#7c2d12" stroke-width="2"/><rect x="18" y="34" width="28" height="5" rx="2" fill="#ea580c"/><ellipse cx="32" cy="18" rx="9" ry="14" fill="#16a34a" stroke="#14532d" stroke-width="1.5"/><ellipse cx="20" cy="26" rx="11" ry="7" transform="rotate(-25 20 26)" fill="#22c55e" stroke="#14532d" stroke-width="1.5"/><ellipse cx="44" cy="26" rx="11" ry="7" transform="rotate(25 44 26)" fill="#22c55e" stroke="#14532d" stroke-width="1.5"/></svg>` },
  toothpaste: { z: 9, title: "Tuýp kem đánh răng", desc: "Trong kem đánh răng có chứa hợp chất của Fluorine giúp bảo vệ men răng cứng chắc và ngừa sâu răng.", svg: `<svg viewBox="0 0 64 64" class="obj-ico"><g transform="translate(32,32) rotate(-20)"><polygon points="-22,-9 14,-12 14,12 -22,9" fill="#ffffff" stroke="#0284c7" stroke-width="2"/><rect x="-12" y="-7" width="20" height="14" rx="2" fill="#0ea5e9"/><rect x="-26" y="-9" width="4" height="18" fill="#0284c7"/><rect x="14" y="-5" width="8" height="10" rx="2" fill="#0369a1"/></g></svg>` },
  neon: { z: 10, title: "Biển đèn hiệu phát sáng", desc: "Khi có dòng điện chạy qua ống chứa khí hiếm Neon, đèn sẽ phát ra ánh sáng màu đỏ cam rực rỡ.", svg: `<svg viewBox="0 0 64 64" class="obj-ico"><rect x="6" y="16" width="52" height="32" rx="7" fill="#090d16" stroke="#ec4899" stroke-width="3"/><text x="32" y="37" text-anchor="middle" fill="#fda4af" font-size="14" font-weight="900">NEON</text></svg>` },
  salt: { z: 11, title: "Lọ muối ăn (NaCl)", desc: "Muối ăn hàng ngày được tạo nên từ nguyên tố kim loại Sodium kết hợp với Chlorine.", svg: `<svg viewBox="0 0 64 64" class="obj-ico"><path d="M20,22 L44,22 L47,54 L17,54 Z" fill="#e0f2fe" stroke="#475569" stroke-width="2"/><path d="M18,34 L46,34 L46,53 L18,53 Z" fill="#ffffff"/><path d="M20,22 C20,12 44,12 44,22 Z" fill="#94a3b8" stroke="#475569" stroke-width="2"/></svg>` },
  can: { z: 13, title: "Vỏ lon nước giải khát", desc: "Vỏ lon nước ngọt được chế tạo từ Aluminium vì nhẹ, bền, dễ tái chế và không bị gỉ.", svg: `<svg viewBox="0 0 64 64" class="obj-ico"><rect x="18" y="12" width="28" height="42" rx="5" fill="#dc2626" stroke="#64748b" stroke-width="2"/><ellipse cx="32" cy="12" rx="14" ry="4" fill="#e2e8f0" stroke="#64748b" stroke-width="1.5"/><path d="M18,32 Q32,25 46,32 L46,39 Q32,32 18,39 Z" fill="#ffffff"/></svg>` },
  laptop: { z: 14, title: "Vi mạch máy tính xách tay", desc: "Bộ vi xử lý (Chip) bên trong máy tính và điện thoại được sản xuất từ vật liệu bán dẫn Silicon.", svg: `<svg viewBox="0 0 64 64" class="obj-ico"><rect x="12" y="12" width="40" height="28" rx="3" fill="#1e3a8a" stroke="#475569" stroke-width="2"/><rect x="25" y="19" width="14" height="14" rx="2" fill="#10b981"/><polygon points="6,40 58,40 62,48 2,48" fill="#cbd5e1" stroke="#475569" stroke-width="2"/></svg>` },
  matches: { z: 15, title: "Vỏ hộp diêm an toàn", desc: "Lớp thuốc ở cạnh vỏ bao diêm chứa Phosphorus đỏ giúp que diêm bén lửa nhanh khi quẹt.", svg: `<svg viewBox="0 0 64 64" class="obj-ico"><rect x="10" y="22" width="36" height="26" rx="3" fill="#fde047" stroke="#ca8a04" stroke-width="2"/><rect x="14" y="26" width="24" height="18" fill="#dc2626"/><line x1="42" y1="48" x2="54" y2="16" stroke="#fcd34d" stroke-width="4" stroke-linecap="round"/><circle cx="54" cy="15" r="5" fill="#dc2626"/></svg>` },
  bulb: { z: 18, title: "Bóng đèn chiếu sáng", desc: "Bên trong bóng đèn dây tóc được bơm khí hiếm Argon để ngăn dây tóc nóng sáng bị oxi hóa đứt.", svg: `<svg viewBox="0 0 64 64" class="obj-ico"><circle cx="32" cy="28" r="16" fill="#fef08a" stroke="#ca8a04" stroke-width="2"/><rect x="25" y="42" width="14" height="10" rx="2" fill="#94a3b8" stroke="#475569" stroke-width="1.5"/><path d="M28,42 L28,28 L32,33 L36,28 L36,42" fill="none" stroke="#ea580c" stroke-width="2"/></svg>` },
  banana: { z: 19, title: "Quả chuối chín", desc: "Quả chuối rất giàu nguyên tố Potassium giúp cung cấp năng lượng cho cơ bắp và hệ thần kinh.", svg: `<svg viewBox="0 0 64 64" class="obj-ico"><path d="M14,42 Q32,54 52,24 Q55,18 49,15 Q32,40 16,32 Z" fill="#facc15" stroke="#ca8a04" stroke-width="2"/><rect x="12" y="28" width="6" height="8" rx="2" fill="#65a30d"/></svg>` },
  milk: { z: 20, title: "Ly sữa tươi & Xương", desc: "Sữa giàu nguyên tố Calcium giúp hệ xương và răng của học sinh phát triển chiều cao vững chắc.", svg: `<svg viewBox="0 0 64 64" class="obj-ico"><polygon points="18,12 46,12 42,54 22,54" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/><polygon points="20,24 44,24 41,52 23,52" fill="#ffffff"/></svg>` },
};
export const ROOM_SVG = `<svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" class="room-svg">
                            <defs>
                                <!-- Wall & Floor Gradients -->
                                <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stop-color="#2A5F9E"/>
                                    <stop offset="70%" stop-color="#3B78BF"/>
                                    <stop offset="100%" stop-color="#22528C"/>
                                </linearGradient>
                                <linearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stop-color="#7c4d2b"/>
                                    <stop offset="40%" stop-color="#5e371c"/>
                                    <stop offset="100%" stop-color="#3d220e"/>
                                </linearGradient>
                                <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stop-color="#050b1a"/>
                                    <stop offset="60%" stop-color="#0f2547"/>
                                    <stop offset="100%" stop-color="#1e4976"/>
                                </linearGradient>
                                <radialGradient id="bulbGlow" cx="50%" cy="50%" r="50%">
                                    <stop offset="0%" stop-color="#fef08a" stop-opacity="0.85"/>
                                    <stop offset="45%" stop-color="#fde047" stop-opacity="0.28"/>
                                    <stop offset="100%" stop-color="#fde047" stop-opacity="0"/>
                                </radialGradient>
                                <radialGradient id="balloonGrad" cx="35%" cy="30%" r="65%">
                                    <stop offset="0%" stop-color="#f5d0fe"/>
                                    <stop offset="35%" stop-color="#d946ef"/>
                                    <stop offset="100%" stop-color="#701a75"/>
                                </radialGradient>
                                <linearGradient id="deskTopGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stop-color="#d99b66"/>
                                    <stop offset="100%" stop-color="#b0723e"/>
                                </linearGradient>
                                <linearGradient id="deskBodyGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stop-color="#784721"/>
                                    <stop offset="100%" stop-color="#4f2c11"/>
                                </linearGradient>
                                <linearGradient id="screenGrad" x1="0" y1="0" x2="1" y2="1">
                                    <stop offset="0%" stop-color="#0ea5e9"/>
                                    <stop offset="100%" stop-color="#1e3a8a"/>
                                </linearGradient>
                                <filter id="softShadow" x="-15%" y="-15%" width="130%" height="130%">
                                    <feDropShadow dx="0" dy="6" stdDeviation="5" flood-color="#000000" flood-opacity="0.4"/>
                                </filter>
                                <filter id="neonGlow" x="-30%" y="-30%" width="160%" height="160%">
                                    <feGaussianBlur stdDeviation="4" result="blur"/>
                                    <feMerge>
                                        <feMergeNode in="blur"/>
                                        <feMergeNode in="SourceGraphic"/>
                                    </feMerge>
                                </filter>
                            </defs>

                            <!-- Room Back Wall -->
                            <rect x="0" y="0" width="1000" height="410" fill="url(#wallGrad)"/>
                            <!-- Subtle Wallpaper Stripes -->
                            <g stroke="#ffffff" stroke-opacity="0.03" stroke-width="2">
                                <line x1="100" y1="0" x2="100" y2="410"/><line x1="200" y1="0" x2="200" y2="410"/>
                                <line x1="300" y1="0" x2="300" y2="410"/><line x1="400" y1="0" x2="400" y2="410"/>
                                <line x1="500" y1="0" x2="500" y2="410"/><line x1="600" y1="0" x2="600" y2="410"/>
                                <line x1="700" y1="0" x2="700" y2="410"/><line x1="800" y1="0" x2="800" y2="410"/>
                                <line x1="900" y1="0" x2="900" y2="410"/>
                            </g>
                            <!-- Ceiling Molding -->
                            <rect x="0" y="0" width="1000" height="16" fill="#173F70"/>
                            <rect x="0" y="16" width="1000" height="5" fill="#5C93D1"/>

                            <!-- Wood Parquet Floor & Baseboard -->
                            <rect x="0" y="400" width="1000" height="14" fill="#e2e8f0"/>
                            <rect x="0" y="410" width="1000" height="4" fill="#94a3b8"/>
                            <polygon points="0,414 1000,414 1000,560 0,560" fill="url(#floorGrad)"/>
                            <!-- Floor Perspective Plank Lines -->
                            <g stroke="#2a1608" stroke-width="1.5" opacity="0.45">
                                <line x1="0" y1="445" x2="1000" y2="445"/>
                                <line x1="0" y1="482" x2="1000" y2="482"/>
                                <line x1="0" y1="524" x2="1000" y2="524"/>
                                <line x1="180" y1="414" x2="60" y2="560"/>
                                <line x1="360" y1="414" x2="290" y2="560"/>
                                <line x1="520" y1="414" x2="520" y2="560"/>
                                <line x1="680" y1="414" x2="750" y2="560"/>
                                <line x1="840" y1="414" x2="960" y2="560"/>
                            </g>
                            <!-- Cozy Floor Rug under Desk -->
                            <ellipse cx="520" cy="515" rx="290" ry="34" fill="#1769C8" stroke="#FF8A5B" stroke-width="4" opacity="0.8"/>
                            <ellipse cx="520" cy="515" rx="260" ry="25" fill="#0F4E9C" opacity="0.8"/>

                            <!-- Ambient Light Halo from Ceiling Bulb -->
                            <circle cx="660" cy="95" r="140" fill="url(#bulbGlow)" pointer-events="none"/>

                            <!-- Wall Wooden Shelf (Right Side) -->
                            <g filter="url(#softShadow)">
                                <rect x="745" y="168" width="220" height="12" rx="4" fill="#b46934" stroke="#5c3010" stroke-width="1.5"/>
                                <polygon points="765,180 775,180 765,202" fill="#475569"/>
                                <polygon points="945,180 935,180 945,202" fill="#475569"/>
                            </g>

                            <!-- Realistic Study Desk in Center -->
                            <g filter="url(#softShadow)">
                                <!-- Desk Legs & Side Drawers -->
                                <rect x="275" y="345" width="35" height="155" fill="#43230c"/>
                                <rect x="610" y="345" width="115" height="155" rx="4" fill="url(#deskBodyGrad)" stroke="#3b1d08" stroke-width="2"/>
                                <!-- Drawer Panels & Handles -->
                                <rect x="620" y="358" width="95" height="38" rx="3" fill="#5e3416" stroke="#3b1d08" stroke-width="1.5"/>
                                <rect x="655" y="374" width="25" height="5" rx="2" fill="#cbd5e1"/>
                                <rect x="620" y="404" width="95" height="38" rx="3" fill="#5e3416" stroke="#3b1d08" stroke-width="1.5"/>
                                <rect x="655" y="420" width="25" height="5" rx="2" fill="#cbd5e1"/>
                                <rect x="620" y="450" width="95" height="40" rx="3" fill="#5e3416" stroke="#3b1d08" stroke-width="1.5"/>
                                <rect x="655" y="466" width="25" height="5" rx="2" fill="#cbd5e1"/>
                                <!-- Desk Top Surface (3D perspective trapezoid) -->
                                <polygon points="240,335 760,335 785,352 225,352" fill="url(#deskTopGrad)" stroke="#5c3010" stroke-width="2"/>
                                <rect x="225" y="350" width="560" height="10" rx="2" fill="#8c5323"/>
                            </g>

                            <!-- ==================== 14 INTERACTIVE REALISTIC OBJECTS ==================== -->

                            <!-- 1. WINDOW WITH SPACE ROCKET & WATER (H - Hydrogen) -->
                            <g data-room="rocket" tabindex="0" role="button" class="room-item" filter="url(#softShadow)">
                                <!-- Window Frame -->
                                <rect x="48" y="54" width="165" height="210" rx="10" fill="url(#skyGrad)" stroke="#e2e8f0" stroke-width="8"/>
                                <!-- Stars & Moon -->
                                <circle cx="80" cy="85" r="1.8" fill="#ffffff"/>
                                <circle cx="175" cy="78" r="2" fill="#fde047"/>
                                <circle cx="150" cy="115" r="1.5" fill="#ffffff"/>
                                <circle cx="185" cy="95" r="14" fill="#fef08a" opacity="0.9"/>
                                <circle cx="191" cy="91" r="12" fill="url(#skyGrad)"/>
                                <!-- Distant Sea / Water H2O at horizon -->
                                <path d="M52,225 Q130,218 209,225 L209,260 L52,260 Z" fill="#0284c7" opacity="0.75"/>
                                <!-- Detailed Space Rocket Launching -->
                                <g transform="translate(115, 138) rotate(-12)">
                                    <!-- Exhaust Flame -->
                                    <path d="M-8,48 Q0,82 8,48 Z" fill="#f97316"/>
                                    <path d="M-4,48 Q0,70 4,48 Z" fill="#fef08a"/>
                                    <!-- Rocket Fins -->
                                    <polygon points="-12,35 -24,50 -10,46" fill="#ef4444"/>
                                    <polygon points="12,35 24,50 10,46" fill="#ef4444"/>
                                    <!-- Rocket Fuselage -->
                                    <path d="M0,-35 C14,-15 14,25 12,46 L-12,46 C-14,25 -14,-15 0,-35 Z" fill="#f8fafc" stroke="#334155" stroke-width="1.5"/>
                                    <path d="M0,-35 C7,-22 9,-12 9,-12 L-9,-12 C-9,-12 -7,-22 0,-35 Z" fill="#ef4444"/>
                                    <circle cx="0" cy="8" r="6" fill="#38bdf8" stroke="#1e293b" stroke-width="2"/>
                                </g>
                                <!-- Window Panes Crossbar & Sill -->
                                <line x1="130" y1="58" x2="130" y2="260" stroke="#cbd5e1" stroke-width="4" opacity="0.6"/>
                                <line x1="52" y1="160" x2="209" y2="160" stroke="#cbd5e1" stroke-width="4" opacity="0.6"/>
                                <rect x="38" y="260" width="185" height="12" rx="4" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.5"/>
                                <!-- Label Pill -->
                                <rect x="65" y="278" width="130" height="22" rx="11" fill="#0284c7" stroke="#bae6fd" stroke-width="1.5"/>
                                <text x="130" y="293" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800">Tên lửa & Nước (H)</text>
                            </g>

                            <!-- 2. FLOATING GLOSSY BALLOON (He - Helium) -->
                            <g data-room="balloon" tabindex="0" role="button" class="room-item float-anim" filter="url(#softShadow)">
                                <!-- String -->
                                <path d="M295,132 Q288,165 298,195 Q306,220 294,242" fill="none" stroke="#e2e8f0" stroke-width="1.8"/>
                                <!-- Balloon Body -->
                                <ellipse cx="295" cy="78" rx="42" ry="50" fill="url(#balloonGrad)" stroke="#f5d0fe" stroke-width="1.5"/>
                                <!-- Glossy Specular Highlight -->
                                <ellipse cx="278" cy="58" rx="10" ry="18" transform="rotate(-25 278 58)" fill="#ffffff" opacity="0.55"/>
                                <circle cx="272" cy="82" r="4" fill="#ffffff" opacity="0.45"/>
                                <!-- Balloon Knot -->
                                <polygon points="291,127 299,127 303,135 287,135" fill="#a21caf"/>
                                <!-- Label Pill -->
                                <rect x="242" y="142" width="106" height="22" rx="11" fill="#9333ea" stroke="#f3e8ff" stroke-width="1.5"/>
                                <text x="295" y="157" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800">Bóng bay (He)</text>
                            </g>

                            <!-- 3. GLOWING NEON SIGN ON WALL (Ne - Neon) -->
                            <g data-room="neon" tabindex="0" role="button" class="room-item" filter="url(#softShadow)">
                                <!-- Hanging Chains -->
                                <line x1="425" y1="20" x2="425" y2="55" stroke="#94a3b8" stroke-width="2" stroke-dasharray="3 2"/>
                                <line x1="575" y1="20" x2="575" y2="55" stroke="#94a3b8" stroke-width="2" stroke-dasharray="3 2"/>
                                <!-- Acrylic Dark Backing -->
                                <rect x="395" y="52" width="210" height="76" rx="16" fill="#090d16" stroke="#ec4899" stroke-width="3"/>
                                <!-- Glowing Neon Tubes -->
                                <rect x="403" y="60" width="194" height="60" rx="11" fill="none" stroke="#f43f5e" stroke-width="2.5" filter="url(#neonGlow)"/>
                                <text x="500" y="92" text-anchor="middle" fill="#fda4af" font-size="22" font-weight="900" letter-spacing="3" filter="url(#neonGlow)">CHEM LAB</text>
                                <text x="500" y="112" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="800">Đèn hiệu Neon (Ne)</text>
                            </g>

                            <!-- 4. CEILING PENDANT LIGHT BULB (Ar - Argon) -->
                            <g data-room="bulb" tabindex="0" role="button" class="room-item" filter="url(#softShadow)">
                                <!-- Cord & Brass Socket -->
                                <rect x="657" y="18" width="6" height="42" fill="#334155"/>
                                <path d="M646,58 L674,58 L670,74 L650,74 Z" fill="#d97706" stroke="#fef3c7" stroke-width="1"/>
                                <!-- Glass Bulb -->
                                <circle cx="660" cy="96" r="24" fill="#fef08a" fill-opacity="0.9" stroke="#ffffff" stroke-width="2"/>
                                <!-- Glowing Tungsten Filament inside Argon Gas -->
                                <path d="M653,74 L653,92 L657,86 L660,94 L663,86 L667,92 L667,74" fill="none" stroke="#ea580c" stroke-width="2"/>
                                <!-- Label Pill -->
                                <rect x="608" y="128" width="104" height="22" rx="11" fill="#ca8a04" stroke="#fef08a" stroke-width="1.5"/>
                                <text x="660" y="143" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800">Bóng đèn (Ar)</text>
                            </g>

                            <!-- 5. MATCHBOX ON WALL SHELF (P - Phosphorus) -->
                            <g data-room="matches" tabindex="0" role="button" class="room-item" filter="url(#softShadow)">
                                <!-- Matchbox Drawer & Red Phosphorus Striker Side -->
                                <rect x="760" y="128" width="68" height="40" rx="4" fill="#fde047" stroke="#ca8a04" stroke-width="1.5"/>
                                <rect x="765" y="133" width="46" height="30" rx="2" fill="#dc2626"/>
                                <text x="788" y="152" text-anchor="middle" fill="#fef08a" font-size="10" font-weight="900">DIÊM</text>
                                <!-- Red Phosphorus Honeycomb Strip -->
                                <rect x="814" y="132" width="10" height="32" fill="#7f1d1d"/>
                                <!-- Matchsticks leaning -->
                                <line x1="825" y1="164" x2="845" y2="122" stroke="#fcd34d" stroke-width="3.5" stroke-linecap="round"/>
                                <circle cx="845" cy="121" r="4.5" fill="#dc2626"/>
                                <line x1="832" y1="165" x2="854" y2="128" stroke="#fcd34d" stroke-width="3.5" stroke-linecap="round"/>
                                <circle cx="854" cy="127" r="4.5" fill="#dc2626"/>
                                <!-- Label Pill -->
                                <rect x="752" y="96" width="96" height="22" rx="11" fill="#b91c1c" stroke="#fecaca" stroke-width="1.5"/>
                                <text x="800" y="111" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800">Hộp diêm (P)</text>
                            </g>

                            <!-- 6. TOOTHPASTE & BRUSH ON SHELF (F - Fluorine) - Detailed Vector Illustration -->
                            <g data-room="toothpaste" tabindex="0" role="button" class="room-item" filter="url(#softShadow)">
                                <!-- Ceramic Holder Mug -->
                                <rect x="912" y="126" width="32" height="42" rx="5" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.5"/>
                                <!-- Toothbrush in Mug -->
                                <path d="M928,128 L938,88" stroke="#0284c7" stroke-width="4.5" stroke-linecap="round"/>
                                <rect x="935" y="78" width="11" height="14" rx="2" transform="rotate(14 935 78)" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
                                <!-- Toothpaste Tube leaning on shelf -->
                                <g transform="translate(885, 146) rotate(-18)">
                                    <polygon points="-28,-10 18,-14 18,14 -28,10" fill="#ffffff" stroke="#0284c7" stroke-width="1.5"/>
                                    <rect x="-15" y="-8" width="24" height="16" rx="2" fill="#0ea5e9"/>
                                    <text x="-3" y="4" text-anchor="middle" fill="#ffffff" font-size="9" font-weight="900">F+</text>
                                    <!-- Crimp End & Cap -->
                                    <rect x="-32" y="-10" width="5" height="20" fill="#0284c7"/>
                                    <polygon points="18,-7 26,-5 26,5 18,7" fill="#cbd5e1"/>
                                    <rect x="26" y="-6" width="7" height="12" rx="2" fill="#0369a1"/>
                                </g>
                                <!-- Label Pill -->
                                <rect x="858" y="186" width="118" height="22" rx="11" fill="#0369a1" stroke="#bae6fd" stroke-width="1.5"/>
                                <text x="917" y="201" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800">Kem đánh răng (F)</text>
                            </g>

                            <!-- 7. LUSH POTTED MONSTERA PLANT (O - Oxygen) - Detailed Vector Illustration -->
                            <g data-room="plant" tabindex="0" role="button" class="room-item" filter="url(#softShadow)">
                                <!-- Wooden Plant Stand -->
                                <line x1="95" y1="495" x2="82" y2="528" stroke="#78350f" stroke-width="6" stroke-linecap="round"/>
                                <line x1="145" y1="495" x2="158" y2="528" stroke="#78350f" stroke-width="6" stroke-linecap="round"/>
                                <!-- Terracotta Ceramic Pot -->
                                <polygon points="78,425 162,425 148,505 92,505" fill="#c2410c" stroke="#7c2d12" stroke-width="2"/>
                                <rect x="72" y="412" width="96" height="16" rx="5" fill="#ea580c" stroke="#7c2d12" stroke-width="2"/>
                                <ellipse cx="120" cy="414" rx="42" ry="5" fill="#3f2314"/>
                                <!-- Lush Green Stems & Leaves -->
                                <path d="M120,414 Q95,370 65,355" fill="none" stroke="#15803d" stroke-width="4.5" stroke-linecap="round"/>
                                <path d="M120,414 Q118,350 115,318" fill="none" stroke="#166534" stroke-width="5" stroke-linecap="round"/>
                                <path d="M120,414 Q145,365 175,345" fill="none" stroke="#15803d" stroke-width="4.5" stroke-linecap="round"/>
                                <path d="M120,414 Q85,395 55,392" fill="none" stroke="#16a34a" stroke-width="4" stroke-linecap="round"/>
                                <path d="M120,414 Q155,392 182,388" fill="none" stroke="#16a34a" stroke-width="4" stroke-linecap="round"/>
                                <!-- Leaf Blades -->
                                <ellipse cx="65" cy="352" rx="28" ry="16" transform="rotate(-25 65 352)" fill="#22c55e" stroke="#14532d" stroke-width="1.5"/>
                                <ellipse cx="115" cy="315" rx="24" ry="34" fill="#16a34a" stroke="#14532d" stroke-width="1.5"/>
                                <line x1="115" y1="288" x2="115" y2="342" stroke="#86efac" stroke-width="1.5"/>
                                <ellipse cx="172" cy="345" rx="28" ry="17" transform="rotate(25 172 345)" fill="#22c55e" stroke="#14532d" stroke-width="1.5"/>
                                <ellipse cx="58" cy="392" rx="25" ry="14" transform="rotate(-10 58 392)" fill="#4ade80" stroke="#15803d" stroke-width="1.5"/>
                                <ellipse cx="180" cy="388" rx="25" ry="14" transform="rotate(12 180 388)" fill="#4ade80" stroke="#15803d" stroke-width="1.5"/>
                                <!-- Oxygen O2 Bubbles Rising -->
                                <circle cx="88" cy="305" r="9" fill="#bae6fd" fill-opacity="0.8" stroke="#ffffff" stroke-width="1.2"/>
                                <text x="88" y="309" text-anchor="middle" fill="#0369a1" font-size="8" font-weight="900">O₂</text>
                                <circle cx="152" cy="298" r="10" fill="#bae6fd" fill-opacity="0.8" stroke="#ffffff" stroke-width="1.2"/>
                                <text x="152" y="302" text-anchor="middle" fill="#0369a1" font-size="8" font-weight="900">O₂</text>
                                <!-- Label Pill -->
                                <rect x="60" y="512" width="120" height="22" rx="11" fill="#15803d" stroke="#bbf7d0" stroke-width="1.5"/>
                                <text x="120" y="527" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800">Cây xanh & Khí (O)</text>
                            </g>

                            <!-- 8. LAPTOP & MICROCHIP ON DESK (Si - Silicon) -->
                            <g data-room="laptop" tabindex="0" role="button" class="room-item" filter="url(#softShadow)">
                                <!-- Laptop Screen -->
                                <rect x="285" y="252" width="120" height="78" rx="6" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/>
                                <rect x="291" y="258" width="108" height="66" rx="3" fill="url(#screenGrad)"/>
                                <!-- Silicon CPU Chip Graphic on Screen -->
                                <rect x="328" y="274" width="34" height="34" rx="4" fill="#10b981" stroke="#a7f3d0" stroke-width="1.5"/>
                                <rect x="335" y="281" width="20" height="20" fill="#047857"/>
                                <text x="345" y="295" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="900">Si</text>
                                <!-- Laptop Keyboard Base -->
                                <polygon points="275,330 415,330 428,344 262,344" fill="#cbd5e1" stroke="#64748b" stroke-width="1.5"/>
                                <rect x="330" y="335" width="30" height="5" rx="1" fill="#94a3b8"/>
                                <!-- Label Pill -->
                                <rect x="290" y="222" width="110" height="22" rx="11" fill="#047857" stroke="#a7f3d0" stroke-width="1.5"/>
                                <text x="345" y="237" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800">Chip máy tính (Si)</text>
                            </g>

                            <!-- 9. LITHIUM-ION BATTERY CHARGER ON DESK (Li - Lithium) -->
                            <g data-room="battery" tabindex="0" role="button" class="room-item" filter="url(#softShadow)">
                                <!-- Battery Cylinder -->
                                <rect x="458" y="284" width="38" height="56" rx="6" fill="#1e293b" stroke="#cbd5e1" stroke-width="1.5"/>
                                <rect x="469" y="277" width="16" height="7" rx="2" fill="#94a3b8"/>
                                <rect x="458" y="284" width="38" height="20" rx="4" fill="#f43f5e"/>
                                <!-- Charging Lightning Icon -->
                                <polygon points="479,296 470,312 477,312 474,326 485,309 478,309" fill="#4ade80"/>
                                <text x="477" y="298" text-anchor="middle" fill="#ffffff" font-size="9" font-weight="900">Li-ion</text>
                                <!-- Label Pill -->
                                <rect x="435" y="248" width="86" height="22" rx="11" fill="#be123c" stroke="#fecdd3" stroke-width="1.5"/>
                                <text x="478" y="263" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800">Pin sạc (Li)</text>
                            </g>

                            <!-- 10. GRAPHITE PENCIL & NOTEBOOK ON DESK (C - Carbon) -->
                            <g data-room="pencil" tabindex="0" role="button" class="room-item" filter="url(#softShadow)">
                                <!-- Open Sketchbook -->
                                <polygon points="525,326 605,326 615,344 515,344" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5"/>
                                <line x1="565" y1="326" x2="565" y2="344" stroke="#cbd5e1" stroke-width="2"/>
                                <!-- Realistic Wooden Pencil with Dark Graphite Core -->
                                <g transform="translate(568, 315) rotate(-28)">
                                    <rect x="-35" y="-5" width="58" height="10" fill="#f59e0b" stroke="#78350f" stroke-width="1"/>
                                    <line x1="-35" y1="0" x2="23" y2="0" stroke="#d97706" stroke-width="1.5"/>
                                    <!-- Eraser & Metal Ferrule -->
                                    <rect x="-45" y="-5" width="10" height="10" rx="2" fill="#f472b6" stroke="#9d174d" stroke-width="1"/>
                                    <rect x="-37" y="-5" width="4" height="10" fill="#cbd5e1"/>
                                    <!-- Wood Cone & Carbon Graphite Tip -->
                                    <polygon points="23,-5 38,0 23,5" fill="#fde68a" stroke="#78350f" stroke-width="1"/>
                                    <polygon points="32,-2 38,0 32,2" fill="#1e293b"/>
                                </g>
                                <!-- Label Pill -->
                                <rect x="522" y="272" width="102" height="22" rx="11" fill="#334155" stroke="#cbd5e1" stroke-width="1.5"/>
                                <text x="573" y="287" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800">Ruột bút chì (C)</text>
                            </g>

                            <!-- 11. GLASS SALT SHAKER ON DESK (Na - Sodium) -->
                            <g data-room="salt" tabindex="0" role="button" class="room-item" filter="url(#softShadow)">
                                <!-- Glass Body -->
                                <path d="M662,295 L694,295 L698,340 L658,340 Z" fill="#e0f2fe" fill-opacity="0.8" stroke="#64748b" stroke-width="1.5"/>
                                <!-- White Salt Crystals Inside -->
                                <path d="M660,312 Q678,308 696,312 L697,339 L659,339 Z" fill="#ffffff"/>
                                <!-- Stainless Steel Perforated Cap -->
                                <path d="M662,295 C662,283 694,283 694,295 Z" fill="#94a3b8" stroke="#475569" stroke-width="1.5"/>
                                <text x="678" y="330" text-anchor="middle" fill="#0f172a" font-size="10" font-weight="900">NaCl</text>
                                <!-- Label Pill -->
                                <rect x="635" y="255" width="94" height="22" rx="11" fill="#e11d48" stroke="#fecdd3" stroke-width="1.5"/>
                                <text x="682" y="270" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800">Lọ muối (Na)</text>
                            </g>

                            <!-- 12. ALUMINIUM SODA CAN ON FLOOR RUG (Al - Aluminium) -->
                            <g data-room="can" tabindex="0" role="button" class="room-item" filter="url(#softShadow)">
                                <!-- Metallic Can Cylinder -->
                                <rect x="372" y="458" width="38" height="58" rx="6" fill="#dc2626" stroke="#cbd5e1" stroke-width="2"/>
                                <!-- Silver Aluminium Top & Bottom Rims -->
                                <ellipse cx="391" cy="458" rx="19" ry="5" fill="#e2e8f0" stroke="#64748b" stroke-width="1.5"/>
                                <ellipse cx="391" cy="458" rx="6" ry="2" fill="#94a3b8"/>
                                <!-- White Wave Stripe on Can -->
                                <path d="M372,485 Q391,475 410,485 L410,495 Q391,485 372,495 Z" fill="#ffffff" opacity="0.9"/>
                                <text x="391" y="479" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="900">Al</text>
                                <!-- Label Pill -->
                                <rect x="342" y="522" width="98" height="22" rx="11" fill="#4d7c0f" stroke="#d9f99d" stroke-width="1.5"/>
                                <text x="391" y="537" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800">Vỏ lon nhôm (Al)</text>
                            </g>

                            <!-- 13. GLASS OF MILK ON SIDE STOOL (Ca - Calcium) -->
                            <g data-room="milk" tabindex="0" role="button" class="room-item" filter="url(#softShadow)">
                                <!-- Wooden Round Stool -->
                                <line x1="815" y1="445" x2="802" y2="520" stroke="#78350f" stroke-width="7" stroke-linecap="round"/>
                                <line x1="865" y1="445" x2="878" y2="520" stroke="#78350f" stroke-width="7" stroke-linecap="round"/>
                                <line x1="840" y1="445" x2="840" y2="515" stroke="#5c2808" stroke-width="6" stroke-linecap="round"/>
                                <ellipse cx="840" cy="442" rx="46" ry="12" fill="#b46934" stroke="#5c2808" stroke-width="2"/>
                                <!-- Tall Glass Tumbler with Fresh Milk -->
                                <polygon points="822,380 858,380 854,438 826,438" fill="#e0f2fe" fill-opacity="0.55" stroke="#bae6fd" stroke-width="2"/>
                                <polygon points="824,394 856,394 853,436 827,436" fill="#ffffff"/>
                                <ellipse cx="840" cy="394" rx="16" ry="3.5" fill="#f8fafc"/>
                                <!-- Drinking Straw -->
                                <line x1="845" y1="392" x2="858" y2="365" stroke="#f43f5e" stroke-width="4" stroke-linecap="round"/>
                                <!-- Label Pill -->
                                <rect x="792" y="340" width="96" height="22" rx="11" fill="#d97706" stroke="#fde68a" stroke-width="1.5"/>
                                <text x="840" y="355" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800">Ly sữa (Ca)</text>
                            </g>

                            <!-- 14. FRUIT PLATE WITH RIPE BANANAS (K - Potassium) -->
                            <g data-room="banana" tabindex="0" role="button" class="room-item" filter="url(#softShadow)">
                                <!-- Ceramic Plate on Floor -->
                                <ellipse cx="918" cy="512" rx="52" ry="14" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/>
                                <ellipse cx="918" cy="512" rx="38" ry="9" fill="#e2e8f0"/>
                                <!-- Ripe Curved Bananas -->
                                <path d="M882,504 Q912,522 948,492 Q954,485 948,480 Q915,506 886,494 Z" fill="#facc15" stroke="#ca8a04" stroke-width="1.5"/>
                                <path d="M890,496 Q920,512 952,482 Q956,476 950,472 Q920,496 894,486 Z" fill="#fde047" stroke="#ca8a04" stroke-width="1.5"/>
                                <!-- Banana Stem -->
                                <rect x="880" y="486" width="8" height="10" rx="2" fill="#65a30d"/>
                                <!-- Label Pill -->
                                <rect x="868" y="528" width="100" height="22" rx="11" fill="#be123c" stroke="#fecdd3" stroke-width="1.5"/>
                                <text x="918" y="543" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800">Quả chuối (K)</text>
                            </g>
                        </svg>`;
