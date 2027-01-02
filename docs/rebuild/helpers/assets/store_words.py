"""Finds the words of a take in this session's own record of the calls (tripo_text_to_model), by its idempotency key: nobody types a prompt twice."""
import glob, json, os
ROOT = '/root/.claude/projects/-home-user-Seventy-Steps'


def words(prefix='s7-'):
    found = {}
    for path in glob.glob(ROOT + '/**/*.jsonl', recursive=True):
        with open(path, encoding='utf8', errors='replace') as f:
            for l in f:
                if 'tripo_text_to_model' not in l or 'tool_use' not in l:
                    continue
                try:
                    c = (json.loads(l).get('message') or {}).get('content')
                except Exception:
                    continue
                for b in c if isinstance(c, list) else []:
                    if b.get('type') == 'tool_use' and str(b.get('name', '')).endswith('tripo_text_to_model'):
                        i = b.get('input') or {}
                        k = i.get('idempotency_key', '')
                        if k.startswith(prefix):
                            found[k] = (i.get('prompt_text'), i.get('negative_prompt'))
    return found


if __name__ == '__main__':
    import sys
    w = words()
    for k in sorted(w):
        if any(a in k for a in sys.argv[1:]) or len(sys.argv) == 1:
            print(k, len(w[k][0]))
