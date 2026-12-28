"""Curated synthetic catalogue; images are supplied separately by the asset owner."""
GROUPS = [
    ("tet", "Tết", "#991B1B", "#FDE68A", "blossom", [
        "An Khang", "Đoàn Viên", "Thịnh Vượng", "Phúc Lộc", "Xuân Sum Vầy",
        "Vạn Sự Như Ý", "Tài Lộc", "Bình An", "Khởi Sắc", "Tri Kỷ",
        "Xuân Gắn Kết", "Hương Xuân", "Mai Vàng", "Lộc Biếc", "Tân Niên",
        "Xuân Thanh", "Phúc An", "Thành Ý", "Xuân Việt", "Như Nguyện"],
     ["Trà Ô Long 100g", "Hạt điều rang 200g", "Mứt gừng 150g", "Hạt mắc ca 200g",
      "Cà phê rang 250g", "Xoài sấy 150g", "Bánh quy bơ 200g"]),
    ("noel", "Noel", "#14532D", "#FEE2E2", "snow", [
        "An Lành", "Đêm Đông", "Ấm Áp", "Thông Xanh", "Ngôi Sao",
        "Gắn Kết", "Mùa Yêu Thương", "Tuyết Trắng", "Lời Chúc", "Rực Rỡ"],
     ["Sô-cô-la đen 100g", "Bánh quy bơ 200g", "Trà quế 80g", "Cốc sứ 300ml",
      "Cà phê rang 250g", "Hạt hạnh nhân 150g", "Nến thơm 100g"]),
    ("womens_day", "8/3", "#9D174D", "#FCE7F3", "confetti", [
        "Thanh Lịch", "Dịu Dàng", "Tỏa Sáng", "Trân Quý", "Nét Duyên",
        "Yêu Thương", "Hương Hoa", "Tâm Ý", "Ngọt Ngào", "An Nhiên"],
     ["Trà hoa cúc 60g", "Mật ong 200ml", "Sô-cô-la 100g", "Khăn lụa",
      "Bình giữ nhiệt 350ml", "Nến thơm 100g", "Hạt óc chó 150g"]),
    ("mid_autumn", "Trung thu", "#92400E", "#FEF3C7", "lantern", [
        "Trăng Vàng", "Đoàn Viên", "Nguyệt An", "Thu Thanh", "Trăng Rằm",
        "Hội Ngộ", "Thu Việt", "Tâm Giao", "Nguyệt Quế", "Sum Họp"],
     ["Bánh trung thu hạt sen 150g", "Bánh trung thu đậu xanh 150g", "Trà sen 100g",
      "Bánh trung thu thập cẩm 150g", "Trà Ô Long 100g", "Hạt điều 150g", "Mứt sen 100g"]),
    ("teachers_day", "20/11", "#1E3A8A", "#DBEAFE", "confetti", [
        "Tri Ân", "Người Dẫn Lối", "Nét Chữ", "Ươm Mầm", "Kính Tặng",
        "Tôn Sư", "Dấu Ấn", "Bến Đò", "Nhớ Ơn", "Tâm Huyết"],
     ["Trà sen 100g", "Sổ tay A5", "Bút kim loại", "Cốc sứ 300ml",
      "Cà phê rang 250g", "Mật ong 200ml", "Bánh quy 200g"]),
    ("default", "Tri ân và Onboarding", "#1E293B", "#FEF3C7", "none", [
        "Chào Thành Viên Mới", "Khởi Đầu", "Đồng Hành", "Lời Cảm Ơn", "Kết Nối",
        "Trân Trọng", "Dấu Mốc", "Hợp Tác", "Thiện Chí", "Bền Lâu"],
     ["Sổ tay A5", "Bình giữ nhiệt 500ml", "Bút kim loại", "Trà Ô Long 100g",
      "Cà phê rang 250g", "Hạt điều 200g", "Cốc sứ 300ml"]),
]

# Coordinates describe city centres, not actual recipients' homes. Addresses are synthetic.
LOCATIONS = [
    ("TP. Hồ Chí Minh", 10.823099, 106.629664),
    ("Hà Nội", 21.028511, 105.804817),
    ("Đà Nẵng", 16.054407, 108.202167),
    ("Cần Thơ", 10.045162, 105.746857),
    ("Huế", 16.463713, 107.590866),
    ("Hải Phòng", 20.844912, 106.688084),
    ("Quảng Ninh", 20.950000, 107.080000),
    ("Khánh Hòa", 12.238791, 109.196749),
    ("Lâm Đồng", 11.940419, 108.458313),
    ("Nghệ An", 18.679585, 105.681335),
    ("Thanh Hóa", 19.806692, 105.785181),
    ("Đắk Lắk", 12.666667, 108.050000),
]

SURNAMES = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Vũ", "Đặng", "Bùi", "Đỗ"]
GIVEN_NAMES = ["Minh Anh", "Hoàng Nam", "Thu Hà", "Mai Linh", "Quốc Bảo", "Gia Hân",
               "Thanh Tâm", "Nhật Minh", "Phương Thảo", "Đức Huy", "Khánh Vy", "Bảo Ngọc",
               "Tuấn Kiệt", "Hải Yến", "Ngọc Mai", "Anh Khoa", "Thanh Trúc", "Hoài An"]


def canvas(title: str, greeting: str, background: str, accent: str, layout: int) -> dict:
    """Editable text/shapes only; no unprovided stickers, logos, signatures or music."""
    left = 75 if layout % 2 else 110
    return {
        "version": "5.3.0", "width": 900, "height": 600, "background": background,
        "objects": [
            {"type": "rect", "left": 35, "top": 35, "width": 830, "height": 530,
             "fill": "transparent", "stroke": accent, "strokeWidth": 2 + layout % 3,
             "rx": 8 + layout * 2, "ry": 8 + layout * 2},
            {"type": "textbox", "left": left, "top": 110 + layout * 9,
             "width": 900 - 2 * left, "text": title, "fontFamily": "Be Vietnam Pro",
             "fontSize": 36 + layout % 5 * 2, "fill": accent, "textAlign": "center"},
            {"type": "textbox", "left": 110, "top": 280 + layout * 5, "width": 680,
             "text": greeting, "fontFamily": "Be Vietnam Pro", "fontSize": 25,
             "fill": "#FFFFFF", "textAlign": "center"},
        ],
    }
