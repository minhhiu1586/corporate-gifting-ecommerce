"""Import into an EMPTY dedicated schema and verify every value read back from MySQL.

Uses the installed mysql CLI, not a Python driver. Set MYSQL_PWD locally if needed;
passwords are never passed as arguments or written to reports.
"""
from __future__ import annotations

import argparse
import getpass
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from datetime import date, datetime, timezone
from decimal import Decimal
from pathlib import Path

from schema import ROOT, table_order
from validate import load_dataset, validate, validate_reports


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output",type=Path,default=ROOT/"data/exports/m1-3-2026")
    parser.add_argument("--mysql",default=shutil.which("mysql") or "mysql")
    parser.add_argument("--host",default="127.0.0.1")
    parser.add_argument("--port",type=int,default=3306)
    parser.add_argument("--user",default="app_user")
    parser.add_argument("--ask-password",action="store_true",help="Prompt locally without showing or saving the password")
    parser.add_argument("--backend-jar",type=Path,
                        help="Create empty schema using actual Hibernate and verify backend calculators after import")
    args=parser.parse_args()
    environment=os.environ.copy()
    if args.ask_password:
        environment["MYSQL_PWD"]=getpass.getpass("MySQL password (local only): ")
    ds=load_dataset(args.output/"fixture/dataset.json")
    validate(ds)
    from generate import seed_sql
    seed=(args.output/"fixture/seed.sql").read_text(encoding="utf-8")
    if seed != seed_sql(ds):
        raise ValueError("seed.sql does not match the validated dataset and current generator")
    database=ds.config["database"]
    if not re.fullmatch(r"corporate_gifting_m13_[a-zA-Z0-9_]+",database):
        raise ValueError("Refusing to import outside a dedicated M1.3 schema")
    command=[args.mysql,"--protocol=TCP",f"--host={args.host}",f"--port={args.port}",f"--user={args.user}",
             "--connect-timeout=5","--default-character-set=utf8mb4","--batch","--raw","--skip-column-names"]

    def execute(sql,select_database=True,expect_success=True):
        cmd=command+([f"--database={database}"] if select_database else [])
        run=subprocess.run(cmd,input=sql.encode("utf-8"),capture_output=True,env=environment)
        if expect_success and run.returncode:
            raise RuntimeError(run.stderr.decode("utf-8","replace"))
        return run

    version=execute("SELECT VERSION();",False).stdout.decode().strip()
    if not version.startswith("8."):
        raise ValueError(f"This fixture must be verified on MySQL 8, got {version}")
    def backend_check(mode):
        cmd=[sys.executable,"-X","utf8",str(Path(__file__).parent/"check_backend.py"),mode,
             "--output",str(args.output.resolve()),"--jar",str(args.backend_jar.resolve()),
             "--host",args.host,"--port",str(args.port),"--user",args.user]
        run=subprocess.run(cmd,env=environment,capture_output=True)
        if run.returncode:
            raise RuntimeError(run.stdout.decode("utf-8","replace")+run.stderr.decode("utf-8","replace"))
        return json.loads(run.stdout)

    if args.backend_jar:
        execute(f"CREATE DATABASE IF NOT EXISTS `{database}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;",False)
        names=execute("SHOW TABLES;").stdout.decode().splitlines()
        for table in names:
            if not re.fullmatch(r"[a-zA-Z0-9_]+",table):
                raise ValueError("Unexpected table name")
            count=int(execute(f"SELECT COUNT(*) FROM `{table}`;").stdout)
            if count:
                raise ValueError(f"Refusing schema setup: {table} already contains data")
        backend_check("create")
    execute(seed)
    imported={}
    for table in table_order(ds.schema):
        info=ds.schema[table]
        pairs=[]
        for name,c in info["columns"].items():
            expr=f"CAST(`{name}` AS UNSIGNED)" if c["kind"] in {"Boolean","boolean"} else f"`{name}`"
            pairs.extend([f"'{name}'",expr])
        sort=','.join(f'`{key}`' for key in info['key'])
        query=f"SELECT JSON_OBJECT({','.join(pairs)}) FROM `{table}` ORDER BY {sort};"
        data=execute(query).stdout.decode("utf-8").splitlines()
        rows=[json.loads(line,parse_float=Decimal) for line in data]
        for row in rows:
            for name,c in info["columns"].items():
                value=row[name]
                if value is None: continue
                if c["kind"]=="BigDecimal": row[name]=Decimal(str(value))
                elif c["definition"]=="JSON":
                    # Currency columns stay Decimal; JSON fractions use the fixture's JSON number model.
                    row[name]=json.loads(json.dumps(value,default=lambda n:float(n)))
                elif c["kind"]=="LocalDateTime": row[name]=datetime.fromisoformat(value)
                elif c["kind"]=="LocalDate": row[name]=date.fromisoformat(value)
                elif c["kind"] in {"Boolean","boolean"}: row[name]=bool(value)
        if rows!=ds.rows[table]:
            raise ValueError(f"Round-trip mismatch in {table}")
        imported[table]=rows
    ds.rows=imported
    checks=validate(ds)
    report_checks=validate_reports(ds,args.output)
    paid_filter="d.trang_thai IN ('PAID','PREPARING','SHIPPING','DELIVERED')"
    original=execute(f"SELECT COUNT(*),SUM(d.tong_thanh_toan) FROM don_hang d WHERE {paid_filter};").stdout
    joined=execute(f"""SELECT COUNT(*),SUM(d.tong_thanh_toan) FROM don_hang d
        JOIN (SELECT DISTINCT c.ma_don_hang FROM phan_bo_giao_hang p
              JOIN chi_tiet_don c ON c.ma_dong_don=p.ma_dong_don
              JOIN diem_giao_hang s ON s.ma_diem_giao=p.ma_diem_giao AND s.ma_don_hang=c.ma_don_hang) a
        ON a.ma_don_hang=d.ma_don_hang WHERE {paid_filter};""").stdout
    if original != joined:
        raise ValueError("Allocated paid-order count/value differs from the original order aggregate")
    # Reimport must fail without deleting/updating any existing records.
    rejected=execute(seed,expect_success=False)
    if rejected.returncode==0 or b"requires empty tables" not in rejected.stderr:
        raise ValueError("Nonempty-schema import guard did not reject the second import")
    execute("DROP PROCEDURE IF EXISTS m13_import_fixture;")
    counts={t:int(execute(f"SELECT COUNT(*) FROM `{t}`;").stdout) for t in ds.schema}
    if counts!={t:len(rows) for t,rows in imported.items()}:
        raise ValueError("Rejected reimport changed record counts")
    backend_result=backend_check("verify") if args.backend_jar else None
    report={"verified_at_utc":datetime.now(timezone.utc).isoformat(),"mysql_version":version,
            "database":database,"host":args.host,"port":args.port,"counts":counts,"checks":checks,"report_checks":report_checks,
            "every_field_round_tripped":True,"reimport_rejected_without_data_loss":True,
            "allocation_sql_verified":True,
            "fixture_sha256":hashlib.sha256(seed.encode()).hexdigest(),
            "dataset_sha256":hashlib.sha256((args.output/"fixture/dataset.json").read_bytes()).hexdigest(),
            "schema_source":"Hibernate mappings from actual compiled backend" if backend_result else "Existing MySQL schema; origin not verified",
            "backend_calculators_verified":backend_result is not None,
            "external_services_called":False}
    (args.output/"mysql_verification.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    summary=json.loads((args.output/"validation.json").read_text(encoding="utf-8"))
    summary["mysql_verified"]=True
    summary["backend_verified"]=backend_result is not None
    summary["fixture_sha256"]=report["fixture_sha256"]
    (args.output/"validation.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(report,ensure_ascii=False))


if __name__=="__main__":
    main()
