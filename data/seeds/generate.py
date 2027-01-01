#!/usr/bin/env python3
"""M1.3 deterministic synthetic data. Standard library only; no external services."""
from __future__ import annotations

import argparse
import copy
import csv
import hashlib
import itertools
import json
import math
import random
import re
import uuid
from collections import Counter, defaultdict
from datetime import date, datetime, time, timedelta
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path

from catalog import GIVEN_NAMES, GROUPS, LOCATIONS, SURNAMES, canvas
from schema import ROOT, read_schema, table_order

HERE = Path(__file__).resolve().parent
D = Decimal
PAID = {"PAID", "PREPARING", "SHIPPING", "DELIVERED"}
EVENTS = ["page_view", "product_view", "open_editor", "add_to_cart", "begin_checkout", "purchase"]
# Public local-demo credential only: M13Demo2026!, BCrypt cost 10, checked with Spring BCrypt.
DEMO_PASSWORD_HASH = "$2a$10$RRB6OZZP3V5W8YUQwjHNgOCkYxLFkpwils3ZVplmBjP.7TOyGjlOS"


def money(value) -> Decimal:
    return D(str(value)).quantize(D("0.01"), rounding=ROUND_HALF_UP)


def serial(value):
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, Decimal):
        return format(value, "f")
    raise TypeError(type(value).__name__)


def dump(value) -> str:
    return json.dumps(value, ensure_ascii=False, default=serial, sort_keys=True)


def slug(text: str) -> str:
    import unicodedata
    text = unicodedata.normalize("NFKD", text.replace("đ", "d").replace("Đ", "D"))
    text = text.encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-")


def discount_percent(qty: int) -> int:
    return 15 if qty >= 100 else 10 if qty >= 30 else 5 if qty >= 10 else 0


def distance_km(origin, target) -> Decimal:
    lat1, lng1, lat2, lng2 = map(math.radians, [*origin, *target])
    a = math.sin((lat2-lat1)/2)**2 + math.cos(lat1)*math.cos(lat2)*math.sin((lng2-lng1)/2)**2
    return money(6371 * 2 * math.atan2(math.sqrt(a), math.sqrt(1-a)))


def shipping_fee(distance: Decimal, qty: int) -> Decimal:
    distance_part = (distance * 2500).quantize(D("1"), rounding=ROUND_HALF_UP)
    return money(25000 + min(distance_part, D(180000)) + 5000 * max(0, qty-1))


def price_lines(lines: list[dict], products: dict, member: bool = False) -> dict:
    quantities = Counter()
    for line in lines:
        quantities[line["product_id"]] += line["qty"]
    subtotal = reduction = raw_premium = D(0)
    result = []
    allocated, cumulative = Counter(), Counter()
    for line in lines:
        gross = products[line["product_id"]]["gia_co_ban"] * line["qty"]
        percent = discount_percent(quantities[line["product_id"]])
        pid = line["product_id"]
        cumulative[pid] += line["qty"]
        total_gross = products[pid]["gia_co_ban"] * cumulative[pid]
        group_discount = min((total_gross * percent / 100).quantize(D(1), rounding=ROUND_HALF_UP),
                             max(D(0), total_gross - cumulative[pid]))
        line_discount = money(group_discount - allocated[pid])
        allocated[pid] = group_discount
        premium = money(line["unit_premium"] * line["qty"])
        result.append({**line, "gross": gross, "discount": line_discount,
                       "percent": percent, "premium": premium})
        subtotal += gross
        reduction += line_discount
        raw_premium += premium
    free = member or subtotal - reduction >= 10000000
    for line in result:
        if free:
            line["premium"] = D("0.00")
        line["net"] = money(line["gross"] - line["discount"] + line["premium"])
    return {"lines": result, "subtotal": money(subtotal), "discount": money(reduction),
            "free_premium": free, "premium": money(0 if free else raw_premium)}


class Dataset:
    def __init__(self, config: dict):
        self.config = copy.deepcopy(config)
        self.schema = read_schema()
        self.rows = {t: [] for t in self.schema}
        self.meta = []
        self.rng = random.Random(config["seed"])
        self.year = config["year"]
        self.start = datetime(self.year, 1, 1)
        self.snapshot = datetime.fromisoformat(config["snapshot"])
        self.created = datetime(self.year, 1, 1, 8)
        self.closed = [(date.fromisoformat(a), date.fromisoformat(b)) for a, b in config["closed_ranges"]]
        if self.snapshot != datetime(self.year, 12, 31, 23, 59, 59):
            raise ValueError("snapshot must be end of configured year")
        if any(date.fromisoformat(d).year != self.year for d in config["holidays"].values()):
            raise ValueError("Changing year requires updating the holiday calendar and closed_ranges")
        if sum(config["statuses"].values()) != config["counts"]["orders"]:
            raise ValueError("Status counts do not match order target")
        if config["counts"]["products"] != 70 or config["counts"]["templates"] != 35:
            raise ValueError("This curated catalogue contains exactly 70 products and 35 templates")
        if config["counts"]["users"] != 150 or config["counts"]["orders"] != 450:
            raise ValueError("Review user and order scenarios before changing their targets")

    def add(self, table: str, **values) -> dict:
        info = self.schema[table]
        unknown = set(values) - set(info["columns"])
        if unknown:
            raise ValueError(f"Columns missing from current entity {table}: {unknown}")
        row = ({info["pk"]: len(self.rows[table]) + 1, **values} if info["pk"] else dict(values))
        for name, c in info["columns"].items():
            if name in row:
                continue
            if c["nullable"]:
                row[name] = None
            elif c["reference"]:
                raise ValueError(f"Missing required relationship {table}.{name}")
            elif c["kind"] in {"Boolean", "boolean"}:
                row[name] = False
            elif c["kind"] in {"Long", "Integer", "long", "int", "BigDecimal"}:
                row[name] = money(0) if c["kind"] == "BigDecimal" else 0
            elif c["kind"] in {"LocalDateTime", "LocalDate"}:
                row[name] = self.created if c["kind"] == "LocalDateTime" else self.created.date()
            else:
                raise ValueError(f"Missing required value {table}.{name}")
        self.rows[table].append(row)
        return row

    def working(self, day: date) -> bool:
        return day.weekday() < 5 and not any(a <= day <= b for a, b in self.closed)

    def business(self, day: date, count: int) -> date:
        step = 1 if count >= 0 else -1
        while not self.working(day):
            day += timedelta(days=step)
        for _ in range(abs(count)):
            day += timedelta(days=step)
            while not self.working(day):
                day += timedelta(days=step)
        return day

    def name(self, number: int) -> str:
        return f"{SURNAMES[(number-1) % len(SURNAMES)]} {GIVEN_NAMES[((number-1)//10 + number) % len(GIVEN_NAMES)]}"

    def build_catalog(self):
        self.products_by_group, self.templates_by_group = {}, {}
        for index, (key, label, color, accent, effect, names, ingredients) in enumerate(GROUPS, 1):
            self.add("danh_muc", ten_danh_muc=f"Quà {label}", duong_dan_slug=key,
                     dip_le=key, thu_tu_hien_thi=index, trang_thai=True,
                     mo_ta=f"Danh mục mô phỏng M1.3: {label}")
            holiday = date.fromisoformat(self.config["holidays"][key]) if key != "default" else date(self.year,12,31)
            begin = max(date(self.year,1,1), holiday-timedelta(days=50)) if key != "default" else date(self.year,1,1)
            self.add("chien_dich_mua", ten_chien_dich=f"{label} {self.year} — Mô phỏng",
                     duong_dan_slug=f"{key}-{self.year}", dip_le=key, khoa_giao_dien=key,
                     hieu_ung_dong=effect, mau_chu_dao=color, ngay_bat_dau=begin,
                     ngay_ket_thuc=holiday, dang_kich_hoat=False)
            self.products_by_group[key] = []
            combos = list(itertools.combinations(ingredients, 3))
            self.rng.shuffle(combos)
            for n, name in enumerate(names):
                price = money(self.rng.randrange(235, 890, 7) * 1000)
                title = f"Hộp quà {label} {name}" if key != "default" else f"Hộp quà {name}"
                p = self.add("hop_qua", ma_danh_muc=index, ma_sku=f"M13-{key.upper()}-{n+1:02}",
                             ten_hop_qua=title, duong_dan_slug=slug(title),
                             mo_ta_ngan=f"Combo {label}: {', '.join(combos[n])}. Hộp kèm thiệp và QR tùy thiết kế.",
                             mo_ta_chi_tiet="Sản phẩm giả lập phục vụ đồ án, không phải hàng đang kinh doanh. "
                                              + "Thành phần: " + "; ".join(combos[n]) + ".",
                             thanh_phan_combo=[{"ten": x, "soLuong": 1} for x in combos[n]],
                             gia_co_ban=price, gia_niem_yet=price,
                             ton_kho=self.rng.randint(15, 180), trong_luong_gram=self.rng.randrange(800, 2401, 50),
                             cho_phep_ca_nhan_hoa=True, trang_thai="ACTIVE")
                self.products_by_group[key].append(p)
                labels = {"teachers_day": ["THAY_CO", "CAP_TREN"],
                          "womens_day": ["GIA_DINH", "NGUOI_YEU", "NHAN_VIEN"],
                          "default": ["DOI_TAC", "KHACH_HANG", "NHAN_VIEN"]}.get(
                              key, ["GIA_DINH", "BAN_BE", "DOI_TAC", "KHACH_HANG"])
                for recipient_label in sorted({labels[n % len(labels)], labels[(n + 1) % len(labels)]}):
                    self.add("hop_qua_doi_tuong", ma_hop_qua=p["ma_hop_qua"], doi_tuong=recipient_label)
                for threshold, percent in [(10, 5), (30, 10), (100, 15)]:
                    self.add("chiet_khau_so_luong", ma_hop_qua=p["ma_hop_qua"],
                             so_luong_toi_thieu=threshold, phan_tram_giam=money(percent), trang_thai=True)
            self.templates_by_group[key] = []
            for n in range(10 if key == "tet" else 5):
                premium = n % 5 == 4 or (key == "tet" and n == 7)
                greeting = "Trân trọng gửi những lời chúc tốt đẹp và lời cảm ơn chân thành."
                t = self.add("mau_thiep", ten_mau_thiep=f"{label} — Bố cục {n+1:02}", dip_le=key,
                             goi_premium=premium, phu_phi_premium=money(20000 if premium else 0),
                             du_lieu_canvas_mau=canvas(f"{label.upper()} {self.year}", greeting, color, accent, n),
                             font_mac_dinh="Be Vietnam Pro", trang_thai=True)
                t["du_lieu_canvas_mau"]["templateId"] = t["ma_mau_thiep"]
                self.templates_by_group[key].append(t)
            self.add("ma_giam_gia", ma_chien_dich=index, ma_code=f"M13{index:02}{self.year}",
                     mo_ta=f"Voucher mô phỏng {label}", loai_giam="PERCENT" if index % 2 else "FIXED",
                     gia_tri_giam=money(5 if index % 2 else 50000), giam_toi_da=money(150000),
                     don_toi_thieu=money(500000), so_luot_toi_da=200, so_luot_da_dung=0,
                     ngay_bat_dau=datetime.combine(begin,time()),
                     ngay_het_han=datetime.combine(holiday,time(23,59,59)), trang_thai=True)

    def build_users(self):
        for i in range(1, 151):
            corporate = i > 100
            self.add("nguoi_dung", email=f"m13-{'dn' if corporate else 'cn'}-{i:03}@example.invalid",
                     mat_khau_bam=DEMO_PASSWORD_HASH, ho_ten=self.name(i), so_dien_thoai=f"090000{i:04}",
                     vai_tro="DOANH_NGHIEP" if corporate else "KHACH_HANG",
                     ten_cong_ty=f"Công ty mẫu {i-100:02} — Giả lập" if corporate else None,
                     ma_so_thue=f"990000{i:04}" if corporate else None,
                     trang_thai="ACTIVE", so_lan_sai_mk=0)
        self.buyers = list(range(1,81)) + list(range(101,141))
        self.nonbuyers = list(range(81,101)) + list(range(141,151))
        self.rng.shuffle(self.buyers)

    def build_supporting_data(self):
        """Current address book, historical memberships and a few unsubmitted drafts."""
        wards = json.loads((ROOT / "src/backend/src/main/resources/data/wards.json").read_text(encoding="utf-8"))
        for user in self.rows["nguoi_dung"]:
            uid = user["ma_nguoi_dung"]
            for index in range(1 + uid % 3):
                self.add("dia_chi_giao_hang", ma_nguoi_dung=uid, ten_dia_chi=f"Điểm mẫu {index + 1}",
                         ten_nguoi_nhan=self.name(uid + index), sdt_nguoi_nhan=f"090200{uid:04}",
                         dia_chi_chi_tiet=f"Địa chỉ giả lập {uid}-{index + 1}, không dùng giao hàng thật",
                         ma_tinh="79", ma_phuong_xa=wards["79"][index]["maPhuongXa"],
                         vi_do=D("10.773500"), kinh_do=D("106.701100"), mac_dinh=True if index == 0 else None)
        for uid in [*range(1, 13), *range(101, 109)]:
            end = None
            for day in [6, 27]:
                paid = datetime(self.year, 1, day, 9, 5)
                start = max(paid, end) if end else paid
                end = start + timedelta(days=30)
                self.add("giao_dich_premium", ma_nguoi_dung=uid, so_tien=money(99000),
                         ngay_tao=paid-timedelta(minutes=5), han_thanh_toan=paid+timedelta(minutes=10),
                         thanh_toan_luc=paid, bat_dau_luc=start, het_han_luc=end, da_nhac=True)
        for uid in [81, 82, 141]:
            paid = datetime(self.year, 12, 20, 10, 5)
            self.add("giao_dich_premium", ma_nguoi_dung=uid, so_tien=money(99000),
                     ngay_tao=paid-timedelta(minutes=5), han_thanh_toan=paid+timedelta(minutes=10),
                     thanh_toan_luc=paid, bat_dau_luc=paid, het_han_luc=paid+timedelta(days=30), da_nhac=False)
        for uid in range(83, 88):
            created = self.snapshot.replace(hour=23, minute=52, second=0)
            self.add("giao_dich_premium", ma_nguoi_dung=uid, so_tien=money(99000), ngay_tao=created,
                     han_thanh_toan=created+timedelta(minutes=15), da_nhac=False)
        for uid in range(81, 87):
            product = self.products_by_group["default"][uid % 10]
            updated = self.snapshot.replace(hour=18, minute=uid-80, second=0)
            cart = self.add("muc_gio_hang", ma_nguoi_dung=uid, ma_hop_qua=product["ma_hop_qua"],
                            so_luong=1 + uid % 3, da_gui_nhac_bo_quen=False,
                            ngay_tao=updated, ngay_cap_nhat=updated)
            snapshot = {"form": {"shipments": [], "maVoucher": None, "xuatHoaDonVat": False,
                                 "tenCongTyVat": None, "maSoThueVat": None},
                        "items": [{"maMucGioHang": cart["ma_muc_gio_hang"], "soLuong": cart["so_luong"],
                                   "donGia": int(product["gia_co_ban"])}]}
            self.add("ban_nhap_dat_hang", ma_nguoi_dung=uid, du_lieu=snapshot,
                     phien_ban=str(uuid.uuid5(uuid.NAMESPACE_URL, f"m13/{self.year}/draft/{uid}")),
                     ngay_cap_nhat=updated, het_han_luc=updated+timedelta(hours=12))

    def timeline(self, key: str, corporate: bool, qty: int, position: int, status: str) -> dict:
        if position > 435:
            n = position - 436
            if status == "PENDING":
                created = datetime(self.year,12,31,23,45+n-10)
            elif status == "PAID":
                created = datetime(self.year,12,31,9+n,5)
            elif status == "PREPARING":
                created = datetime(self.year,12,28+n-4,10,15)
            else:
                created = datetime(self.year,12,23+n,10,20)
            paid = None if status == "PENDING" else created + timedelta(minutes=self.rng.randint(2,14))
            if status == "SHIPPING":
                preparing = datetime(self.year,12,28,10)
                dispatched = datetime(self.year,12,30+n%2,14)
            elif status == "PREPARING":
                preparing = created + timedelta(hours=3)
                dispatched = datetime(self.year+1,1,5,14)
            else:
                preparing = datetime(self.year+1,1,4,9)
                dispatched = datetime(self.year+1,1,6,14)
            delivery_day = self.business((dispatched+timedelta(days=3 if status != "SHIPPING" else 5)).date(),0)
            delivery = datetime.combine(delivery_day,time(16))
            gift_day = delivery_day+timedelta(days=2)
            if corporate:
                gift_day=self.business(gift_day,0)
            purpose = ("Onboarding đầu năm — 1 đến 3 người" if corporate and n % 3 == 0
                       else "Quà tri ân / cuộc gặp đầu năm đã lên lịch")
            return {"created":created, "paid":paid, "preparing":preparing, "dispatched":dispatched,
                    "delivery":delivery, "gift":datetime.combine(gift_day,time(12)), "cancelled":None,
                    "purpose":purpose, "deadline":created+timedelta(minutes=15)}
        if key != "default":
            anchor = date.fromisoformat(self.config["holidays"][key])
            lead = self.rng.randint(9,17) if key == "tet" else self.rng.randint(1,6) if corporate else self.rng.randint(0,3)
            gift_day = self.business(anchor-timedelta(days=lead),0)
            if gift_day > anchor:
                gift_day = self.business(anchor,-1)
            purpose = f"Tặng quà {key} {'cho nhân viên/đối tác' if corporate else 'cho người thân/thầy cô'}"
        else:
            month = (position-1) % 12 + 1
            gift_day = self.business(date(self.year,month,self.rng.randint(17,24)),0)
            purpose = ("Onboarding — 1 đến 3 người" if corporate and qty <= 3 else
                       "Tri ân / cuộc gặp đối tác" if corporate else "Quà cảm ơn người thân/người quen")
        def plan(day):
            delivery = self.business(day,-self.rng.randint(1,3))
            dispatched = self.business(delivery,-self.rng.randint(2,4))
            preparing = self.business(dispatched,-(self.rng.randint(4,7) if qty >= 30 else self.rng.randint(1,3)))
            created = self.business(preparing,-1)
            return created,preparing,dispatched,delivery
        created_day, prep, dispatch, delivery = plan(gift_day)
        while created_day < date(self.year,1,5):
            gift_day += timedelta(days=7)
            created_day, prep, dispatch, delivery = plan(gift_day)
        created = datetime.combine(created_day,time(self.rng.randint(9,16),self.rng.randint(0,59)))
        cancelled = created+timedelta(minutes=7) if status == "CANCELLED" else None
        return {"created":created, "paid":None if cancelled else created+timedelta(minutes=self.rng.randint(2,14)),
                "preparing":datetime.combine(prep,time(9)), "dispatched":datetime.combine(dispatch,time(14)),
                "delivery":datetime.combine(delivery,time(16)), "gift":datetime.combine(gift_day,time(12)),
                "cancelled":cancelled, "purpose":purpose, "deadline":created+timedelta(minutes=15)}

    def make_design(self, user_id, product, template, created, text):
        body = copy.deepcopy(template["du_lieu_canvas_mau"])
        body["body"]["text"] = text
        return self.add("thiet_ke_ca_nhan", ma_nguoi_dung=user_id, ma_hop_qua=product["ma_hop_qua"],
                        ma_mau_thiep=template["ma_mau_thiep"], ten_thiet_ke=f"Thiết kế M1.3 — {product['ten_hop_qua']}",
                        du_lieu_canvas=body, dung_goi_premium=template["goi_premium"],
                        phu_phi_premium=template["phu_phi_premium"], ngay_tao=created, ngay_cap_nhat=created)

    def build_orders(self):
        bag = [k for k,n in [("tet",125),("noel",66),("womens_day",57),
                            ("mid_autumn",79),("teachers_day",54),("default",54)] for _ in range(n)]
        self.rng.shuffle(bag)
        cancellations = set(self.rng.sample(range(1,436),30))
        automatic_cancellations = set(sorted(cancellations)[:15])
        future = ["SHIPPING"]*4+["PREPARING"]*3+["PAID"]*3+["PENDING"]*5
        products = {p["ma_hop_qua"]:p for p in self.rows["hop_qua"]}
        template_cursor = Counter()
        for i in range(1,451):
            key = bag[i-1] if i <= 435 else "default"
            status = ("CANCELLED" if i in cancellations else "DELIVERED") if i <= 435 else future[i-436]
            if i <= 120:
                user_id = self.buyers[i-1]
            else:
                user_id = self.rng.choice(self.buyers if self.rng.random()<.45 else list(range(101,141)))
            user = self.rows["nguoi_dung"][user_id-1]
            corporate = user_id > 100
            qty = (self.rng.choices([1,2,3,4,5,7,10,12,18,30],[24,26,20,10,7,5,3,2,2,1])[0] if not corporate else
                   self.rng.choice([2,3,5,7,9,10,12,18,24,29,30,31,40,48,60,75,99,100,120]))
            if key == "default" and self.rng.random()<.3:
                qty = self.rng.randint(1,3)
            if i > 435:
                qty = self.rng.randint(1,3) if (i-436)%3 == 0 else self.rng.randint(2,9)
            timing = self.timeline(key,corporate,qty,i,status)
            automatic = i in automatic_cancellations
            if automatic:
                timing["cancelled"] = timing["deadline"]
            primary = self.products_by_group[key][i % len(self.products_by_group[key])]
            specs = [(primary,qty)]
            if qty >= 4 and self.rng.random()<.55:
                other = self.rng.choice(self.products_by_group[key])
                split = self.rng.randint(1,qty-1)
                specs = [(primary,split),(other,qty-split)]
            custom = self.rng.random()<.7
            line_specs = []
            for product, quantity in specs:
                design = None
                if custom:
                    ts = self.templates_by_group[key]
                    template = ts[template_cursor[key] % len(ts)]
                    template_cursor[key] += 1
                    design = self.make_design(user_id,product,template,timing["created"]-timedelta(minutes=40),
                                              f"{user['ho_ten']} trân trọng gửi lời chúc tốt đẹp đến bạn.")
                line_specs.append({"product_id":product["ma_hop_qua"],"qty":quantity,"design":design,
                                   "unit_premium":design["phu_phi_premium"] if design else money(0)})
            member = any(p["ma_nguoi_dung"] == user_id and p["bat_dau_luc"] is not None
                         and p["bat_dau_luc"] <= timing["created"] < p["het_han_luc"]
                         for p in self.rows["giao_dich_premium"])
            priced = price_lines(line_specs,products,member)
            voucher = None
            voucher_discount = money(0)
            candidate = self.rows["ma_giam_gia"][next(n for n,g in enumerate(GROUPS) if g[0]==key)]
            if (self.rng.random()<.3 and candidate["ngay_bat_dau"] <= timing["created"] <= candidate["ngay_het_han"]
                    and priced["subtotal"] - priced["discount"] >= candidate["don_toi_thieu"]):
                voucher = candidate
                merchandise = priced["subtotal"] - priced["discount"]
                voucher_discount = min(merchandise,
                    min((merchandise*candidate["gia_tri_giam"]/100).quantize(D(1),rounding=ROUND_HALF_UP),
                        candidate["giam_toi_da"]) if candidate["loai_giam"]=="PERCENT" else candidate["gia_tri_giam"])
                if status != "CANCELLED":
                    candidate["so_luot_da_dung"] += 1
            channel = self.rng.choices(["google","facebook","email","direct"],[35,29,19,17])[0]
            order = self.add("don_hang", ma_nguoi_dung=user_id,
                             ma_voucher=voucher["ma_voucher"] if voucher else None,
                             so_don_hang=f"QTV-M13-{self.year}-{i:04}", tam_tinh=priced["subtotal"],
                             giam_theo_so_luong=priced["discount"], giam_voucher=voucher_discount,
                             tong_phu_phi_premium=priced["premium"], mien_phi_premium=priced["free_premium"],
                             xuat_hoa_don_vat=corporate, ten_cong_ty_vat=user["ten_cong_ty"] if corporate else None,
                             ma_so_thue_vat=user["ma_so_thue"] if corporate else None,
                             trang_thai=status, ly_do_huy=("Hết hạn thanh toán 15 phút" if automatic else
                                 "Khách đổi kế hoạch, hủy trước thanh toán") if status=="CANCELLED" else None,
                             thoi_diem_huy=timing["cancelled"], huy_tu_dong=automatic,
                             nguon_utm=channel, ngay_tao=timing["created"],
                             hoa_don_pdf_url=f"/api/v1/orders/QTV-M13-{self.year}-{i:04}/invoice" if status in PAID else None)
            order_lines = []
            for line in priced["lines"]:
                product = products[line["product_id"]]
                design = line["design"]
                saved_line = self.add("chi_tiet_don", ma_don_hang=i, ma_hop_qua=line["product_id"],
                         ma_thiet_ke=design["ma_thiet_ke"] if design else None,
                         ten_hop_qua_luc_dat=product["ten_hop_qua"], so_luong=line["qty"],
                         don_gia=product["gia_co_ban"], phan_tram_giam=money(line["percent"]),
                         phu_phi_premium=line["premium"], thanh_tien=line["net"])
                order_lines.append(saved_line)
                if design:
                    self.add("ma_qr_loi_chuc", ma_thiet_ke=design["ma_thiet_ke"], ma_don_hang=i,
                             ma_duy_nhat=f"M13-{self.year}-{design['ma_thiet_ke']:06}",
                             ten_nguoi_gui=user["ten_cong_ty"] if corporate else user["ho_ten"],
                             ten_nguoi_nhan="Người nhận quà — dữ liệu giả lập",
                             loi_chuc=design["du_lieu_canvas"]["body"]["text"],
                             da_kich_hoat=status in PAID, ngay_kich_hoat=timing["paid"] if status in PAID else None)
            # Multi-address orders are not capped at 2–3: include direct-to-recipient batches.
            points = 1
            if qty > 1 and self.rng.random()<(.5 if corporate else .3):
                points = self.rng.choice([2,3,5,8,12,20,30])
                points = min(qty,points)
            allocations = [1]*points
            for _ in range(qty-points):
                allocations[self.rng.randrange(points)] += 1
            remaining = [line["so_luong"] for line in order_lines]
            for j, allocation in enumerate(allocations):
                location = self.rng.choices(LOCATIONS,[36,18,10,7,4,5,3,4,3,3,3,4])[0]
                # Preserve six decimal places for coordinates, independently from money rounding.
                lat = D(str(location[1]+self.rng.uniform(-.015,.015))).quantize(D('.000001'))
                lng = D(str(location[2]+self.rng.uniform(-.015,.015))).quantize(D('.000001'))
                distance = distance_km(self.config["warehouse"],(float(lat),float(lng)))
                fee = shipping_fee(distance,allocation)
                point = self.add("diem_giao_hang", ma_don_hang=i, ten_nguoi_nhan=self.name(i+j+55),
                         sdt_nguoi_nhan=f"090100{len(self.rows['diem_giao_hang'])+1:04}",
                         dia_chi_chi_tiet=f"Điểm nhận giả lập M13-{i:04}-{j+1:02}, {location[0]}",
                         tinh_thanh=location[0], vi_do=lat, kinh_do=lng, khoang_cach_km=distance,
                         so_hop_giao=allocation, phi_van_chuyen=fee,
                         ma_van_don=f"SIM-M13-{i:04}-{j+1:02}" if status in {"SHIPPING","DELIVERED"} else None,
                         trang_thai_giao=status if status in {"DELIVERED","SHIPPING","CANCELLED"} else "PENDING")
                needed = allocation
                for k, line in enumerate(order_lines):
                    assigned = min(needed, remaining[k])
                    if assigned:
                        self.add("phan_bo_giao_hang", ma_diem_giao=point["ma_diem_giao"],
                                 ma_dong_don=line["ma_dong_don"], so_luong=assigned)
                        remaining[k] -= assigned
                        needed -= assigned
                order["tong_phi_ship"] += fee
            order["tong_thanh_toan"] = max(money(0),money(priced["subtotal"]-priced["discount"]-voucher_discount
                                                           +priced["premium"]+order["tong_phi_ship"]))
            self.add("thanh_toan", ma_don_hang=i, cong_thanh_toan="PAYOS", ma_giao_dich=f"SIM-M13-{self.year}-{i:06}",
                     so_tien=order["tong_thanh_toan"], don_vi_tien_te="VND",
                     trang_thai="PAID" if status in PAID else "FAILED" if status=="CANCELLED" else "PENDING",
                     chu_ky_hmac_hop_le=status in PAID,
                     ma_xac_thuc_pdf=f"SIM-INV-{self.year}-{i:06}" if status in PAID else None,
                     du_lieu_phan_hoi={"synthetic":True,"module":"M1.3","providerContacted":False,
                                      "signature_result_is_simulated":True},
                     thoi_diem_thanh_toan=timing["paid"], ngay_tao=timing["created"]+timedelta(seconds=15))
            self.meta.append({"order_id":i,"group":key,"user_id":user_id,"boxes":qty,"points":points,
                              "custom":custom,"product_id":primary["ma_hop_qua"],"utm_source":channel,
                              "status":status, **timing})

    def build_events(self):
        targets = self.config["events"]
        if targets != {"page_view":2000,"product_view":1600,"open_editor":800,"add_to_cart":650,
                       "begin_checkout":535,"purchase":415}:
            raise ValueError("Review the session scenario before changing event targets")
        product_lookup = {p["ma_hop_qua"]:p for p in self.rows["hop_qua"]}
        custom = {m["order_id"] for m in self.meta if m["custom"]}
        # The first 450 sessions correspond to orders. Remaining sessions cover drop-off.
        extra_editor_ids = self.rng.sample(range(451,1601),800-len(custom))
        editor_ids = custom | set(extra_editor_ids)
        for sid in range(1,2001):
            has_order = sid <= 450
            m = self.meta[sid-1] if has_order else self.rng.choice(self.meta[:435])
            user_id = m["user_id"] if has_order else self.nonbuyers[sid-451] if sid <= 480 else (
                self.rng.choice(self.buyers+self.nonbuyers) if self.rng.random()<.35 else None)
            if has_order:
                checkout = m["created"]
            else:
                base = m["created"]-timedelta(days=self.rng.randint(0,2),hours=1)
                checkout = max(datetime(self.year,1,2,9),base)+timedelta(minutes=20)
            device = self.rng.choices(["mobile","desktop","tablet"],[61,33,6])[0]
            source = m["utm_source"] if has_order else self.rng.choice(["google","facebook","email","direct"])
            campaign = f"{m['group']}-{self.year}" if source!="direct" else None
            steps = ["page_view"]
            # A session has no idle gap over the API's 30-minute limit.
            base = checkout - timedelta(minutes=20)
            if sid <= 1600: steps.append("product_view")
            if sid in editor_ids: steps.append("open_editor")
            if sid <= 650: steps.append("add_to_cart")
            if sid <= 535: steps.append("begin_checkout")
            if has_order and m["status"] in PAID: steps.append("purchase")
            session_key = f"M13-{self.year}-S{sid:05}"
            product = product_lookup[m["product_id"]]
            for step in steps:
                stamp = (checkout if step=="begin_checkout" else m["paid"] if step=="purchase"
                         else base+timedelta(minutes=EVENTS.index(step)*4))
                path = "/" if step=="page_view" else "/studio" if step=="open_editor" else "/cart" if step=="add_to_cart" else "/checkout" if step=="begin_checkout" else f"/orders/{self.rows['don_hang'][sid-1]['so_don_hang']}" if step=="purchase" else f"/products/{product['duong_dan_slug']}"
                self.add("nhat_ky_hanh_vi", ma_nguoi_dung=user_id, ma_phien=session_key, loai_su_kien=step,
                         duong_dan_trang=path, ma_doi_tuong=sid if has_order and step == "purchase"
                         else product["ma_hop_qua"] if step in {"product_view","open_editor","add_to_cart"} else None,
                         utm_source=source, utm_medium={"google":"organic","facebook":"social","email":"email","direct":None}[source],
                         utm_campaign=campaign, loai_thiet_bi=device,
                         ip_bam=hashlib.sha256(f"synthetic-session-{sid}".encode()).hexdigest(), thoi_diem=stamp)

    def build_qr_and_audit(self):
        eligible = [q for q in self.rows["ma_qr_loi_chuc"] if self.meta[q["ma_don_hang"]-1]["status"]=="DELIVERED"]
        # Some issued QR codes are never scanned; some are scanned repeatedly.
        eligible = self.rng.sample(eligible, max(1,int(len(eligible)*.72)))
        if self.config["counts"]["scans"] < 100 or self.config["counts"]["audit_logs"] != 100:
            raise ValueError("Review QR/login burst scenarios before changing these targets")
        for i in range(self.config["counts"]["scans"]-100):
            q = self.rng.choice(eligible)
            m = self.meta[q["ma_don_hang"]-1]
            earliest = m["gift"] if m["gift"] <= self.snapshot else m["delivery"]
            latest = min(self.snapshot,earliest+timedelta(days=30))
            stamp = earliest+timedelta(seconds=self.rng.randint(1,max(1,int((latest-earliest).total_seconds()))))
            self.add("luot_quet_qr", ma_qr=q["ma_qr"], thoi_diem_quet=stamp,
                     ip_bam=hashlib.sha256(f"synthetic-scan-{i}".encode()).hexdigest(),
                     user_agent="M1.3 synthetic fixture", loai_thiet_bi=self.rng.choice(["MOBILE","MOBILE","DESKTOP"]),
                     quoc_gia_tinh=self.rng.choice(LOCATIONS)[0], nghi_ngo_spam=False)
        # GreetingService: first 5 accepted normally, next 5 marked spam, then blocked.
        for burst in range(10):
            q=self.rng.choice(eligible)
            m=self.meta[q["ma_don_hang"]-1]
            anchor=m["gift"]+timedelta(hours=2,minutes=burst)
            ip=hashlib.sha256(f"synthetic-qr-burst-{burst}".encode()).hexdigest()
            for attempt in range(10):
                self.add("luot_quet_qr",ma_qr=q["ma_qr"],thoi_diem_quet=anchor+timedelta(seconds=attempt),
                         ip_bam=ip,user_agent="M1.3 simulated QR burst",loai_thiet_bi="MOBILE",
                         quoc_gia_tinh="TP. Hồ Chí Minh",nghi_ngo_spam=attempt>=5)
            for attempt in [10,11]:
                self.add("nhat_ky_an_toan",loai_canh_bao="QR_SCAN_SPAM",muc_do="MEDIUM",
                         endpoint=f"/api/v1/greetings/{q['ma_duy_nhat']}/scan",ip_bam=ip,
                         chi_tiet=dump({"synthetic":True,"qr_id":q["ma_qr"],"accepted_in_minute":10,
                                       "note":"Yêu cầu bị chặn, không thêm luot_quet_qr"}),
                         da_xu_ly=burst%3==0,thoi_diem=anchor+timedelta(seconds=attempt))
        # LoginAttemptService: 4 LOGIN_FAILED followed by LOGIN_BRUTE_FORCE on attempt 5.
        for burst in range(10):
            user_id=self.buyers[burst]
            anchor=datetime(self.year,1,3,9)+timedelta(days=self.rng.randrange(355),minutes=burst)
            ip=hashlib.sha256(f"synthetic-login-burst-{burst}".encode()).hexdigest()
            for attempt in range(1,6):
                self.add("nhat_ky_an_toan",ma_nguoi_dung=user_id,
                         loai_canh_bao="LOGIN_BRUTE_FORCE" if attempt==5 else "LOGIN_FAILED",
                         muc_do="HIGH" if attempt==5 else "LOW",endpoint="/api/v1/auth/login",ip_bam=ip,
                         chi_tiet=dump({"synthetic":True,"attempt":attempt,"lock_minutes":15 if attempt==5 else 0}),
                         da_xu_ly=True,thoi_diem=anchor+timedelta(seconds=attempt*10))
        for i in range(30):
            self.add("nhat_ky_an_toan",loai_canh_bao="LOGIN_FAILED",muc_do="LOW",endpoint="/api/v1/auth/login",
                     ip_bam=hashlib.sha256(f"synthetic-unknown-login-{i}".encode()).hexdigest(),
                     chi_tiet=dump({"synthetic":True,"unknown_email":f"unknown-{i}@example.invalid"}),
                     da_xu_ly=i%3==0,
                     thoi_diem=datetime(self.year,1,3,9)+timedelta(seconds=self.rng.randrange(360*86400)))

    def build(self):
        self.build_catalog()
        self.build_users()
        self.build_supporting_data()
        self.build_orders()
        self.budget_stock()
        self.build_events()
        self.build_qr_and_audit()
        self.adjust_signups()
        return self

    def budget_stock(self):
        movements=defaultdict(list)
        for line in self.rows["chi_tiet_don"]:
            m=self.meta[line["ma_don_hang"]-1]
            movements[line["ma_hop_qua"]].append((m["created"],-line["so_luong"]))
            if m["cancelled"]:
                movements[line["ma_hop_qua"]].append((m["cancelled"],line["so_luong"]))
        for p in self.rows["hop_qua"]:
            running=minimum=0
            for _,change in sorted(movements[p["ma_hop_qua"]]):
                running+=change
                minimum=min(minimum,running)
            # Cover peak simultaneous reservations, not only eventual net sales.
            opening=max(p["ton_kho"]-running,-minimum)
            p["ton_kho"]=opening+running

    def adjust_signups(self):
        # Registration varies and always precedes the first observed action.
        first = {u["ma_nguoi_dung"]:self.snapshot for u in self.rows["nguoi_dung"]}
        for table in ["don_hang","nhat_ky_hanh_vi","nhat_ky_an_toan","thiet_ke_ca_nhan",
                      "giao_dich_premium", "muc_gio_hang", "ban_nhap_dat_hang"]:
            for row in self.rows[table]:
                uid=row.get("ma_nguoi_dung")
                stamp=row.get("ngay_tao",row.get("thoi_diem"))
                if uid and stamp:
                    first[uid]=min(first[uid],stamp)
        for u in self.rows["nguoi_dung"]:
            earliest=first[u["ma_nguoi_dung"]]
            u["ngay_tao"]=max(self.created+timedelta(minutes=self.rng.randrange(60)),
                                earliest-timedelta(days=self.rng.randint(2,45),minutes=self.rng.randrange(1440)))
            u["ngay_cap_nhat"]=min(self.snapshot,max(u["ngay_tao"],earliest))


def sql_value(value) -> str:
    if value is None: return "NULL"
    if isinstance(value,bool): return "1" if value else "0"
    if isinstance(value,(int,Decimal)): return str(value)
    if isinstance(value,(dict,list)): value = dump(value)
    if isinstance(value,(datetime,date)): value = value.isoformat(sep=" ") if isinstance(value,datetime) else value.isoformat()
    # Hex literals avoid sql_mode / quote / backslash ambiguity and preserve Vietnamese.
    return "CONVERT(0x"+str(value).encode("utf-8").hex()+" USING utf8mb4)"


def seed_sql(ds: Dataset) -> str:
    database = ds.config["database"]
    if not re.fullmatch(r"corporate_gifting_m13_[a-zA-Z0-9_]+",database):
        raise ValueError("Seed import is restricted to a dedicated corporate_gifting_m13_* database")
    lines = ["-- SYNTHETIC M1.3. Never a real business report. No external APIs are called.",
             "SET NAMES utf8mb4;", "DELIMITER $$", "CREATE PROCEDURE m13_import_fixture()", "BEGIN",
             "DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; RESIGNAL; END;",
             f"IF DATABASE() IS NULL OR DATABASE() <> '{database}' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Wrong database: use the dedicated M1.3 fixture schema'; END IF;",
             "START TRANSACTION;"]
    for table in table_order(ds.schema):
        lines.append(f"IF EXISTS(SELECT 1 FROM `{table}` LIMIT 1) THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='M1.3 requires empty tables; nothing was deleted'; END IF;")
    for table in table_order(ds.schema):
        rows = ds.rows[table]
        if not rows: continue
        columns = list(ds.schema[table]["columns"])
        for offset in range(0,len(rows),100):
            lines.append(f"INSERT INTO `{table}` ("+",".join(f"`{c}`" for c in columns)+") VALUES\n"+
                         ",\n".join("("+",".join(sql_value(r[c]) for c in columns)+")" for r in rows[offset:offset+100])+";")
    lines += ["COMMIT;", "END$$", "DELIMITER ;", "CALL m13_import_fixture();", "DROP PROCEDURE m13_import_fixture;"]
    return "\n".join(lines)+"\n"


def write_csv(path: Path, rows: list[dict], fields=None):
    path.parent.mkdir(parents=True,exist_ok=True)
    fields = fields or (list(rows[0]) if rows else [])
    with path.open("w",encoding="utf-8-sig",newline="") as f:
        writer = csv.DictWriter(f,fieldnames=fields)
        writer.writeheader()
        for row in rows:
            writer.writerow({k:dump(v) if isinstance(v,(dict,list)) else serial(v) if isinstance(v,(date,datetime,Decimal)) else v for k,v in row.items()})


def customer_statistics(ds) -> list[dict]:
    buyers={o["ma_nguoi_dung"] for o in ds.rows["don_hang"]}
    rows=[]
    for role,label in [("KHACH_HANG","Khách hàng cá nhân"),("DOANH_NGHIEP","Khách hàng doanh nghiệp")]:
        accounts=sum(u["vai_tro"]==role for u in ds.rows["nguoi_dung"])
        with_orders=sum(u["vai_tro"]==role and u["ma_nguoi_dung"] in buyers for u in ds.rows["nguoi_dung"])
        rows.append({"vai_tro":role,"dien_giai":label,"so_tai_khoan":accounts,
                     "co_don":with_orders,"chua_co_don":accounts-with_orders})
    return rows


def export(ds: Dataset, output: Path):
    from validate import validate
    checks = validate(ds)
    output.mkdir(parents=True,exist_ok=True)
    fixture = output/"fixture"
    fixture.mkdir(exist_ok=True)
    (fixture/"seed.sql").write_text(seed_sql(ds),encoding="utf-8",newline="\n")
    # Schema creation belongs to real Hibernate mappings, not the Python annotation reader.
    obsolete_schema=fixture/"schema.sql"
    if obsolete_schema.is_file():
        obsolete_schema.unlink()
    # Raw per-table CSV duplicates are unnecessary: SQL imports, JSON validates, CSVs summarize.
    for table in ds.schema:
        obsolete = fixture/(table+".csv")
        if obsolete.is_file():
            obsolete.unlink()
    for name in ["mysql_verification.json","backend_verification.json","studio_verification.json","unit_tests.txt"]:
        stale = output/name
        if stale.is_file():
            stale.unlink()
    (fixture/"dataset.json").write_text(dump({"config":ds.config,"tables":ds.rows,"order_timeline":ds.meta})+"\n",encoding="utf-8",newline="\n")
    write_csv(output/"order_timeline.csv",ds.meta)
    write_csv(output/"table_counts.csv",[{"table":t,"rows":len(rows)} for t,rows in ds.rows.items()])
    write_csv(output/"order_status.csv",[{"status":s,"orders":n} for s,n in Counter(o["trang_thai"] for o in ds.rows["don_hang"]).items()])
    write_csv(output/"funnel.csv",[{"event":e,"events":sum(r["loai_su_kien"]==e for r in ds.rows["nhat_ky_hanh_vi"])} for e in EVENTS])
    monthly=[]
    for month in range(1,13):
        os=[o for o in ds.rows["don_hang"] if o["ngay_tao"].month==month]
        paid=[o for o in os if o["trang_thai"] in PAID]
        monthly.append({"month":f"{ds.year}-{month:02}","orders_created":len(os),"paid_orders":len(paid),
                        "paid_order_value":sum((o["tong_thanh_toan"] for o in paid),D(0)),
                        "paid_merchandise_net":sum((o["tam_tinh"]-o["giam_theo_so_luong"]-o["giam_voucher"] for o in paid),D(0))})
    write_csv(output/"monthly.csv",monthly)
    write_csv(output/"customers.csv",customer_statistics(ds))
    write_csv(output/"order_occasion.csv",[{"occasion":key,"orders":sum(m["group"]==key for m in ds.meta)} for key,*_ in GROUPS])
    write_csv(output/"shipments.csv",[{"points":n,"orders":count} for n,count in sorted(Counter(m["points"] for m in ds.meta).items())])
    write_csv(output/"utm.csv",[{"source":source,"orders":sum(o["nguon_utm"]==source for o in ds.rows["don_hang"]),
                                "paid_orders":sum(o["nguon_utm"]==source and o["trang_thai"] in PAID for o in ds.rows["don_hang"])}
                               for source in ["google","facebook","email","direct"]])
    product_report=[]
    for p in ds.rows["hop_qua"]:
        ls=[l for l in ds.rows["chi_tiet_don"] if l["ma_hop_qua"]==p["ma_hop_qua"]]
        committed=sum(l["so_luong"] for l in ls if ds.rows["don_hang"][l["ma_don_hang"]-1]["trang_thai"]!="CANCELLED")
        product_report.append({"product_id":p["ma_hop_qua"],"name":p["ten_hop_qua"],"order_lines":len(ls),
                               "boxes_ordered":sum(l["so_luong"] for l in ls),"boxes_sold_or_reserved":committed,
                               "opening_stock_assumption":p["ton_kho"]+committed,"remaining_stock":p["ton_kho"]})
    write_csv(output/"products.csv",product_report)
    write_csv(output/"qr_summary.csv",[{
        "issued_codes":len(ds.rows["ma_qr_loi_chuc"]),
        "active_codes":sum(q["da_kich_hoat"] for q in ds.rows["ma_qr_loi_chuc"]),
        "unique_scanned_codes":len({s["ma_qr"] for s in ds.rows["luot_quet_qr"]}),
        "normal_scans":sum(not s["nghi_ngo_spam"] for s in ds.rows["luot_quet_qr"]),
        "suspicious_scans":sum(s["nghi_ngo_spam"] for s in ds.rows["luot_quet_qr"])}])
    write_csv(output/"security_summary.csv",[{"alert":k,"events":v} for k,v in Counter(a["loai_canh_bao"] for a in ds.rows["nhat_ky_an_toan"]).items()])
    write_csv(output/"allocation_summary.csv",[{
        "orders":len(ds.rows["don_hang"]), "allocation_rows":len(ds.rows["phan_bo_giao_hang"]),
        "allocated_boxes":sum(a["so_luong"] for a in ds.rows["phan_bo_giao_hang"]),
        "multi_line_multi_point_orders":sum(m["points"]>1 and sum(l["ma_don_hang"]==m["order_id"] for l in ds.rows["chi_tiet_don"])>1 for m in ds.meta),
        "paid_distinct_orders":sum(o["trang_thai"] in PAID for o in ds.rows["don_hang"]),
        "paid_order_value":sum((o["tong_thanh_toan"] for o in ds.rows["don_hang"] if o["trang_thai"] in PAID),D(0))}])
    asset_report=[]
    for t,col,idcol in [("hop_qua","anh_dai_dien_url","ma_hop_qua"),("mau_thiep","anh_xem_truoc_url","ma_mau_thiep")]:
        asset_report.extend({"table":t,"id":r[idcol],"field":col,"status":"NOT_PROVIDED","url":r[col],
                             "note":"Chờ tài nguyên được bàn giao; không tạo đường dẫn ảnh không tồn tại"} for r in ds.rows[t])
    write_csv(output/"asset_dependencies.csv",asset_report)
    from validate import validate_reports
    report_checks=validate_reports(ds,output)
    backend_files=["service/order/PricingCalculator.java","service/order/ShippingCalculator.java",
                   "service/marketing/VoucherService.java","service/order/OrderService.java"]
    baseline=ROOT/"src/backend/src/main/java/vn/quatangviet/backend"
    contracts={p:hashlib.sha256((baseline/p).read_bytes().replace(b"\r\n",b"\n")).hexdigest() for p in backend_files}
    summary={"synthetic":True,"year":ds.year,"snapshot":ds.snapshot,"simulated_from":ds.config["simulated_from"],
             "backend_contract_sha256":contracts,
             "backend_contract_hash_normalization":"UTF-8 bytes with CRLF normalized to LF",
             "checks":checks,"report_checks":report_checks,"counts":{t:len(rows) for t,rows in ds.rows.items()},"mysql_verified":False,
             "task_status":"IN_PROGRESS",
             "pending":["Nội dung và hiển thị trình duyệt của 35 mẫu thiệp chưa được nghiệm thu; kết quả kiểm chứng cấu trúc nằm riêng trong studio_verification.json.",
                        "Ảnh sản phẩm/thumbnail chưa được cung cấp; đây là phụ thuộc tài nguyên, không tự thực hiện giao diện trong M1.3."],
             "visual_assets_complete":False,"demo_login_credential":"M13Demo2026! (local synthetic data only)",
             "notes":["Mọi dữ liệu đều giả lập, không phải doanh thu thực tế.",
                      "Ngày 29–31/12 được mô phỏng theo yêu cầu.",
                      "Tài khoản dùng mật khẩu demo công khai, lưu BCrypt; API bên ngoài không được gọi.",
                      "Thumbnail/ảnh sản phẩm chưa được cung cấp, xem asset_dependencies.csv.",
                      "Cần check_backend.py hoặc --backend-jar để kiểm chứng schema Hibernate và bộ tính tiền thật."]}
    (output/"validation.json").write_text(dump(summary)+"\n",encoding="utf-8")
    paid_value=sum((o["tong_thanh_toan"] for o in ds.rows["don_hang"] if o["trang_thai"] in PAID),D(0))
    md=["# M1.3 — Thống kê dữ liệu giả lập", "",f"Năm {ds.year}; chốt {ds.snapshot.isoformat()}. TẤT CẢ là dữ liệu giả lập.",
        "Ngày 29–31/12 được mô phỏng; không diễn giải là dữ liệu quan sát thực tế.","",
        "| Bảng | Bản ghi |","|---|---:|"]
    md += [f"| {t} | {len(rows)} |" for t,rows in ds.rows.items()]
    md += ["",f"Giá trị 415 đơn đã thanh toán (gồm ship/Premium, đã trừ giảm giá): {paid_value:,.2f} VND.",
           "Đây là giá trị đơn mẫu, không phải doanh thu ghi nhận kế toán.","",
           "Trạng thái M1.3: ĐANG THỰC HIỆN, chưa nghiệm thu toàn bộ.",
           "Kiểm tra Python và đối chiếu CSV đã đạt. Xem mysql_verification.json và backend_verification.json sau khi chạy kiểm chứng.",
           "35 JSON mẫu thiệp dùng cấu trúc Studio v1; chạy check_studio.mjs để đối chiếu parser/serialize thực tế. Nội dung và hiển thị trình duyệt chưa nghiệm thu.",
           "Ảnh/thumbnail là phụ thuộc còn thiếu, xem asset_dependencies.csv; không coi giao diện là đã nghiệm thu.",
           "", "Các CSV thống kê: monthly, customers, order_status, order_occasion, funnel, utm, shipments, products, qr_summary, security_summary, table_counts.",
           "order_timeline.csv lưu các mốc mô phỏng ngoài schema để kiểm toán thời gian; không thêm cột backend."]
    (output/"README.md").write_text("\n".join(md)+"\n",encoding="utf-8")
    return summary


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config",type=Path,default=HERE/"config.json")
    parser.add_argument("--output",type=Path,default=ROOT/"data/exports/m1-3-2026")
    args=parser.parse_args()
    config=json.loads(args.config.read_text(encoding="utf-8-sig"))
    ds=Dataset(config).build()
    summary=export(ds,args.output.resolve())
    print(dump({"output":str(args.output.resolve()),"counts":summary["counts"],"checks":summary["checks"]}))


if __name__=="__main__":
    main()
