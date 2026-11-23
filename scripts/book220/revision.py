"""Apply the 2.2.0 manuscripts after every historical content transformation."""
from pathlib import Path
from html import escape
import re
from lxml import html
from book206.common import chapter
from .catalogue import render, build as build_communion_catalogue

ROOT = Path(__file__).resolve().parents[2]


def parse(item):
    return html.fragment_fromstring(item['html'], create_parent='div')


def save(item, tree):
    item['html'] = ''.join(html.tostring(node, encoding='unicode') for node in tree)


def plain(node):
    return ' '.join(node.text_content().split())


def markdown(name):
    return render((ROOT / 'docs' / name).read_text())


def replace_section(tree, identifier, replacement):
    found = tree.xpath('.//*[@id=$identifier]', identifier=identifier)
    if not found:
        raise AssertionError('Missing chapter section: ' + identifier)
    heading = found[0]
    parent = heading.getparent()
    position = parent.index(heading)
    level = int(heading.tag[1])
    nodes = []
    node = heading
    while node is not None:
        if node is not heading and isinstance(node.tag, str) and re.fullmatch('h[1-6]', node.tag) and int(node.tag[1]) <= level:
            break
        nodes.append(node)
        node = node.getnext()
    for node in nodes:
        parent.remove(node)
    if replacement:
        for node in html.fragments_fromstring(replacement):
            if not isinstance(node, str):
                parent.insert(position, node)
                position += 1


def replace_range(tree, start, stop, replacement):
    first = tree.xpath('.//*[@id=$id]', id=start)[0]
    last = tree.xpath('.//*[@id=$id]', id=stop)[0]
    parent = first.getparent()
    assert parent is last.getparent(), (start, stop)
    position = parent.index(first)
    for node in list(parent)[position:parent.index(last)]:
        parent.remove(node)
    for node in html.fragments_fromstring(replacement):
        if not isinstance(node, str):
            parent.insert(position, node)
            position += 1


def rewrite(tree, old, new):
    for node in tree.iter():
        if not isinstance(node.tag, str):
            continue
        for attr in ('text', 'tail'):
            value = getattr(node, attr)
            if value:
                setattr(node, attr, value.replace(old, new))


def replace_paragraph(node, text):
    for child in list(node):
        node.remove(child)
    node.text = text


def note(tree, at, identifier, text):
    for old in tree.xpath('.//*[@id=$id]', id=identifier):
        old.getparent().remove(old)
    anchor = tree.xpath('.//*[@id=$id]', id=at)[0]
    anchor.addnext(html.fragment_fromstring('<p id="' + identifier + '">' + escape(text) + '</p>'))


CONTROL = '''## Carga e Teste de Controle {#carga-e-teste-de-controle}

Registre de 0 a 10 Cargas efetivas; permanecem até uma redução válida. Temporárias entram nos Controles elegíveis, mas não antecipam a fase. O Controle usa somente Presença + Controle da Corrupção: treinamento +2, +5 ou +10. Com Presença 0, destreinado usa 1d20 −4 e treinado usa 1d20 mais seu treinamento, sem o −4.

### Controle por contexto {#controle-por-contexto}

| Evento | CD e momento |
| --- | --- |
| Controle comum da Marca: Enxertos sob pressão, Parcial, Completa, Ampliação Controlada e troca de Cargas por Karma | 12 + Carga efetiva atual + temporárias elegíveis, no momento do gatilho |
| Técnica da Matriz Corrupta | 14 + Carga efetiva atual + todas as temporárias aplicáveis; conserve o momento do Grau |
| Retomar o controle na Ruptura | 24 fixa no início do turno; não some Carga 10 novamente |

| Carga efetiva sem temporárias | Controle comum | Matriz Corrupta |
| --- | --- | --- |
| 8 | CD 20 | CD 22 |
| 9 | CD 21 | CD 23 |

Com Controle 1 (+2), o teto sem outros bônus é 22 (20 +2): o Controle comum é alcançável mesmo em 9 Cargas, CD 21. Mais d20 aumentam a chance de atingir esse teto, sem elevá-lo; 20 natural não garante sucesso universal. Temporárias aumentam a CD conforme a origem.

Declare as opções e registre Cargas antes do teste. Rede, Ampliação, desconto e Matriz usados na mesma execução pedem um único Controle pela CD mais exigente, sem duplicar a consequência da mesma falha. Controle integra a ação, sem ação ou Karma adicionais; não substitui o ataque contra CA, a oposição nem a defesa do alvo. A Ampliação pode funcionar mesmo quando seu Controle falhar.

Temporárias do desconto e do risco são registradas por origem: em sucesso, metade arredondada para baixo torna-se efetiva; na falha, todas, mais consequências expressas. A recusa à Intrusão tem sua própria consequência. Ocultista conserva Vantagem e +2 no Controle, não no ataque. Tolerância do Demônio aplica-se somente aos Controles gerais e à parcela efetivamente paga em Vida nos termos raciais; não reduz a CD 24 da Ruptura.

Corrupção usada numa ação elegível contra CD pode obter seu efeito pela regra própria da fonte, sem eliminar o Controle. Isso não concede acesso a Graus, efeitos, alvos ou custos ausentes. CA e oposições continuam sendo roladas.
'''

DEBT = '''## A dívida da Marca {#a-dívida-da-marca}

O preço da Marca cobra energia vital ou espiritual. Sempre que o pedágio exigir 2, 4 ou 6 pontos, escolha como quitar cada parcela de 2: perder 2 Vida direta, ignorando armadura e Resistência; pagar mais 2 Karma da reserva livre; ou consumir 2 de Escudo Temporário já ativo sobre si. Pode combinar pagamentos: 4 pontos podem ser 2 Vida e 2 Karma.

Karma adicional não recebe desconto de técnica conhecida nem de Cargas temporárias. Apure-o depois de pagar a técnica. Escudo já ativo precisa ter saldo para a parcela escolhida; não crie um escudo retroativo. Se Karma e Escudo forem insuficientes, o restante recai sobre a Vida. A tolerância racial que reduz perda corrupta de Vida só se aplica à parcela realmente paga em Vida e no limite próprio por rodada; não cria desconto de Karma ou crédito de Escudo.

| Grau | Pedágio preservado |
| --- | --- |
| I | Falha no Controle acrescenta 1 Carga temporária. |
| II | Ativação acrescenta 1 temporária; na falha, quite 2 pontos após o resultado. |
| III | Acrescente 1 temporária, quite 2 pontos e faça Controle no fim do turno. |
| IV | Acrescente 1 efetiva e 1 temporária, quite 4 pontos e faça Controle imediato. |
| V | Acrescente 1 efetiva e 2 temporárias, quite 6 pontos e faça Controle imediato com Desvantagem. |

Na Matriz Corrupta, Controle é CD 14 + Carga efetiva atual + todas as temporárias aplicáveis. Demais usos comuns seguem CD 12 + Carga efetiva + temporárias elegíveis; Ruptura é CD 24 fixa. Um mesmo uso não cobra dois Controles por reunir esses gatilhos. Chegar a 10 Cargas aciona a Ruptura após a resolução.
'''

DISCOUNT = '''## Trocar risco de Corrupção por Karma {#trocar-risco-de-corrupção-por-karma}

Ao declarar uma técnica corrompida, escolha temporárias inteiras até o Grau; cada uma desconta 2 Karma, mínimo 1 Karma pago e sem escolher desconto inutilizável. Some as temporárias elegíveis à CD comum 12 + Carga efetiva ou à CD 14 + Carga efetiva quando houver Matriz Corrupta. Depois do Controle, sucesso converte metade das temporárias em efetivas, arredondada para baixo; falha converte todas.

Ampliação Controlada e rede na mesma ação concedem apenas uma Carga pela falha compartilhada. As temporárias do desconto e a Carga automática de Abandonar o Controle continuam adicionais. Declare tudo antes da rolagem e use a maior CD cabível, preservando o momento do Grau. Um custo expresso de Carga é pago uma vez, sem duplicá-lo pela mesma falha.

Exemplo de uso comum: técnica de Grau III a 7 Karma, Carga efetiva 4 e três temporárias paga 1 Karma e testa CD 12 + 4 + 3 = 19; em sucesso recebe uma efetiva e em falha três. Se a técnica pertencer à Matriz Corrupta, a mesma execução testa CD 14 + 4 + 3 = 21. Abandonar o Controle acrescenta sua efetiva antes da CD; não conte a mesma Carga duas vezes. A ficha limita a 10 e inicia Ruptura após a resolução que alcançar esse valor.
'''

RUPTURE = '''## Ruptura {#ruptura}

Ao atingir 10 Cargas, conclua a ação que provocou o aumento, recolha a rede e encerre as transformações. A Voz assume uma intenção curta ligada à Marca por até três rodadas. No início de cada turno, Presença + Controle da Corrupção CD 24 fixa permite retomar o controle; não some Carga 10 nem aplique Tolerância racial a essa CD. Auxílio exige vínculo, contenção ou fonte compatível. O jogador participa das escolhas concretas e os limites da mesa continuam válidos.

Ao terminar, a Carga cai para 7 e o personagem fica Exausto pela Ruptura, não pelo simples fim de uma transformação. A Forma Completa permanece bloqueada até descanso longo seguro. Depois de retomar o controle, a rede segue sua capacidade atual e a Parcial pode ser ativada em 4–9 Cargas normalmente. Registre consequência coerente: relação ferida, rastro, item contaminado, lembrança ou atenção de uma entidade. A queda própria de 10 para 7 não consome o limite comum de limpeza.
'''

SPONTANEOUS = '''Fora de combate, o portador pode aplicar criativamente o Núcleo da própria Bênção sem consumir o Uso Criativo de combate de uma vez por cena. Tarefa simples e sem risco custa 0 Karma e é automática; sob pressa ou dificuldade, custa 1 Karma e Atributo regente + Manifestação da própria Bênção CD 12–15, sem Desvantagem por ser espontânea. Fenômeno, alcance e limites do Núcleo permanecem; Comunhão não é requisito para usar uma Bênção.'''


def apply(book):
    # All previous compilers finish first. This pass is the final mechanical authority.
    item = chapter(book, 14)
    tree = parse(item)
    replace_section(tree, 'carga-e-teste-de-controle', render(CONTROL))
    replace_section(tree, 'trocar-risco-de-corrupção-por-karma', render(DISCOUNT))
    mutations = __import__('json').loads((ROOT / 'data/corrupted-mutations.json').read_text())
    assert len(mutations) == 12
    mutation_list = '\n\n'.join('**' + m['name'] + ' -** ' + m['effect'] for m in mutations)
    source = (ROOT / 'docs/marca-tres-fases-220.md').read_text().replace('<!-- book220:mutations -->', mutation_list)
    replace_range(tree, 'marca-desperta-e-anatomia-intrusa', 'ruptura', render(source))
    replace_section(tree, 'ruptura', render(RUPTURE))
    save(item, tree)

    item = chapter(book, 10)
    tree = parse(item)
    replace_section(tree, 'a-dívida-da-marca', render(DEBT))
    for row in tree.xpath('.//tr'):
        cells = row.xpath('./td|./th')
        if len(cells) >= 6 and any('Divino' in plain(cell) for cell in cells[:1]):
            row.addnext(html.fragment_fromstring('<tr><td colspan="6">Matriz Divina: custos-base próprios de Grau I a V, respectivamente 3, 4, 5, 7 e 13 Karma. Dados-base: 1d8, 1d10, 2d6, 2d8 e 3d8.</td></tr>'))
            break
    else:
        note(tree, 'a-dívida-da-marca', 'custo-proprio-da-matriz-divina', 'A Matriz Divina usa custos-base próprios: Graus I a V custam 3, 4, 5, 7 e 13 Karma. Os dados-base são 1d8, 1d10, 2d6, 2d8 e 3d8.')
    for node in tree.xpath('.//p|.//li'):
        text = plain(node)
        if 'Favor' in text and ('divinas IV' in text or 'Matriz Divina' in text):
            text = re.sub(r'Técnicas divinas IV e V consomem também 1 Favor\.?', 'Milagres de qualquer Grau podem abater seu custo com Pontos Divinos: 1 PD reduz até 2 Karma, podendo chegar a 0 Karma, conforme o Capítulo 13.', text)
            replace_paragraph(node, text)
    save(item, tree)

    item = chapter(book, 12)
    tree = parse(item)
    for identifier in ('atribuição-elemental', 'elemento-no-ambiente', 'progressão-elemental'):
        replace_section(tree, identifier, '')
    replace_section(tree, 'manipulação-básica', markdown('elementos-criativos-220.md'))
    save(item, tree)

    item = chapter(book, 13)
    tree = parse(item)
    before = [plain(node) for node in tree.xpath('.//p/strong') if re.match(r'^\d+\.', plain(node))]
    replace_range(tree, 'comunhão-divina', 'bencaos-exclusivas', markdown('comunhao-divina-220.md'))
    note(tree, 'dom-inicial', 'uso-espontaneo-no-dom', SPONTANEOUS)
    note(tree, 'preparar-uma-outorga', 'uso-espontaneo-no-portal', SPONTANEOUS + ' Exemplos: #1 Coroa de Ozônio Vivo sente metais na zona de ionização de 4,5 m, inclusive por uma porta fina que não isole o fenômeno; 0 Karma em calma ou 1 Karma, CD 12, sob pressão. #5 Fita de Futuro Previsto mostra, a até 12 m, um companheiro perdendo o equilíbrio ao pisar numa tábua: são os dois segundos do movimento da criatura, não previsão autônoma da ponte. #12 Olho de Fadiga da Matéria revela a dobradiça ou viga mais frágil de uma cela observada a até 9 m, sem conceder destruição automática; 0–1 Karma conforme risco. Essas aplicações conservam os limites de cada Núcleo e deixam disponível o Uso Criativo posterior em combate.')
    after = [plain(node) for node in tree.xpath('.//p/strong') if re.match(r'^\d+\.', plain(node))]
    assert before == after and len(after) == 243, ('Outorgas altered', len(before), len(after))
    save(item, tree)
    build_communion_catalogue()

    item = chapter(book, 15)
    tree = parse(item)
    replace_section(tree, 'chamada-e-manutenção', markdown('invocacoes-ciclos-220.md'))
    rewrite(tree, 'manutenção 0, antes do acréscimo por criatura adicional', 'manutenção 0 em todos os ciclos, inclusive como criatura adicional')
    rewrite(tree, 'Chamada e manutenção', 'Chamada e manutenção (5 rodadas / entre cenas)')
    save(item, tree)

    item = chapter(book, 19)
    tree = parse(item)
    replace_section(tree, 'duracao-da-presenca-invocada', render('## Duração da presença invocada {#duracao-da-presenca-invocada}\n\nEm exploração e vigília, uma invocação paga Manutenção somente na transição entre cenas substanciais, por decisão do invocador. O primeiro esforço, uma mudança de tela ou 2 TE transcorridos não geram taxas independentes. Em combate, a Chamada cobre cinco rodadas próprias e a primeira renovação é na 6ª, depois na 11ª e 16ª. Cada criatura mantém seu próprio ciclo. Recusar o pagamento dispensa pacificamente, sem Fratura; manutenção-base 0 continua gratuita. O ciclo não converte durações de rodadas em horas.'))
    note(tree, 'poderes-durante-a-exploração', 'fontes-de-poder-em-exploracao', 'Manipulação Elemental cotidiana usa 0 Karma; Aplicada custa 1–2, reduzida em 1 com fonte abundante, conforme o Capítulo 12. Uso espontâneo do Núcleo da Bênção custa 0–1 Karma e preserva seu uso criativo de combate. Oração e Fontes Divinas recuperam PD pelo procedimento do Capítulo 13, respeitando tempo, saldo da Fonte e teto 10.')
    save(item, tree)

    item = chapter(book, 6)
    tree = parse(item)
    for node in tree.xpath('.//p|.//li'):
        text = plain(node)
        if 'A CD de Controle é 14 + Carga efetiva' in text:
            text = text.replace('A CD de Controle é 14 + Carga efetiva + Cargas temporárias elegíveis nos usos gerais do Capítulo 14 e 16 + Carga efetiva + Cargas temporárias nas técnicas da Matriz Corrupta do Capítulo 10', 'A CD de Controle é 12 + Carga efetiva + Cargas temporárias elegíveis nos usos gerais do Capítulo 14 e 14 + Carga efetiva + Cargas temporárias nas técnicas da Matriz Corrupta do Capítulo 10')
            replace_paragraph(node, text)
        if 'Custa 8 se você possuir Comunhão Divina 1' in text:
            replace_paragraph(node, text.replace('Custa 8 se você possuir Comunhão Divina 1 ou maior e um vínculo divino válido.', 'Custa 8 Karma se você possuir Comunhão Divina 1 ou maior e um vínculo divino válido, podendo ainda abater com Pontos Divinos: 1 PD reduz até 2 Karma, até 0 Karma.'))
        if 'Sincronia Tecno-Kármica' in text and 'Regência de Comando Neural reduz sua manutenção em 1 Karma' in text:
            replace_paragraph(node, text.replace('Regência de Comando Neural reduz sua manutenção em 1 Karma, com mínimo de 1 para manutenção positiva.', 'Regência de Comando Neural reduz em 1 Karma, mínimo 1 para manutenção positiva, o custo a cada ciclo de cinco rodadas ou entre cenas; manutenção-base 0 continua gratuita.'))
    save(item, tree)

    item = chapter(book, 11)
    tree = parse(item)
    note(tree, 'axiomas-autorais', 'regencia-ciclos-de-manutencao', 'Regência de Comando Neural reduz em 1 Karma, mínimo 1 para manutenção positiva, a Manutenção de Invocações e autômatos a cada ciclo de cinco rodadas ou entre cenas. Manutenção-base 0 permanece gratuita em qualquer posição; Chamada e comandos conservam seus custos próprios.')
    save(item, tree)

    item = chapter(book, 9)
    tree = parse(item)
    note(tree, 'canalização-improvisada', 'excecoes-de-manipulacao-220', 'A sobretaxa geral de improviso não se aplica à Manipulação Elemental Aplicada do Capítulo 12, às três Manobras Elementais Nativas nem ao uso espontâneo de Bênção em exploração do Capítulo 13. Cada procedimento conserva seus limites, custos e requisitos; isso não dispensa o custo de uma técnica estruturada.')
    save(item, tree)
