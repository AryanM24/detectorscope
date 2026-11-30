"""Pushes space/ (plus demo/registry.py) to a Hugging Face Space.

  hf auth login            # once
  python space/deploy.py [owner/name]   # default: <you>/loupe-api
"""

import os
import shutil
import sys
import tempfile

import huggingface_hub as hf

HERE = os.path.dirname(os.path.abspath(__file__))
api = hf.HfApi()
repo = sys.argv[1] if len(sys.argv) > 1 else f"{api.whoami()['name']}/loupe-api"
api.create_repo(repo, repo_type="space", space_sdk="gradio", exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
  for f in ("app.py", "requirements.txt", "README.md"):
    shutil.copy(os.path.join(HERE, f), tmp)
  shutil.copy(os.path.join(HERE, "..", "demo", "registry.py"), tmp)
  api.upload_folder(folder_path=tmp, repo_id=repo, repo_type="space")
print(f"https://huggingface.co/spaces/{repo}")
