"""Read the subset of JPA annotations used by this repository; never mutate Java."""
from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ENTITIES = ROOT / "src/backend/src/main/java/vn/quatangviet/backend/model/entity"


def read_schema() -> dict:
    result, classes = {}, {}
    for path in sorted(ENTITIES.glob("*.java")):
        text = path.read_text(encoding="utf-8")
        table = re.search(r'@Table\(name\s*=\s*"([^"]+)"', text)
        if not table:
            continue
        name = table[1]
        classes[path.stem] = name
        fields = {}
        # Column annotations in these entities have no nested parentheses.
        for m in re.finditer(
            r'@(Column|JoinColumn)\(([^)]*)\)\s*private\s+(\w+)\s+(\w+)\s*[;=]', text
        ):
            annotation, args, kind, field = m.groups()
            column = re.search(r'name\s*=\s*"([^"]+)"', args)[1]
            length = re.search(r'length\s*=\s*(\d+)', args)
            precision = re.search(r'precision\s*=\s*(\d+)', args)
            scale = re.search(r'scale\s*=\s*(\d+)', args)
            definition = re.search(r'columnDefinition\s*=\s*"([^"]+)"', args)
            fields[column] = {
                "kind": kind, "field": field,
                "nullable": "nullable = false" not in args,
                "unique": "unique = true" in args,
                "length": int(length[1]) if length else 255,
                "precision": int(precision[1]) if precision else 19,
                "scale": int(scale[1]) if scale else 2,
                "definition": definition[1] if definition else None,
                "reference_class": kind if annotation == "JoinColumn" else None,
            }
        pk = re.search(r'@Id\s+@GeneratedValue\([^)]*\)\s+@Column\(name\s*=\s*"([^"]+)"', text)
        if not pk or not fields:
            raise ValueError(f"Unsupported entity mapping: {path}")
        fields[pk[1]]["nullable"] = False
        result[name] = {"columns": fields, "pk": pk[1], "class": path.stem}
    for info in result.values():
        for column in info["columns"].values():
            cls = column["reference_class"]
            column["reference"] = classes[cls] if cls else None
    if len(result) != 18:
        raise ValueError(f"Expected 18 mapped tables; found {len(result)}. Review schema.py.")
    return result


def table_order(schema: dict) -> list[str]:
    ordered = []
    while len(ordered) < len(schema):
        ready = [t for t, info in schema.items() if t not in ordered and all(
            not c["reference"] or c["reference"] in ordered for c in info["columns"].values()
        )]
        if not ready:
            raise ValueError("Cyclic entity references require an explicit import strategy")
        ordered.extend(ready)
    return ordered
