"""Verify M1.3 using the compiled backend's Hibernate mappings and actual calculators.

Run 'create' on an empty dedicated schema before verify_mysql.py; run 'verify' after import.
Requires a freshly built Spring Boot jar, Java/Javac, and the same MYSQL_PWD as mysql CLI.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import zipfile

from schema import ROOT


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode",choices=["create","verify"])
    parser.add_argument("--output",type=Path,default=ROOT/"data/exports/m1-3-2026")
    parser.add_argument("--jar",type=Path,default=ROOT/"src/backend/target/backend-0.1.0.jar")
    parser.add_argument("--host",choices=["127.0.0.1","localhost"],default="127.0.0.1")
    parser.add_argument("--port",type=int,default=3306)
    parser.add_argument("--user",default="app_user")
    args=parser.parse_args()
    jar_bytes=args.jar.read_bytes()
    work=Path(tempfile.gettempdir())/("qtv-m13-backend-"+hashlib.sha256(jar_bytes).hexdigest()[:12])
    work.mkdir(exist_ok=True)
    with zipfile.ZipFile(args.jar) as z:
        for name in z.namelist():
            if name.startswith("BOOT-INF/lib/") and name.endswith(".jar"):
                destination=work/"lib"/Path(name).name
            elif name.startswith("BOOT-INF/classes/") and not name.endswith("/"):
                destination=work/"classes"/name.removeprefix("BOOT-INF/classes/")
            else:
                continue
            if not destination.resolve().is_relative_to(work.resolve()):
                raise ValueError("Unsafe archive path")
            destination.parent.mkdir(parents=True,exist_ok=True)
            destination.write_bytes(z.read(name))
    source=work/"BackendSeedCheck.java"
    source.write_bytes((Path(__file__).parent/source.name).read_bytes())
    dataset=work/"dataset.json"
    dataset.write_bytes((args.output/"fixture/dataset.json").read_bytes())
    classpath=str(work/"classes")+os.pathsep+str(work/"lib/*")+os.pathsep+str(work)
    compiled=subprocess.run([shutil.which("javac") or "javac","-encoding","UTF-8","-cp",classpath,str(source)],
                            cwd=work,capture_output=True)
    if compiled.returncode:
        raise RuntimeError(compiled.stderr.decode("utf-8","replace"))
    config=json.loads(dataset.read_text(encoding="utf-8"))["config"]
    env=os.environ.copy()
    env["M13_JDBC_URL"]=f"jdbc:mysql://{args.host}:{args.port}/{config['database']}?useSSL=false&allowPublicKeyRetrieval=true"
    env["M13_MYSQL_USER"]=args.user
    executed=subprocess.run([shutil.which("java") or "java","-Dfile.encoding=UTF-8","-cp",classpath,
                             "BackendSeedCheck",args.mode,str(dataset),str(work/"classes")],
                            cwd=work,env=env,capture_output=True)
    output=executed.stdout.decode("utf-8","replace")
    if executed.returncode:
        raise RuntimeError(output+executed.stderr.decode("utf-8","replace"))
    result=json.loads(next(line.removeprefix("M13_RESULT=") for line in output.splitlines() if line.startswith("M13_RESULT=")))
    result["backend_jar_sha256"]=hashlib.sha256(jar_bytes).hexdigest()
    result["dataset_sha256"]=hashlib.sha256(dataset.read_bytes()).hexdigest()
    result["schema_creator"]="actual Hibernate mappings from compiled backend jar"
    if args.mode=="verify":
        (args.output/"backend_verification.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(result))


if __name__=="__main__":
    main()
