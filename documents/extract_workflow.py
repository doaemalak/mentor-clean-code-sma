"""
extract_workflow.py
--------------------
Extrait les colonnes `nodes` et `connections` du workflow n8n
depuis database.sqlite et sauvegarde le résultat dans
workflow_mentor_recovered.json (importable directement dans n8n).

Usage :
    python extract_workflow.py
"""

import json
import sqlite3
from pathlib import Path

# ── Chemins ───────────────────────────────────────────────────────────────────
DB_PATH  = Path(r"C:\Users\douae\projet_SMA\n8n_data\database.sqlite")
OUT_PATH = Path(r"C:\Users\douae\projet_SMA\documents\workflow_mentor_recovered.json")

# ID du workflow tel qu'il apparaît dans n8n
WORKFLOW_ID = "w0DL5HhDGJlrsInL"


def main():
    # ── 1. Connexion à la base SQLite ─────────────────────────────────────────
    if not DB_PATH.exists():
        raise FileNotFoundError(f"Base introuvable : {DB_PATH}")

    con = sqlite3.connect(str(DB_PATH))
    con.row_factory = sqlite3.Row
    cur = con.cursor()

    # ── 2. Extraction de nodes et connections ─────────────────────────────────
    cur.execute(
        """
        SELECT id, name, active,
               nodes, connections,
               settings, staticData, pinData,
               versionId, meta
        FROM   workflow_entity
        WHERE  id = ?
        """,
        (WORKFLOW_ID,),
    )
    row = cur.fetchone()
    con.close()

    if row is None:
        raise ValueError(
            f"Aucun workflow avec l'ID '{WORKFLOW_ID}' dans workflow_entity."
        )

    # ── 3. Désérialisation des champs JSON stockés en TEXT ────────────────────
    def load(field, default):
        value = row[field]
        if value is None:
            return default
        try:
            return json.loads(value)
        except (json.JSONDecodeError, TypeError):
            return default

    nodes       = load("nodes",       [])
    connections = load("connections", {})
    settings    = load("settings",    {})
    static_data = load("staticData",  None)
    pin_data    = load("pinData",     {})
    meta        = load("meta",        {})

    # ── 4. Construction du document importable dans n8n ───────────────────────
    workflow_export = {
        "name":        row["name"],
        "nodes":       nodes,
        "connections": connections,
        "settings":    settings,
        "staticData":  static_data,
        "pinData":     pin_data,
        "meta":        meta,
        "versionId":   row["versionId"],
    }

    # ── 5. Sauvegarde dans workflow_mentor_recovered.json ─────────────────────
    OUT_PATH.write_text(
        json.dumps(workflow_export, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )

    # ── 6. Rapport console ────────────────────────────────────────────────────
    print(f"Workflow    : {row['name']}  (id={row['id']})")
    print(f"Actif       : {bool(row['active'])}")
    print(f"Noeuds ({len(nodes)}) :")
    for node in nodes:
        ntype = node.get("type", "inconnu").split(".")[-1]
        nname = node.get("name", "-")
        print(f"  * {nname:<40} [{ntype}]")
    print()
    print(f"[OK] Fichier sauvegarde : {OUT_PATH}")
    print()
    print("-- Comment reimporter dans n8n ----------------------------------")
    print("  1. Ouvrez n8n (http://localhost:5678)")
    print("  2. Cliquez sur le bouton  +  (nouveau workflow)")
    print("  3. Menu '...'  >  Import from file")
    print(f"  4. Selectionnez :  {OUT_PATH.name}")
    print("  5. Reconnectez les credentials Ollama et Qdrant si besoin")
    print("  6. Activez le workflow et verifiez le mode Webhook -> 'Last Node'")


if __name__ == "__main__":
    main()
