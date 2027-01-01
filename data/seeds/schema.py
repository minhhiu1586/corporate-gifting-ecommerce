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
        # Ignore collection mappings here; their columns belong to a separate table.
        text = re.sub(r'@ElementCollection\b.*?private\s+Set<\w+>\s+\w+\s*=\s*new HashSet<>\(\);', '', text, flags=re.S)
        for m in re.finditer(
            r'@(Column|JoinColumn)\(([^)]*)\)\s*(?:@\w+(?:\([^)]*\))?\s*)*private\s+(\w+)\s+(\w+)\s*[;=]', text
        ):
            annotation, args, kind, field = m.groups()
            column = re.search(r'name\s*=\s*"([^"]+)"', args)[1]
            length = re.search(r'length\s*=\s*(\d+)', args)
            precision = re.search(r'precision\s*=\s*(\d+)', args)
            scale = re.search(r'scale\s*=\s*(\d+)', args)
            definition = re.search(r'columnDefinition\s*=\s*"([^"]+)"', args)
            if column in fields:
                fields[column]["reference_class"] = kind
                continue
            fields[column] = {
                "kind": kind, "field": field,
                "nullable": "nullable = false" not in args and kind not in {"boolean", "int", "long"},
                "unique": "unique = true" in args,
                "length": int(length[1]) if length else 255,
                "precision": int(precision[1]) if precision else 19,
                "scale": int(scale[1]) if scale else 2,
                "definition": definition[1] if definition else "JSON" if kind == "DraftSnapshot" else None,
                "reference_class": kind if annotation == "JoinColumn" else None,
            }
        pk = re.search(r'@Id\s+(?:@GeneratedValue\([^)]*\)\s+)?@Column\(name\s*=\s*"([^"]+)"', text)
        if not pk or not fields:
            raise ValueError(f"Unsupported entity mapping: {path}")
        fields[pk[1]]["nullable"] = False
        maps_id = re.search(r'@MapsId\b.*?private\s+(\w+)\s+\w+;', text, re.S)
        if maps_id:
            fields[pk[1]]["reference_class"] = maps_id[1]
        result[name] = {"columns": fields, "pk": pk[1], "key": [pk[1]], "class": path.stem}
    for info in result.values():
        for column in info["columns"].values():
            cls = column["reference_class"]
            column["reference"] = classes[cls] if cls else None
    # The only current element collection has a composite primary key, not an entity ID.
    product_source = (ENTITIES / "HopQua.java").read_text(encoding="utf-8")
    if not re.search(r'@CollectionTable\(name = "hop_qua_doi_tuong"', product_source):
        raise ValueError("Review the recipient collection mapping before generating fixtures")
    result["hop_qua_doi_tuong"] = {
        "pk": None, "key": ["ma_hop_qua", "doi_tuong"], "class": None,
        "columns": {
            "ma_hop_qua": {**result["hop_qua"]["columns"]["ma_hop_qua"], "reference": "hop_qua"},
            "doi_tuong": {"kind": "String", "nullable": False, "unique": False,
                          "length": 255, "definition": None, "reference": None},
        },
    }
    if len(result) != 25:
        raise ValueError(f"Expected 25 mapped tables; found {len(result)}. Review schema.py.")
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
