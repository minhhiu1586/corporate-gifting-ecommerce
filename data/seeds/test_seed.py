"""Boundary tests and deliberate corruption checks, not just a second count."""
import copy
import hashlib
import json
import unittest
import uuid
from datetime import timedelta
from decimal import Decimal
from pathlib import Path

from generate import Dataset, discount_percent, export, money, price_lines, seed_sql, shipping_fee
from schema import ROOT
from validate import validate, validate_reports


class PricingTests(unittest.TestCase):
    def test_all_quantity_boundaries(self):
        self.assertEqual([discount_percent(x) for x in [1,9,10,29,30,99,100,101]],
                         [0,0,5,5,10,10,15,15])

    def test_different_products_do_not_combine(self):
        products={1:{"gia_co_ban":money(400000)},2:{"gia_co_ban":money(500000)}}
        lines=[{"product_id":1,"qty":12,"unit_premium":money(0)},
               {"product_id":2,"qty":18,"unit_premium":money(0)}]
        priced=price_lines(lines,products)
        self.assertEqual([x["percent"] for x in priced["lines"]],[5,5])
        lines[1]["product_id"]=1
        self.assertEqual([x["percent"] for x in price_lines(lines,products)["lines"]],[10,10])

    def test_premium_uses_net_merchandise(self):
        p={1:{"gia_co_ban":money(500000)}}
        r=price_lines([{"product_id":1,"qty":20,"unit_premium":money(20000)}],p)
        self.assertFalse(r["free_premium"])
        self.assertEqual(r["premium"],400000)
        p[1]["gia_co_ban"]=money(400000)
        r=price_lines([{"product_id":1,"qty":30,"unit_premium":money(20000)}],p)
        self.assertTrue(r["free_premium"])
        self.assertEqual(r["premium"],0)

    def test_shipping_cap_and_extra_boxes(self):
        self.assertEqual(shipping_fee(Decimal(10),1),50000)
        self.assertEqual(shipping_fee(Decimal(1000),3),215000)


class DatasetTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.config=json.loads((Path(__file__).parent/"config.json").read_text(encoding="utf-8"))
        cls.data=Dataset(cls.config).build()

    def test_valid_and_reproducible(self):
        self.assertEqual(validate(self.data)["failed"],0)
        again=Dataset(self.config).build()
        self.assertEqual(hashlib.sha256(seed_sql(self.data).encode()).hexdigest(),
                         hashlib.sha256(seed_sql(again).encode()).hexdigest())

    def test_broken_foreign_key_is_rejected(self):
        data=copy.deepcopy(self.data)
        data.rows["chi_tiet_don"][0]["ma_hop_qua"]=999999
        with self.assertRaisesRegex(ValueError,"Broken foreign key"):
            validate(data)

    def test_wrong_money_is_rejected(self):
        data=copy.deepcopy(self.data)
        data.rows["don_hang"][0]["tong_thanh_toan"]+=1
        with self.assertRaisesRegex(ValueError,"Grand total mismatch"):
            validate(data)

    def test_scan_before_delivery_is_rejected(self):
        data=copy.deepcopy(self.data)
        scan=data.rows["luot_quet_qr"][0]
        qr=data.rows["ma_qr_loi_chuc"][scan["ma_qr"]-1]
        m=data.meta[qr["ma_don_hang"]-1]
        scan["thoi_diem_quet"]=m["delivery"]-timedelta(seconds=1)
        with self.assertRaisesRegex(ValueError,"Recipient scan predates delivery"):
            validate(data)

    def test_changed_year_requires_calendar_update(self):
        config=copy.deepcopy(self.config)
        config["year"]=2025
        config["snapshot"]="2025-12-31T23:59:59"
        with self.assertRaisesRegex(ValueError,"holiday calendar"):
            Dataset(config)

    def test_template_drafts_are_distinct_json(self):
        values=[json.dumps(t["du_lieu_canvas_mau"],sort_keys=True) for t in self.data.rows["mau_thiep"]]
        self.assertEqual(len(set(values)),35)

    def test_stale_reports_and_evidence_are_rejected(self):
        base=(ROOT/'tmp').resolve()
        base.mkdir(exist_ok=True)
        folder=(base/('m13-review-'+uuid.uuid4().hex)).resolve()
        folder.mkdir()
        try:
            self.assertTrue(folder.is_relative_to(base))
            (folder/'mysql_verification.json').write_text('{}',encoding='utf8')
            export(self.data,folder)
            self.assertFalse((folder/'mysql_verification.json').exists())
            self.assertEqual(validate_reports(self.data,folder)['failed'],0)
            path=folder/'funnel.csv'
            path.write_text(path.read_text(encoding='utf-8-sig').replace('purchase,415','purchase,414'),encoding='utf-8')
            with self.assertRaisesRegex(ValueError,'funnel report'):
                validate_reports(self.data,folder)
        finally:
            # Only this test's own directory; avoid MSYS tempfile's restrictive Windows ACL.
            self.assertTrue(folder.is_relative_to(base) and folder.name.startswith('m13-review-'))
            for path in sorted(folder.rglob('*'),key=lambda p:len(p.parts),reverse=True):
                if path.is_file(): path.unlink()
                else: path.rmdir()
            folder.rmdir()

    def test_weekend_operations_are_rejected(self):
        data=copy.deepcopy(self.data)
        m=next(m for m in data.meta if m["status"]=="PAID")
        # Jan 9, 2027 is Saturday; this lies after the snapshot but is still invalid planning.
        m["delivery"]=m["delivery"].replace(day=9)
        m["gift"]=m["gift"].replace(day=13)
        with self.assertRaisesRegex(ValueError,"weekend"):
            validate(data)


if __name__=="__main__":
    unittest.main()
