"""Lecture d'un fichier .env (KEY=VALUE) sans dépendance externe.

Sur le serveur, le service gunicorn ne définit aucune variable d'environnement :
le fichier `.env` placé à la racine du projet les fournit. Les variables déjà
définies dans l'environnement gardent la priorité.
"""
import os


def load_env_file(path):
    try:
        with open(path, encoding="utf-8") as fh:
            lines = fh.readlines()
    except FileNotFoundError:
        return
    for line in lines:
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        if key.startswith("export "):
            key = key[len("export "):].strip()
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
            value = value[1:-1]
        if key:
            os.environ.setdefault(key, value)
