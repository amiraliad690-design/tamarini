"""Compares js/plans.js with the three plan files (PDF): names, alternatives, sets, repetitions, rest.

    python3 tests/check-plans.py front-back.pdf push-pull-legs.pdf year.pdf

The names are read from the video links in the files, the numbers from their place on the page. The Arabic
text in the files is stored in a private font code, so muscles and notes have to be compared by eye.
Needs pypdf and pdftotext.
"""
import json, re, subprocess, sys, urllib.parse
import xml.etree.ElementTree as ET
from pathlib import Path
import pypdf

APP = Path(__file__).resolve().parent.parent
PLANS = json.loads(subprocess.run(
    ['node', '--input-type=module', '-e', f"import {{ PLANS }} from '{(APP / 'js/plans.js').as_uri()}'; console.log(JSON.stringify(PLANS))"],
    capture_output=True, text=True, check=True).stdout)
# right edge of the two name columns, the sets column and the rest column, in points
COLUMNS = {
    'front-back': dict(name=(500, 540), other=(380, 415), sets=(135, 215), rest=(35, 126)),
    'push-pull-legs': dict(name=(540, 570), other=None, sets=(226, 302), rest=(183, 226)),
    'year': dict(name=(540, 570), other=(430, 460), sets=(198, 282), rest=(152, 198)),
}
FIRST_PAGE = {'front-back': 4, 'push-pull-legs': 4, 'year': 4}


def links(page):
    """[(top, bottom, right edge, name)], the lines of one wrapped name joined."""
    height, found = float(page.mediabox.height), []
    for note in page.get('/Annots') or []:
        uri = (note.get_object().get('/A') or {}).get('/URI') or ''
        if 'youtube' not in uri:
            continue
        words = urllib.parse.parse_qs(urllib.parse.urlparse(uri).query)['search_query'][0]
        x0, y0, x1, y1 = (float(v) for v in note.get_object()['/Rect'])
        found.append((height - max(y0, y1), height - min(y0, y1), max(x0, x1), re.sub(r' (proper form tutorial|form)$', '', words)))
    joined = []
    for top, bottom, right, name in sorted(found, key=lambda f: (round(f[2]), f[0])):
        last = joined[-1] if joined else None
        if last and last[3] == name and abs(last[2] - right) < 2 and top - last[1] < 6:
            joined[-1] = (last[0], bottom, right, name)
        else:
            joined.append((top, bottom, right, name))
    return joined


def words(path, page):
    text = subprocess.run(['pdftotext', '-bbox', '-f', str(page), '-l', str(page), path, '-'], capture_output=True, text=True).stdout
    text = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f]', '', re.sub(r'&#x?0*([0-8bcefBCEF]|1[0-9a-fA-F]);', '', text))
    space = '{http://www.w3.org/1999/xhtml}'
    return [(float(w.get('yMin')), float(w.get('xMin')), float(w.get('xMax')), w.text or '') for w in ET.fromstring(text).iter(space + 'word')]


def plain(name):
    """Only letters and digits, so that line breaks and hyphens do not matter."""
    return re.sub(r'[^a-z0-9°+&]', '', name.casefold())


def base(name):
    """The links leave out what stands in brackets."""
    return plain(re.sub(r'\([^()]*\)', '', name.split(" + Farmer's")[0]))


def numbers(text):
    return sorted(int(n) for n in re.findall(r'\d+', text))


def expected_sets(sets, plan):
    found = []
    for part in sets.replace('&', '+').split('+'):
        n, reps = re.match(r'\s*(\d+)x(MAX|\d+(?:-\d+)?)', part).groups()
        found += [int(n)] + ([] if reps == 'MAX' else numbers(reps))
    if ' RP' in sets:
        found.append(10)
    if '&' in sets:  # both files write "3 × (12 + 12)" and "3 × 12 + 30 m": the 3 stands there once
        found.remove(3)
    return sorted(found)


def expected_rest(rest, plan, label):
    if plan == 'front-back':
        words = {'120-180': [2, 3], '90-120': [90], '120': [], '0': [int(label or 0)]}
        return words.get(rest, numbers(rest))
    return [0, 2] if rest == '0' else numbers(rest)


bad, rows = [], 0
for plan, path in zip(PLANS, sys.argv[1:]):
    pdf, box, page = pypdf.PdfReader(path), COLUMNS[plan['id']], FIRST_PAGE[plan['id']]
    for block in plan['blocks']:
        for day, table in block['days'].items():
            where = f"{plan['id']} from week {block['from']}, {day} (page {page})"
            found = links(pdf.pages[page - 1])
            main = sorted(f for f in found if box['name'][0] < f[2] < box['name'][1])
            other = sorted(f for f in found if box['other'] and box['other'][0] < f[2] < box['other'][1])
            lines = [[c.strip() for c in line.split('|')] + [''] * 6 for line in table.strip().split('\n')]
            if len(main) != len(lines):
                bad.append(f'{where}: {len(main)} exercises in the file, {len(lines)} in the app')
            everything, number = words(path, page), 0
            for i, (line, link) in enumerate(zip(lines, main)):
                rows += 1
                name = re.sub(r'^[A-D]\d: ', '', line[0]).split('=')[0]
                number += 0 if re.match(r'[A-D]2', line[0]) else 1
                if base(name) != plain(link[3]):
                    bad.append(f'{where}: "{link[3]}" in the file, "{name}" in the app')
                top = link[0] - 12
                bottom = main[i + 1][0] - 12 if i + 1 < len(main) else link[0] + 45
                near = [o[3] for o in other if top < (o[0] + o[1]) / 2 < bottom]
                alternative = re.sub(r'\s*\([\u0600-\u06ff\s]+\)$', '', line[1]).split('=')[0]
                if [plain(n) for n in near] != ([base(alternative)] if alternative else []):
                    bad.append(f'{where}, {name}: alternative {near} in the file, "{alternative}" in the app')
                # the names as printed, with their brackets and the A1 in front
                for column, want in ('name', line[0].split('=')[0]), ('other', alternative):
                    if not box[column]:
                        continue
                    right = box[column][1]
                    left = {'front-back': {'name': 415, 'other': 300}, 'push-pull-legs': {'name': 380}, 'year': {'name': 450, 'other': 360}}[plan['id']][column]
                    printed = ''.join(w for y, x0, x1, w in sorted((round(e[0]), *e[1:]) for e in everything)
                                      if top < y < bottom and left <= (x0 + x1) / 2 < right and re.match(r"[A-Za-z0-9°()+&'-]", w))
                    if plan['id'] == 'front-back':  # this file writes the superset as a number and a letter
                        want = re.sub(r'^[A-D]\d: ', '', want)
                    if plain(printed) != plain(want):
                        bad.append(f'{where}: "{printed}" printed in the file, "{want}" in the app')
                for column, want in ('sets', expected_sets(line[3], plan['id'])), ('rest', expected_rest(line[4], plan['id'], number)):
                    left, right = box[column]
                    have = sorted(n for y, x0, x1, w in everything if top < y < bottom and left <= (x0 + x1) / 2 < right for n in numbers(w))
                    if have != want:
                        bad.append(f'{where}, {name}: {column} {have} in the file, {want} in the app')
            page += 1
print(*bad, sep='\n')
print(f'{rows} rows compared, {len(bad)} differences')
sys.exit(bool(bad))
