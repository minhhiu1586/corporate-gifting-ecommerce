"""Run M6.3 HTTP/JPA integration checks on an owned, loopback-only MySQL instance.

Never connects to the user's MySQL service. No packages beyond Python's standard library.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import tempfile
import time
import xml.etree.ElementTree as ET
from datetime import datetime, timezone


ROOT = Path(__file__).resolve().parents[2]
DATABASE = "corporate_gifting_m63_24110173"
PORT = 3310
URL = f"jdbc:mysql://127.0.0.1:{PORT}/{DATABASE}"


def run() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mysql-home", type=Path, default=Path("C:/Program Files/MySQL/MySQL Server 8.0"))
    parser.add_argument("--maven", type=Path, default=Path(shutil.which("mvn") or
                        "C:/Program Files/Apache NetBeans/java/maven/bin/mvn.cmd"))
    parser.add_argument("--java-home", type=Path, default=Path(os.environ.get("JAVA_HOME", "")))
    args = parser.parse_args()
    suffix = ".exe" if os.name == "nt" else ""
    mysqld = args.mysql_home / "bin" / ("mysqld" + suffix)
    mysql = args.mysql_home / "bin" / ("mysql" + suffix)
    admin = args.mysql_home / "bin" / ("mysqladmin" + suffix)
    java = args.java_home / "bin" / ("java" + suffix)
    for executable in (mysqld, mysql, admin, args.maven, java):
        if not executable.is_file():
            parser.error(f"Executable not found: {executable}; supply the corresponding option")

    temp_root = Path(tempfile.gettempdir()).resolve()
    data = (temp_root / "qtv-m63-24110173-mysql").resolve()
    if not data.is_relative_to(temp_root) or data.name != "qtv-m63-24110173-mysql":
        raise RuntimeError("Refusing an unexpected MySQL data directory")
    marker = data.with_suffix(".owner")
    lock = data.with_suffix(".lock")
    lock_handle = lock.open("x", encoding="utf-8")
    proc = None
    console = None
    ready = False
    env = os.environ.copy()
    env.pop("MYSQL_PWD", None)
    env["JAVA_HOME"] = str(args.java_home.resolve())
    env["MAVEN_OPTS"] = (env.get("MAVEN_OPTS", "") + " -Dfile.encoding=UTF-8").strip()
    quiet_window = {"creationflags": getattr(subprocess, "CREATE_NO_WINDOW", 0)}
    log_dir = ROOT / "tmp" / "m63-check"
    proof_path = ROOT / "results" / "dashboard" / "m6-3" / "mysql_verification.json"

    try:
        log_dir.mkdir(parents=True, exist_ok=True)
        # A failed rerun must not leave an old success report.
        proof_path.unlink(missing_ok=True)
        try:
            connection = socket.create_connection(("127.0.0.1", PORT), timeout=1)
        except OSError:
            pass
        else:
            connection.close()
            raise RuntimeError("Port 3310 is occupied; refusing to use an existing server")
        if data.exists() and any(data.iterdir()) and (not marker.is_file()
                or marker.read_text(encoding="utf-8") != "M63_LOCAL_TEST_ONLY\n"):
            raise RuntimeError("Existing data directory is not owned by this test runner")
        data.mkdir(parents=True, exist_ok=True)
        if not (data / "mysql").is_dir():
            with (log_dir / "initialize.log").open("wb") as output:
                subprocess.run([str(mysqld), "--no-defaults", "--initialize-insecure",
                                f"--basedir={args.mysql_home.resolve()}", f"--datadir={data}"],
                               env=env, cwd=str(temp_root), stdout=output, stderr=subprocess.STDOUT,
                               check=True, timeout=90, **quiet_window)
            marker.write_text("M63_LOCAL_TEST_ONLY\n", encoding="utf-8", newline="\n")
        console = (log_dir / "mysql-console.log").open("wb")
        proc = subprocess.Popen([str(mysqld), "--no-defaults", f"--basedir={args.mysql_home.resolve()}",
                                 f"--datadir={data}", f"--port={PORT}", "--bind-address=127.0.0.1",
                                 "--mysqlx=OFF", "--console"], env=env, cwd=str(temp_root),
                                stdout=console, stderr=subprocess.STDOUT, **quiet_window)
        client = ["--no-defaults", "--protocol=TCP", "--host=127.0.0.1", f"--port={PORT}", "--user=root"]
        for _ in range(120):
            if proc.poll() is not None:
                raise RuntimeError("Owned MySQL exited; see tmp/m63-check/mysql-console.log")
            ping = subprocess.run([str(admin), *client, "ping"], env=env, cwd=str(temp_root),
                                  capture_output=True, **quiet_window)
            if ping.returncode == 0:
                ready = True
                break
            time.sleep(.25)
        if not ready:
            raise RuntimeError("Owned MySQL did not become ready")
        sql = (f"DROP DATABASE IF EXISTS {DATABASE}; CREATE DATABASE {DATABASE} "
               "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;")
        subprocess.run([str(mysql), *client, "--execute=" + sql], env=env, check=True, **quiet_window)
        command = [str(args.maven), "-o", "-B", "-Dtest=DashboardMySqlIT", "-Dm63.mysql.url=" + URL, "test"]
        with (log_dir / "integration.log").open("wb") as output:
            outcome = subprocess.run(command, cwd=str(ROOT / "src/backend"), env=env,
                                     stdout=output, stderr=subprocess.STDOUT, **quiet_window)
        if outcome.returncode:
            print((log_dir / "integration.log").read_text(encoding="utf-8", errors="replace")[-16000:])
            return outcome.returncode
        report = ROOT / "src/backend/target/surefire-reports/TEST-vn.quatangviet.dashboardcheck.DashboardMySqlIT.xml"
        suite = ET.parse(report).getroot()
        if int(suite.get("tests", "0")) != 5 or any(int(suite.get(k, "0")) for k in ("failures", "errors", "skipped")):
            raise RuntimeError("Integration suite did not run all expected tests successfully")
        version = subprocess.check_output([str(mysql), *client, "--batch", "--skip-column-names",
                                           "--execute=SELECT VERSION();"], env=env, **quiet_window).decode().strip()
        table_count = int(subprocess.check_output([str(mysql), *client, "--batch", "--skip-column-names",
                "--execute=SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='" + DATABASE
                + "' AND table_type='BASE TABLE';"], env=env, **quiet_window).decode().strip())
        if table_count != 25:
            raise RuntimeError(f"Expected 25 mapped tables, got {table_count}")
        # Include all new analytics package trees, including controller, DTO and test packages.
        paths = sorted(p for p in (ROOT / "src/backend/src").rglob("*.java")
                       if "dashboard" in p.parts or "dashboardcheck" in p.parts or "analytics" in p.parts)
        paths.append(ROOT / "src/backend/src/main/java/vn/quatangviet/backend/security/IpHasher.java")
        proof = {"verified_at_utc": datetime.now(timezone.utc).isoformat(), "mysql_version": version,
                 "git_head_at_verification": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=str(ROOT)).decode().strip(),
                 "java_version": subprocess.check_output([str(java), "-version"], stderr=subprocess.STDOUT,
                                                          **quiet_window).decode(errors="replace").splitlines()[0],
                 "database": DATABASE, "port": PORT, "real_http": True, "real_mysql": True,
                 "mapped_tables": table_count,
                 "tests": 5, "failures": 0, "errors": 0, "skipped": 0,
                 "external_services_called": False, "payment_fixture_is_simulated": True, "additional_synthetic_admin_accounts": 1,
                 "full_application_context": True, "frontend_tracking_verified": False,
                 "scope": "Full application test profile with real MySQL/auth/dashboard; external providers mocked; 25 tables",
                 "source_hash_normalization": "UTF-8 source bytes with CRLF normalized to LF",
                 "runner_sha256": hashlib.sha256(Path(__file__).read_bytes().replace(b"\r\n", b"\n")).hexdigest(),
                 "m13_dataset_sha256": hashlib.sha256((ROOT / "data/exports/m1-3-2026/fixture/dataset.json").read_bytes()).hexdigest(),
                 "source_sha256": {p.relative_to(ROOT).as_posix(): hashlib.sha256(p.read_bytes().replace(b"\r\n", b"\n")).hexdigest()
                                   for p in paths}}
        proof_path.parent.mkdir(parents=True, exist_ok=True)
        proof_path.write_text(json.dumps(proof, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
        print("PASS: 5 real HTTP/MySQL checks; seed totals, filters, charts, security and actual JWT roles verified.")
        print("Proof:", proof_path.relative_to(ROOT))
        return 0
    finally:
        try:
            if proc is not None and proc.poll() is None:
                if ready:
                    try:
                        subprocess.run([str(admin), *client, "shutdown"], env=env, cwd=str(temp_root),
                                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                                       timeout=20, **quiet_window)
                    except (OSError, subprocess.SubprocessError):
                        pass  # Fall back to terminating only this runner's child process.
                try:
                    proc.wait(timeout=20)
                except subprocess.TimeoutExpired:
                    proc.terminate()
                    proc.wait(timeout=10)
        finally:
            if console is not None:
                console.close()
            lock_handle.close()
            lock.unlink(missing_ok=True)


if __name__ == "__main__":
    raise SystemExit(run())
