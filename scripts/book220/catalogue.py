"""Build the descriptive communion catalogue from the manuscript used by the book."""
from pathlib import Path
import json
import subprocess
from lxml import html

ROOT = Path(__file__).resolve().parents[2]


def render(source):
    return subprocess.check_output(['pandoc', '-f', 'markdown', '-t', 'html5', '--wrap=none'], input=source, text=True)


def contents(heading):
    result = []
    node = heading.getnext()
    level = int(heading.tag[1])
    while node is not None:
        if node.tag in ('h2', 'h3', 'h4', 'h5', 'h6') and int(node.tag[1]) <= level:
            break
        result.append(html.tostring(node, encoding='unicode'))
        node = node.getnext()
    return ''.join(result)


def build():
    tree = html.fragment_fromstring(render((ROOT / 'docs/comunhao-divina-220.md').read_text()), create_parent='div')
    liturgies = []
    pantheons = []
    current = None
    for heading in tree.xpath('./h3|./h4'):
        identifier = heading.get('id', '')
        name = heading.text_content().strip()
        if heading.tag == 'h4' and identifier.startswith('liturgia-'):
            liturgies.append({'id': identifier, 'name': name, 'html': contents(heading)})
        elif heading.tag == 'h3' and name.startswith('Panteão '):
            current = {'id': identifier, 'name': name, 'entries': []}
            pantheons.append(current)
        elif heading.tag == 'h4' and current and identifier.startswith(current['id'] + '-'):
            current['entries'].append({'id': identifier, 'name': name, 'html': contents(heading)})
    assert len(liturgies) == 8, len(liturgies)
    assert len(pantheons) == 9, len(pantheons)
    assert [len(p['entries']) for p in pantheons] == [6] * 9
    data = {'version': '2.2.0', 'liturgies': liturgies, 'pantheons': pantheons}
    (ROOT / 'data/divine-communion-220.json').write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
    return data


if __name__ == '__main__':
    build()
