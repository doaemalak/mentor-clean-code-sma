"""
recover_workflow.py
-------------------
Extrait le workflow n8n depuis database.sqlite et génère un fichier .json
importable directement dans n8n (File > Import workflow).

Usage :
    python recover_workflow.py

Fichier produit : workflow_mentor_cleancode_RECOVERED.json
"""

import json
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).parent.parent / "n8n_data" / "database.sqlite"
OUT_PATH = Path(__file__).parent / "workflow_mentor_cleancode_RECOVERED.json"


def fetch_workflows(db_path: Path) -> list[dict]:
    con = sqlite3.connect(db_path)
    con.row_factory = sqlite3.Row          # accès par nom de colonne
    cur = con.cursor()

    cur.execute("""
        SELECT id, name, active, nodes, connections,
               settings, staticData, pinData,
               versionId, meta, createdAt, updatedAt
        FROM workflow_entity
    """)
    rows = cur.fetchall()
    con.close()

    workflows = []
    for row in rows:
        wf = {
            "id":          row["id"],
            "name":        row["name"],
            "active":      bool(row["active"]),
            "nodes":       _parse_json_field(row["nodes"],       []),
            "connections": _parse_json_field(row["connections"], {}),
            "settings":    _parse_json_field(row["settings"],    {}),
            "staticData":  _parse_json_field(row["staticData"],  None),
            "pinData":     _parse_json_field(row["pinData"],     {}),
            "versionId":   row["versionId"],
            "meta":        _parse_json_field(row["meta"],        {}),
            "createdAt":   row["createdAt"],
            "updatedAt":   row["updatedAt"],
        }
        workflows.append(wf)
    return workflows


def _parse_json_field(value, default):
    """Désérialise un champ TEXT stocké en JSON, renvoie `default` si vide."""
    if value is None:
        return default
    try:
        return json.loads(value)
    except (json.JSONDecodeError, TypeError):
        return default


def export_for_n8n_import(workflow: dict) -> dict:
    """
    Formate le workflow pour l'import via l'interface n8n
    (File > Import from file). n8n attend la structure :
        { "name": ..., "nodes": [...], "connections": {...}, ... }
    """
    return {
        "name":        workflow["name"],
        "nodes":       workflow["nodes"],
        "connections": workflow["connections"],
        "settings":    workflow["settings"],
        "staticData":  workflow["staticData"],
        "pinData":     workflow["pinData"],
        "meta":        workflow["meta"],
        "versionId":   workflow["versionId"],
    }


def main():
    print(f"Base de données : {DB_PATH}")

    if not DB_PATH.exists():
        print(f"[ERREUR] Fichier introuvable : {DB_PATH}")
        return

    workflows = fetch_workflows(DB_PATH)

    if not workflows:
        print("[ERREUR] Aucun workflow trouvé dans workflow_entity.")
        return

    print(f"\n{len(workflow for workflow in workflows if True)} workflow(s) détecté(s) :\n")
    for i, wf in enumerate(workflows):
        node_count = len(wf["nodes"]) if isinstance(wf["nodes"], list) else "?"
        print(f"  [{i}]  id={wf['id']:20s}  name={wf['name']:30s}  "
              f"active={wf['active']}  noeuds={node_count}")

    # Sélection automatique s'il n'y en a qu'un, sinon on liste tous
    target = workflows[0]
    print(f"\n→ Workflow sélectionné : « {target['name']} »  (id={target['id']})")

    # Afficher la liste des nœuds pour vérification
    if isinstance(target["nodes"], list):
        print(f"\n  Nœuds présents ({len(target['nodes'])}) :")
        for node in target["nodes"]:
            ntype = node.get("type", "inconnu").split(".")[-1]
            nname = node.get("name", "—")
            print(f"    • {nname:35s}  [{ntype}]")

    # Export JSON pour import n8n
    exportable = export_for_n8n_import(target)
    OUT_PATH.write_text(
        json.dumps(exportable, indent=2, ensure_ascii=False),
        encoding="utf-8"
    )

    print(f"\n[OK] Fichier exporté : {OUT_PATH}")
    print("     → Dans n8n : Menu ⋮ > Import workflow > choisir ce fichier")

    # Bonus : afficher aussi la version brute complète pour débogage
    raw_out = OUT_PATH.with_name("workflow_RAW_dump.json")
    raw_out.write_text(
        json.dumps(workflows, indent=2, ensure_ascii=False),
        encoding="utf-8"
    )
    print(f"[OK] Dump complet (debug) : {raw_out}")


if __name__ == "__main__":
    main()
