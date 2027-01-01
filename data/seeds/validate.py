"""Independent semantic checks for M1.3 fixtures, both before and after export."""
from __future__ import annotations

import argparse
import csv
import json
import re
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path

from schema import read_schema

PAID = {"PAID", "PREPARING", "SHIPPING", "DELIVERED"}


def validate(ds) -> dict:
    passed = 0

    def check(condition, message):
        nonlocal passed
        if not condition:
            raise ValueError(message)
        passed += 1

    tables, schema = ds.rows, ds.schema
    check(set(tables)==set(schema), "Dataset table set differs from current mappings")
    ids = {t:{(r[schema[t]["pk"]] if schema[t]["pk"] else tuple(r[k] for k in schema[t]["key"])):r
              for r in rows} for t,rows in tables.items()}
    for table, rows in tables.items():
        check(len(ids[table])==len(rows),f"Duplicate primary key in {table}")
        for name,c in schema[table]["columns"].items():
            if c["unique"]:
                values=[str(r[name]).casefold() for r in rows if r[name] is not None]
                check(len(values)==len(set(values)),f"Duplicate unique value: {table}.{name}")
        for row in rows:
            check(set(row)==set(schema[table]["columns"]),f"Schema fields differ: {table}")
            for name,c in schema[table]["columns"].items():
                value=row[name]
                check(value is not None or c["nullable"],f"NULL required field: {table}.{name}")
                if value is None:
                    continue
                if c["reference"]:
                    check(value in ids[c["reference"]],f"Broken foreign key: {table}.{name}={value}")
                elif c["definition"]=="JSON":
                    check(isinstance(value,(dict,list)),f"Invalid JSON: {table}.{name}")
                elif c["kind"]=="String" and not c["definition"]:
                    check(isinstance(value,str) and len(value)<=c["length"],f"Text length/type: {table}.{name}")
                elif c["kind"]=="BigDecimal":
                    check(isinstance(value,Decimal),f"Decimal expected: {table}.{name}")
                    check(value==value.quantize(Decimal(1).scaleb(-c["scale"])),f"Decimal scale: {table}.{name}")
                    check(abs(value)<Decimal(10)**(c["precision"]-c["scale"]),f"Decimal overflow: {table}.{name}")
                elif c["kind"] in {"Integer","Long","int","long"}:
                    check(isinstance(value,int) and not isinstance(value,bool),f"Integer expected: {table}.{name}")
                elif c["kind"] in {"Boolean","boolean"}:
                    check(isinstance(value,bool),f"Boolean expected: {table}.{name}")
                elif c["kind"]=="LocalDateTime":
                    check(isinstance(value,datetime),f"Datetime expected: {table}.{name}")
                    future_plan = name in {"het_han_luc", "han_thanh_toan", "bat_dau_luc"}
                    check(ds.start <= value and (future_plan or value <= ds.snapshot),
                          f"Actual timestamp outside snapshot: {table}.{name}={value}")
    expected={"hop_qua":70,"mau_thiep":35,"nguoi_dung":150,"don_hang":450,
              "nhat_ky_hanh_vi":6000,"luot_quet_qr":ds.config["counts"]["scans"],
              "nhat_ky_an_toan":ds.config["counts"]["audit_logs"]}
    for table,count in expected.items():
        check(len(tables[table])==count,f"Count mismatch {table}")
    check(Counter(o["trang_thai"] for o in tables["don_hang"])==ds.config["statuses"],"Wrong order statuses")
    check(Counter(e["loai_su_kien"] for e in tables["nhat_ky_hanh_vi"])==ds.config["events"],"Wrong funnel counts")
    products,users,designs=ids["hop_qua"],ids["nguoi_dung"],ids["thiet_ke_ca_nhan"]
    for template in tables["mau_thiep"]:
        body=template["du_lieu_canvas_mau"]
        check(body["version"]==1 and (body["width"],body["height"])==(1200,750), "Unsupported Studio template format")
        check(body["templateId"]==template["ma_mau_thiep"] and bool(body["title"]["text"])
              and bool(body["body"]["text"]), "Missing Studio text/template identity")
    for design in designs.values():
        check(design["du_lieu_canvas"]["templateId"]==design["ma_mau_thiep"], "Design/template mismatch")
    for user in users.values():
        check(user["vai_tro"] in {"KHACH_HANG","DOANH_NGHIEP"},"Unknown role in user fixture")
        check(bool(re.fullmatch(r'\$2[aby]\$10\$[./A-Za-z0-9]{53}',user["mat_khau_bam"])),"Fixture password is not BCrypt cost 10")
        check(bool(re.fullmatch(r'0[35789][0-9]{8}',user["so_dien_thoai"] or '')),"Missing or invalid fixture registration phone")
    check(Counter(ids["danh_muc"][p["ma_danh_muc"]]["dip_le"] for p in products.values())==
          {"tet":20,"noel":10,"womens_day":10,"mid_autumn":10,"teachers_day":10,"default":10},"Wrong catalogue distribution")
    check(all(p["ton_kho"]>=0 and p["gia_co_ban"]>0 for p in products.values()),"Invalid stock/price")
    tiers=defaultdict(list)
    for t in tables["chiet_khau_so_luong"]:
        tiers[t["ma_hop_qua"]].append((t["so_luong_toi_thieu"],int(t["phan_tram_giam"])))
    check(all(sorted(tiers[p])==[(10,5),(30,10),(100,15)] for p in products),"Wrong discount tiers")
    lines_by_order,ships_by_order,payments_by_order=defaultdict(list),defaultdict(list),defaultdict(list)
    for line in tables["chi_tiet_don"]: lines_by_order[line["ma_don_hang"]].append(line)
    for shipment in tables["diem_giao_hang"]: ships_by_order[shipment["ma_don_hang"]].append(shipment)
    for payment in tables["thanh_toan"]: payments_by_order[payment["ma_don_hang"]].append(payment)
    check({l["ma_hop_qua"] for l in tables["chi_tiet_don"]}==set(products),"Some products are never ordered")
    meta={m["order_id"]:m for m in ds.meta}
    check(set(meta)==set(ids["don_hang"]) and len(meta)==len(ds.meta),"Missing or duplicate timeline records")
    used_vouchers=Counter()
    for order in tables["don_hang"]:
        oid=order["ma_don_hang"]
        lines,ships=lines_by_order[oid],ships_by_order[oid]
        check(bool(lines) and bool(ships),f"Order lacks lines/shipments: {oid}")
        check(users[order["ma_nguoi_dung"]]["ngay_tao"]<order["ngay_tao"],f"Order predates signup: {oid}")
        qty=Counter()
        for line in lines:
            qty[line["ma_hop_qua"]]+=line["so_luong"]
            check(line["so_luong"]>0,f"Nonpositive quantity: {oid}")
        subtotal=discount=premium=Decimal(0)
        raw_premium=Decimal(0)
        running_qty,allocated_discount=Counter(),Counter()
        for line in lines:
            pid=line["ma_hop_qua"]
            q=qty[pid]
            percent=15 if q>=100 else 10 if q>=30 else 5 if q>=10 else 0
            gross=line["don_gia"]*line["so_luong"]
            running_qty[pid]+=line["so_luong"]
            cumulative_gross=line["don_gia"]*running_qty[pid]
            total_decrease=min((cumulative_gross*percent/100).quantize(Decimal(1),rounding=ROUND_HALF_UP),
                               max(Decimal(0),cumulative_gross-running_qty[pid]))
            decrease=total_decrease-allocated_discount[pid]
            allocated_discount[pid]=total_decrease
            check(line["phan_tram_giam"]==percent,f"Discount grouped incorrectly: {oid}")
            check(line["don_gia"]==products[pid]["gia_co_ban"],f"Unit price mismatch: {oid}")
            subtotal+=gross
            discount+=decrease
            if line["ma_thiet_ke"]:
                d=designs[line["ma_thiet_ke"]]
                check(d["ma_hop_qua"]==pid and d["ma_nguoi_dung"]==order["ma_nguoi_dung"],f"Design ownership/product mismatch: {oid}")
                check(d["ngay_tao"]<=order["ngay_tao"],f"Design created after order: {oid}")
                raw_premium+=d["phu_phi_premium"]*line["so_luong"]
            premium+=line["phu_phi_premium"]
            check(line["thanh_tien"]==gross-decrease+line["phu_phi_premium"],f"Line total mismatch: {oid}")
        member=any(p["ma_nguoi_dung"]==order["ma_nguoi_dung"] and p["bat_dau_luc"] is not None
                   and p["bat_dau_luc"]<=order["ngay_tao"]<p["het_han_luc"] for p in tables["giao_dich_premium"])
        free=member or subtotal-discount>=10000000
        check(order["tam_tinh"]==subtotal and order["giam_theo_so_luong"]==discount,f"Order discount/subtotal mismatch: {oid}")
        check(order["mien_phi_premium"]==free and premium==(0 if free else raw_premium)==order["tong_phu_phi_premium"],f"Premium threshold mismatch: {oid}")
        check(sum(s["so_hop_giao"] for s in ships)==sum(qty.values()),f"Allocation mismatch: {oid}")
        for s in ships:
            check(s["so_hop_giao"]>0 and -90<=s["vi_do"]<=90 and -180<=s["kinh_do"]<=180,f"Invalid shipment: {oid}")
            part=(s["khoang_cach_km"]*2500).quantize(Decimal(1),rounding=ROUND_HALF_UP)
            fee=Decimal(25000)+min(part,180000)+5000*(s["so_hop_giao"]-1)
            check(s["phi_van_chuyen"]==fee,f"Shipping fee mismatch: {oid}")
            expected_state=order["trang_thai"] if order["trang_thai"] in {"DELIVERED","SHIPPING","CANCELLED"} else "PENDING"
            check(s["trang_thai_giao"]==expected_state,f"Shipment status mismatch: {oid}")
        shipping=sum(s["phi_van_chuyen"] for s in ships)
        check(order["tong_phi_ship"]==shipping,f"Order ship mismatch: {oid}")
        voucher_discount=Decimal(0)
        if order["ma_voucher"]:
            v=ids["ma_giam_gia"][order["ma_voucher"]]
            merchandise=subtotal-discount
            check(v["ngay_bat_dau"]<=order["ngay_tao"]<=v["ngay_het_han"] and merchandise>=v["don_toi_thieu"],f"Inapplicable voucher: {oid}")
            voucher_discount=min(merchandise,
                min((merchandise*v["gia_tri_giam"]/100).quantize(Decimal(1),rounding=ROUND_HALF_UP),v["giam_toi_da"])
                if v["loai_giam"]=="PERCENT" else v["gia_tri_giam"])
            if order["trang_thai"]!="CANCELLED": used_vouchers[v["ma_voucher"]]+=1
        check(order["giam_voucher"]==voucher_discount,f"Voucher base mismatch: {oid}")
        check(order["tong_thanh_toan"]==max(Decimal(0),subtotal-discount-voucher_discount+premium+shipping),f"Grand total mismatch: {oid}")
        check(len(payments_by_order[oid])==1,f"Unexpected payment attempts: {oid}")
        p=payments_by_order[oid][0]
        paid=order["trang_thai"] in PAID
        check(p["so_tien"]==order["tong_thanh_toan"] and (p["trang_thai"]=="PAID")==paid,f"Payment mismatch: {oid}")
        check((p["thoi_diem_thanh_toan"] is not None)==paid,f"Payment timestamp mismatch: {oid}")
        check(p["trang_thai"]==("PAID" if paid else "FAILED" if order["trang_thai"]=="CANCELLED" else "PENDING"),f"Payment attempt status mismatch: {oid}")
        check(p["chu_ky_hmac_hop_le"]==paid and p["du_lieu_phan_hoi"].get("signature_result_is_simulated") is True,
              f"Synthetic payment scenario/signature flag mismatch: {oid}")
        if paid: check(p["ngay_tao"]<=p["thoi_diem_thanh_toan"]<=order["ngay_tao"]+timedelta(minutes=15),f"Payment chronology: {oid}")
        m=meta[oid]
        check(m["created"]==order["ngay_tao"] and m["user_id"]==order["ma_nguoi_dung"] and
              m["status"]==order["trang_thai"] and m["paid"]==p["thoi_diem_thanh_toan"],f"Timeline disagrees with persisted data: {oid}")
        if paid:
            check(m["created"]<m["paid"]<m["preparing"]<m["dispatched"]<m["delivery"]<m["gift"],f"Lifecycle chronology: {oid}")
        if order["trang_thai"]=="DELIVERED": check(m["delivery"]<=ds.snapshot,f"Delivered in future: {oid}")
        elif order["trang_thai"]=="SHIPPING": check(m["dispatched"]<=ds.snapshot<m["delivery"],f"Shipping snapshot: {oid}")
        elif order["trang_thai"]=="PREPARING": check(m["preparing"]<=ds.snapshot<m["dispatched"],f"Preparing snapshot: {oid}")
        elif order["trang_thai"]=="PAID": check(m["paid"]<=ds.snapshot<m["preparing"],f"Paid snapshot: {oid}")
        elif order["trang_thai"]=="PENDING": check(m["created"]<=ds.snapshot<m["deadline"],f"Expired pending fixture: {oid}")
        elif order["trang_thai"]=="CANCELLED": check(m["created"]<m["cancelled"]<m["preparing"] and m["paid"] is None,f"Cancellation chronology: {oid}")
        check(order["thoi_diem_huy"]==m["cancelled"], f"Cancellation timestamp mismatch: {oid}")
        if order["huy_tu_dong"]:
            check(order["trang_thai"]=="CANCELLED" and m["cancelled"]==m["deadline"], f"Automatic expiry mismatch: {oid}")
        if m["group"]!="default":
            anchor=date.fromisoformat(ds.config["holidays"][m["group"]])
            check(m["delivery"].date()<=m["gift"].date()<=anchor,f"Late seasonal gift: {oid}")
        for label in ["preparing","dispatched","delivery"]:
            day=m[label].date()
            check(day.weekday()<5,f"Operational action on weekend: {oid}/{label}")
            check(not any(date.fromisoformat(a)<=day<=date.fromisoformat(b) for a,b in ds.config["closed_ranges"]),f"Operational action during closure: {oid}/{label}")
        if users[order["ma_nguoi_dung"]]["vai_tro"]=="DOANH_NGHIEP":
            check(m["gift"].weekday()<5,f"Corporate gift event on weekend: {oid}")
    for v in tables["ma_giam_gia"]:
        check(v["so_luot_da_dung"]==used_vouchers[v["ma_voucher"]]<v["so_luot_toi_da"],"Voucher usage count mismatch")
    check(len({o["ngay_tao"].month for o in tables["don_hang"]})==12,"Orders do not span all 12 months")
    buyers={o["ma_nguoi_dung"] for o in tables["don_hang"]}
    check(len(buyers)==120 and sum(u<=100 for u in buyers)==80,"Wrong buyer/nonbuyer split")
    check(max(len(v) for v in ships_by_order.values())>3,"Multi-address examples are missing")
    by_line,by_point,pairs=Counter(),Counter(),set()
    for allocation in tables["phan_bo_giao_hang"]:
        line=ids["chi_tiet_don"][allocation["ma_dong_don"]]
        point=ids["diem_giao_hang"][allocation["ma_diem_giao"]]
        pair=(allocation["ma_diem_giao"],allocation["ma_dong_don"])
        check(pair not in pairs and allocation["so_luong"]>0, "Duplicate/nonpositive shipment allocation")
        check(line["ma_don_hang"]==point["ma_don_hang"], "Shipment allocation crosses orders")
        pairs.add(pair)
        by_line[allocation["ma_dong_don"]]+=allocation["so_luong"]
        by_point[allocation["ma_diem_giao"]]+=allocation["so_luong"]
    check(all(by_line[k]==r["so_luong"] for k,r in ids["chi_tiet_don"].items()), "Line allocation quantity mismatch")
    check(all(by_point[k]==r["so_hop_giao"] for k,r in ids["diem_giao_hang"].items()), "Point allocation quantity mismatch")
    recipient_labels={"BAN_BE","CAP_TREN","DOI_TAC","GIA_DINH","KHACH_HANG","NGUOI_YEU","NHAN_VIEN","THAY_CO"}
    check({r["ma_hop_qua"] for r in tables["hop_qua_doi_tuong"]}==set(products), "Missing product recipient labels")
    check(all(r["doi_tuong"] in recipient_labels for r in tables["hop_qua_doi_tuong"]), "Unknown recipient label")
    for p in tables["giao_dich_premium"]:
        check(p["so_tien"]==99000 and users[p["ma_nguoi_dung"]]["ngay_tao"]<p["ngay_tao"], "Premium price/signup mismatch")
        if p["thanh_toan_luc"] is None:
            check(p["bat_dau_luc"] is None and p["het_han_luc"] is None, "Unpaid membership activated")
        else:
            check(p["ngay_tao"]<p["thanh_toan_luc"]<=p["han_thanh_toan"] and
                  p["bat_dau_luc"]>=p["thanh_toan_luc"] and (p["het_han_luc"]-p["bat_dau_luc"]).days==30,
                  "Premium lifecycle mismatch")
    premium_by_user=defaultdict(list)
    for purchase in tables["giao_dich_premium"]:
        if purchase["thanh_toan_luc"] is not None:
            premium_by_user[purchase["ma_nguoi_dung"]].append(purchase)
    for purchases in premium_by_user.values():
        previous_end=None
        for purchase in sorted(purchases,key=lambda p:p["thanh_toan_luc"]):
            expected_start=max(purchase["thanh_toan_luc"],previous_end) if previous_end else purchase["thanh_toan_luc"]
            check(purchase["bat_dau_luc"]==expected_start, "Premium renewal does not extend the previous expiry")
            check(purchase["het_han_luc"]==expected_start+timedelta(days=30), "Premium renewal duration mismatch")
            previous_end=purchase["het_han_luc"]
    for uid in users:
        addresses=[a for a in tables["dia_chi_giao_hang"] if a["ma_nguoi_dung"]==uid]
        check(sum(a["mac_dinh"] is True for a in addresses)==1 and all(a["mac_dinh"] in {True,None} for a in addresses), "Address default mismatch")
    for draft in tables["ban_nhap_dat_hang"]:
        cart=[c for c in tables["muc_gio_hang"] if c["ma_nguoi_dung"]==draft["ma_nguoi_dung"]]
        check(len(cart)==len(draft["du_lieu"]["items"])==1, "Draft cart snapshot mismatch")
        item=draft["du_lieu"]["items"][0]
        check(item["maMucGioHang"]==cart[0]["ma_muc_gio_hang"] and item["soLuong"]==cart[0]["so_luong"] and
              Decimal(str(item["donGia"]))==products[cart[0]["ma_hop_qua"]]["gia_co_ban"], "Draft item changed")
        check((draft["het_han_luc"]-draft["ngay_cap_nhat"]).total_seconds()==43200, "Draft expiry mismatch")
    movements=defaultdict(list)
    for line in tables["chi_tiet_don"]:
        m=meta[line["ma_don_hang"]]
        movements[line["ma_hop_qua"]].append((m["created"],-line["so_luong"]))
        if m["cancelled"]:
            movements[line["ma_hop_qua"]].append((m["cancelled"],line["so_luong"]))
    for pid,events in movements.items():
        opening=products[pid]["ton_kho"]-sum(change for _,change in events)
        stock=opening
        for _,change in sorted(events):
            stock+=change
            check(stock>=0,f"Insufficient stock for temporary reservation: {pid}")
        check(stock==products[pid]["ton_kho"],f"Closing inventory mismatch: {pid}")
    sessions=defaultdict(list)
    for e in tables["nhat_ky_hanh_vi"]: sessions[e["ma_phien"]].append(e)
    check(len(sessions)==2000,"Wrong session target")
    purchases=Counter()
    for sid,events in sessions.items():
        by_kind={e["loai_su_kien"]:e for e in events}
        check(len(by_kind)==len(events),f"Duplicate event in simplified session: {sid}")
        check("page_view" in by_kind,f"Session lacks entry: {sid}")
        check(len({(e["ma_nguoi_dung"],e["utm_source"],e["utm_medium"],e["utm_campaign"],e["loai_thiet_bi"]) for e in events})==1,f"Session identity/UTM mismatch: {sid}")
        for e in events:
            check(e["loai_thiet_bi"] in {"desktop","mobile","tablet"}, "Unknown analytics device")
            if e["loai_su_kien"] in {"page_view","begin_checkout"}:
                check(e["ma_doi_tuong"] is None, "Entry/checkout must not contain an object ID")
            if e["ma_nguoi_dung"]:
                check(users[e["ma_nguoi_dung"]]["ngay_tao"]<=e["thoi_diem"],f"Event before signup: {sid}")
        for a,b in [("page_view","product_view"),("product_view","open_editor"),("product_view","add_to_cart"),
                    ("add_to_cart","begin_checkout"),("begin_checkout","purchase")]:
            if b in by_kind:
                check(a in by_kind and by_kind[a]["thoi_diem"]<by_kind[b]["thoi_diem"],f"Funnel chronology: {sid}/{b}")
        ordered=sorted(events,key=lambda e:e["thoi_diem"])
        check(all((b["thoi_diem"]-a["thoi_diem"]).total_seconds()<=1800 for a,b in zip(ordered,ordered[1:])), "Expired analytics session")
        if "purchase" in by_kind:
            e=by_kind["purchase"]
            o=ids["don_hang"][e["ma_doi_tuong"]]
            check(o["trang_thai"] in PAID and o["ma_nguoi_dung"]==e["ma_nguoi_dung"] and o["nguon_utm"]==e["utm_source"],f"Purchase ownership/source mismatch: {sid}")
            check(e["thoi_diem"]==payments_by_order[o["ma_don_hang"]][0]["thoi_diem_thanh_toan"],f"Purchase/payment time mismatch: {sid}")
            purchases[o["ma_don_hang"]]+=1
    check(len(purchases)==415 and all(n==1 for n in purchases.values()),"Wrong unique purchases")
    for qr in tables["ma_qr_loi_chuc"]:
        o=ids["don_hang"][qr["ma_don_hang"]]
        check(qr["da_kich_hoat"]==(o["trang_thai"] in PAID),"QR activation mismatch")
        if qr["da_kich_hoat"]:
            check(qr["ngay_kich_hoat"]==payments_by_order[o["ma_don_hang"]][0]["thoi_diem_thanh_toan"],"QR activation time mismatch")
    for scan in tables["luot_quet_qr"]:
        qr=ids["ma_qr_loi_chuc"][scan["ma_qr"]]
        check(qr["da_kich_hoat"] and qr["ngay_kich_hoat"]<=scan["thoi_diem_quet"]<=ds.snapshot,"Invalid scan time")
        check(meta[qr["ma_don_hang"]]["delivery"]<=scan["thoi_diem_quet"],"Recipient scan predates delivery")
    recent=defaultdict(list)
    for scan in sorted(tables["luot_quet_qr"],key=lambda s:s["thoi_diem_quet"]):
        key=scan["ma_qr"],scan["ip_bam"]
        timestamps=recent[key]
        prior=sum(0<(scan["thoi_diem_quet"]-t).total_seconds()<60 for t in timestamps)
        check(prior<10 and scan["nghi_ngo_spam"]==(prior>=5),"QR spam flag differs from GreetingService thresholds")
        timestamps.append(scan["thoi_diem_quet"])
    check(Counter(a["loai_canh_bao"] for a in tables["nhat_ky_an_toan"])==
          {"LOGIN_FAILED":70,"LOGIN_BRUTE_FORCE":10,"QR_SCAN_SPAM":20},"Wrong security scenarios")
    for audit in tables["nhat_ky_an_toan"]:
        if audit["loai_canh_bao"]=="QR_SCAN_SPAM":
            details=json.loads(audit["chi_tiet"])
            previous=recent[details["qr_id"],audit["ip_bam"]]
            check(sum(0<(audit["thoi_diem"]-t).total_seconds()<60 for t in previous)==10,"QR block lacks 10 recent accepted scans")
        if audit["loai_canh_bao"]=="LOGIN_BRUTE_FORCE":
            previous=[a for a in tables["nhat_ky_an_toan"] if a["loai_canh_bao"]=="LOGIN_FAILED"
                      and a["ma_nguoi_dung"]==audit["ma_nguoi_dung"] and a["ip_bam"]==audit["ip_bam"]
                      and 0<(audit["thoi_diem"]-a["thoi_diem"]).total_seconds()<60]
            check(len(previous)==4,"Login lock lacks 4 preceding failures")
    return {"passed":passed,"failed":0}


def load_dataset(path: Path):
    from types import SimpleNamespace
    raw=json.loads(path.read_text(encoding="utf-8"))
    schema=read_schema()
    for table,rows in raw["tables"].items():
        for row in rows:
            for name,c in schema[table]["columns"].items():
                if row[name] is None: continue
                if c["kind"]=="BigDecimal": row[name]=Decimal(row[name])
                elif c["kind"]=="LocalDateTime": row[name]=datetime.fromisoformat(row[name])
                elif c["kind"]=="LocalDate": row[name]=date.fromisoformat(row[name])
    for m in raw["order_timeline"]:
        for k in ["created","paid","preparing","dispatched","delivery","gift","cancelled","deadline"]:
            if m[k]: m[k]=datetime.fromisoformat(m[k])
    config=raw["config"]
    return SimpleNamespace(rows=raw["tables"],schema=schema,meta=raw["order_timeline"],config=config,
                           start=datetime(config["year"],1,1),
                           snapshot=datetime.fromisoformat(config["snapshot"]))


def validate_reports(ds, folder: Path) -> dict:
    """Cross-check persisted summaries, including the files actually handed over."""
    passed=0
    def read(name):
        with (folder/name).open(encoding="utf-8-sig",newline="") as f:
            return list(csv.DictReader(f))
    def check(ok,message):
        nonlocal passed
        if not ok: raise ValueError(message)
        passed+=1
    counts={r["table"]:int(r["rows"]) for r in read("table_counts.csv")}
    check(counts=={t:len(rows) for t,rows in ds.rows.items()},"table_counts report mismatch")
    allocation=read("allocation_summary.csv")[0]
    line_counts=Counter(r["ma_don_hang"] for r in ds.rows["chi_tiet_don"])
    point_counts=Counter(r["ma_don_hang"] for r in ds.rows["diem_giao_hang"])
    multi_orders=sum(line_counts[oid]>1 and point_counts[oid]>1 for oid in line_counts)
    check(int(allocation["multi_line_multi_point_orders"])==multi_orders, "Multi-address order summary mismatch")
    check(int(allocation["orders"])==len(ds.rows["don_hang"]) and
          int(allocation["allocation_rows"])==len(ds.rows["phan_bo_giao_hang"]) and
          int(allocation["allocated_boxes"])==sum(r["so_luong"] for r in ds.rows["chi_tiet_don"]), "Allocation summary mismatch")
    paid_orders=[o for o in ds.rows["don_hang"] if o["trang_thai"] in PAID]
    check(int(allocation["paid_distinct_orders"])==len(paid_orders) and
          Decimal(allocation["paid_order_value"])==sum((o["tong_thanh_toan"] for o in paid_orders),Decimal(0)), "Allocation revenue summary mismatch")
    states={r["status"]:int(r["orders"]) for r in read("order_status.csv")}
    check(states==Counter(r["trang_thai"] for r in ds.rows["don_hang"]),"order_status report mismatch")
    funnel={r["event"]:int(r["events"]) for r in read("funnel.csv")}
    check(funnel==Counter(r["loai_su_kien"] for r in ds.rows["nhat_ky_hanh_vi"]),"funnel report mismatch")
    months=read("monthly.csv")
    check(len(months)==12 and len({r["month"] for r in months})==12,"monthly report must have 12 distinct months")
    for r in months:
        orders=[o for o in ds.rows["don_hang"] if o["ngay_tao"].strftime('%Y-%m')==r["month"]]
        paid=[o for o in orders if o["trang_thai"] in PAID]
        check(len(orders)==int(r["orders_created"]) and len(paid)==int(r["paid_orders"]),"monthly count mismatch")
        check(sum((o["tong_thanh_toan"] for o in paid),Decimal(0))==Decimal(r["paid_order_value"]),"monthly value mismatch")
        check(sum((o["tam_tinh"]-o["giam_theo_so_luong"]-o["giam_voucher"] for o in paid),Decimal(0))==Decimal(r["paid_merchandise_net"]),"monthly merchandise value mismatch")
    buyers={o["ma_nguoi_dung"] for o in ds.rows["don_hang"]}
    for r in read("customers.csv"):
        users=[u for u in ds.rows["nguoi_dung"] if u["vai_tro"]==r["vai_tro"]]
        n=sum(u["ma_nguoi_dung"] in buyers for u in users)
        check(int(r["so_tai_khoan"])==len(users) and int(r["co_don"])==n and int(r["chua_co_don"])==len(users)-n,"customers report mismatch")
    distribution={int(r["points"]):int(r["orders"]) for r in read("shipments.csv")}
    actual=Counter(Counter(s["ma_don_hang"] for s in ds.rows["diem_giao_hang"]).values())
    check(distribution==actual,"shipments report mismatch")
    for r in read("utm.csv"):
        orders=[o for o in ds.rows["don_hang"] if o["nguon_utm"]==r["source"]]
        check(len(orders)==int(r["orders"]) and sum(o["trang_thai"] in PAID for o in orders)==int(r["paid_orders"]),"UTM report mismatch")
    for r in read("order_occasion.csv"):
        check(int(r["orders"])==sum(m["group"]==r["occasion"] for m in ds.meta),"Occasion report mismatch")
    qr=read("qr_summary.csv")[0]
    scans=ds.rows["luot_quet_qr"]
    check(int(qr["normal_scans"])==sum(not s["nghi_ngo_spam"] for s in scans) and
          int(qr["suspicious_scans"])==sum(s["nghi_ngo_spam"] for s in scans),"QR scan report mismatch")
    check(int(qr["issued_codes"])==len(ds.rows["ma_qr_loi_chuc"]) and
          int(qr["active_codes"])==sum(q["da_kich_hoat"] for q in ds.rows["ma_qr_loi_chuc"]) and
          int(qr["unique_scanned_codes"])==len({s["ma_qr"] for s in scans}),"QR code report mismatch")
    security={r["alert"]:int(r["events"]) for r in read("security_summary.csv")}
    check(security==Counter(a["loai_canh_bao"] for a in ds.rows["nhat_ky_an_toan"]),"Security report mismatch")
    products={r["ma_hop_qua"]:r for r in ds.rows["hop_qua"]}
    product_rows=read("products.csv")
    check(len(product_rows)==len(products),"Products report count mismatch")
    for r in product_rows:
        pid=int(r["product_id"])
        product=products[pid]
        lines=[line for line in ds.rows["chi_tiet_don"] if line["ma_hop_qua"]==pid]
        committed=sum(line["so_luong"] for line in lines if ds.rows["don_hang"][line["ma_don_hang"]-1]["trang_thai"]!="CANCELLED")
        check(r["name"]==product["ten_hop_qua"] and int(r["order_lines"])==len(lines) and
              int(r["boxes_ordered"])==sum(line["so_luong"] for line in lines),"Product volume report mismatch")
        check(int(r["remaining_stock"])==product["ton_kho"] and int(r["boxes_sold_or_reserved"])==committed and
              int(r["opening_stock_assumption"])==product["ton_kho"]+committed,"Product inventory report mismatch")
    timeline=read("order_timeline.csv")
    expected={m["order_id"]:m for m in ds.meta}
    check(len(timeline)==len(expected) and {int(r["order_id"]) for r in timeline}==set(expected),"Timeline report count mismatch")
    for row in timeline:
        m=expected[int(row["order_id"])]
        for field in ["created","paid","preparing","dispatched","delivery","gift","cancelled","deadline"]:
            value=datetime.fromisoformat(row[field]) if row[field] else None
            check(value==m[field],f"Timeline report mismatch: {field}")
    assets=read("asset_dependencies.csv")
    check(len(assets)==105 and all(r["status"]=="NOT_PROVIDED" and not r["url"] for r in assets),
          "Asset dependency report does not match current NULL image fixtures")
    return {"passed":passed,"failed":0}


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dataset",type=Path)
    parser.add_argument("--reports",type=Path)
    args=parser.parse_args()
    ds=load_dataset(args.dataset)
    result={"data":validate(ds)}
    if args.reports: result["reports"]=validate_reports(ds,args.reports)
    print(json.dumps(result))
