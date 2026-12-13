import json
from collections import Counter
from pathlib import Path

BASE = Path(r"c:\glearn\src\data\passages")
all_passages = []
errors = []

for i in range(1, 11):
    path = BASE / f"batch_{i:02d}.json"
    if not path.exists():
        errors.append(f"Missing file: {path}")
        continue
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, list) or len(data) != 10:
        errors.append(f"{path.name}: expected list of 10, got {type(data)} len={len(data) if isinstance(data, list) else 'N/A'}")
        continue
    all_passages.extend(data)

ids = [p["id"] for p in all_passages]
codes = [p["code"] for p in all_passages]
titles = [p["title"] for p in all_passages]

if sorted(ids) != list(range(1, 101)):
    errors.append(f"IDs mismatch: expected 1..100, got count={len(ids)}, unique={len(set(ids))}")
if len(set(codes)) != 100:
    errors.append(f"Duplicate codes detected: unique={len(set(codes))}")
if len(set(titles)) != 100:
    errors.append(f"Duplicate titles detected: unique={len(set(titles))}")

diff_counts = Counter()
cat_counts = Counter()
genre_counts = Counter()
ans_counts = Counter()
level_counts = Counter()
context_box_count = 0

for p in all_passages:
    pid = p["id"]
    expected_code = f"GL-{pid:03d}"
    if p["code"] != expected_code:
        errors.append(f"ID {pid}: code {p['code']} != {expected_code}")
    diff_counts[p["difficulty"]] += 1
    cat_counts[p["category"]] += 1
    genre_counts[p["genre"]] += 1

    paras = p.get("paragraphs", [])
    if not isinstance(paras, list) or len(paras) < 3:
        errors.append(f"{expected_code}: too few paragraphs ({len(paras)})")

    qs = p.get("questions", [])
    if len(qs) != 3:
        errors.append(f"{expected_code}: expected 3 questions, got {len(qs)}")
        continue
    expected_levels = ["기초", "핵심", "심화"]
    for idx, q in enumerate(qs):
        if q.get("level") != expected_levels[idx]:
            errors.append(f"{expected_code} Q{idx+1}: level {q.get('level')} != {expected_levels[idx]}")
        level_counts[q.get("level")] += 1
        choices = q.get("choices", [])
        if len(choices) != 4 or len(set(choices)) != 4:
            errors.append(f"{expected_code} Q{idx+1}: invalid or duplicate choices")
        ai = q.get("answerIndex")
        if ai not in (0, 1, 2, 3):
            errors.append(f"{expected_code} Q{idx+1}: invalid answerIndex {ai}")
        else:
            ans_counts[ai] += 1
        ep = q.get("evidenceParagraph")
        if not isinstance(ep, int) or not (0 <= ep < len(paras)):
            errors.append(f"{expected_code} Q{idx+1}: invalid evidenceParagraph {ep} for {len(paras)} paras")
        if not q.get("explanation") or len(q["explanation"]) < 15:
            errors.append(f"{expected_code} Q{idx+1}: missing/short explanation")
        if idx == 2 and q.get("contextBox"):
            context_box_count += 1

print(f"Total passages loaded: {len(all_passages)}")
print(f"Difficulty counts: {dict(diff_counts)}")
print(f"Category counts: {dict(cat_counts)}")
print(f"Unique genres: {len(genre_counts)}")
print(f"Question levels: {dict(level_counts)}")
print(f"Answer index distribution (300 Qs): {dict(sorted(ans_counts.items()))}")
print(f"Simhwa questions with <보기> contextBox: {context_box_count}/100")

if errors:
    print(f"\nFOUND {len(errors)} ERRORS:")
    for e in errors[:30]:
        print(" -", e)
    raise SystemExit(1)
else:
    print("\nALL 100 PASSAGES & 300 QUESTIONS PASSED VALIDATION!")
