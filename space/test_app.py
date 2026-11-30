"""Self-check of app.py's response logic without torch, gradio or a model.

  python space/test_app.py
"""

import math
import os
import sys
import types
from collections import namedtuple

# Stand-ins so app.py imports without its heavy dependencies.
gr = types.ModuleType("gradio")
gr.Error = Exception
gr.Blocks = None  # the UI block is never built: see __name__ guard below
sys.modules["gradio"] = gr
reg = types.ModuleType("registry")
reg.Registry = lambda *a, **k: None
sys.modules["registry"] = reg
sys.path.insert(0, os.path.dirname(__file__))
src = open(os.path.join(os.path.dirname(__file__), "app.py"), encoding="utf-8").read()
app = types.ModuleType("app")
app.__file__ = os.path.join(os.path.dirname(__file__), "app.py")
exec(compile(src.split("with gr.Blocks")[0], "app.py", "exec"), app.__dict__)

F = namedtuple("F", "id importance description highlights")
D = namedtuple("D", "tokens features logit bias p_ai")


def det(tokens, feats, logit):
  return D(tokens, feats, logit, -0.5, 1 / (1 + math.exp(-logit)))


a = det(["<bos>", "It", " is", " vital", ".", " Ok", "."],
        [F(1, 0.6, "x", [(1, 1.0), (3, 3.0)]), F(2, -0.2, "y", [(5, 2.0)])], 1.0)
b = det(["<bos>", "Hi", "."], [F(1, 0.3, "x", [(1, 1.0)])], 0.0)

s = app.token_scores(a)
assert abs(s[1] - 0.15) < 1e-9 and abs(s[3] - 0.45) < 1e-9 and abs(s[5] + 0.2) < 1e-9
assert abs(sum(s) - 0.4) < 1e-9, "token scores sum to the feature importances"

sent = app.sentences(a.tokens, s, 10)
assert [(x["start"], x["end"]) for x in sent] == [(10, 15), (15, 17)], sent
assert abs(sent[0]["score"] - 0.6) < 1e-9

table = {1: {"description": {"terse": "t1", "long": "l1"}, "layer": 7, "correlation": [0.8, 0.0]}}
out = app.payload(table, [a, b], "logreg", 0.85, 0.0)
assert len(out["tokens"]) == 10 and len(out["token_scores"]) == 10
assert out["chunks"][1] == {"start": 7, "end": 10, "p_ai": b.p_ai, "logit": 0.0}
assert abs(out["logit"] - 0.7) < 1e-9, "token-weighted mean logit"
f1 = out["features"][0]
assert f1["id"] == 1 and f1["description"] == "t1" and f1["correlation"] == 0.8
assert abs(f1["importance"] - (0.7 * 0.6 + 0.3 * 0.3)) < 1e-9
assert [8, 1.0] in f1["highlights"], "second chunk's highlights are offset"
assert out["label"] == "ai" and out["sentences"][-1]["end"] == 10

tok = lambda s, add_special_tokens=False: {"input_ids": s.split()}
app.MAX_TOKENS = 4
parts = app.split(tok, "one two three. four five six. seven")
assert "".join(parts) == "one two three. four five six. seven" and len(parts) == 2, parts
print("ok")
