"""
O Retangulo do dia: gerador do arquivo do ano.

Mecanica (Shikaku): divida a grade inteira em retangulos, cada retangulo com
exatamente um numero dentro, e a area do retangulo igual a esse numero.

Como o tabuleiro nasce
  1. A grade e partida em retangulos por busca com sorteio (recursiva, preenchendo
     sempre a primeira casa vazia em ordem de leitura: essa casa e, obrigatoriamente,
     o canto superior esquerdo do retangulo dela).
  2. Em cada retangulo se coloca um numero (a area dele) em uma casa sorteada.
  3. O solver confere quantas solucoes o tabuleiro tem. O dia so entra no arquivo
     se tiver EXATAMENTE UMA solucao, ou, quando o sorteio nao chega la, se tiver
     ao menos uma (nunca entra tabuleiro insolucel). O arquivo guarda a contagem
     por dia, e a solucao guardada serve so para o botao de ver a resposta.

Uso:
  python3 gerar_retangulo_do_dia.py gerar 400 2026-10-04
  python3 gerar_retangulo_do_dia.py gerar 6 2026-10-04 /tmp/teste.json   (saida opcional)
  python3 gerar_retangulo_do_dia.py conferir assets/data/retangulo-do-dia.json

CUIDADO: sem o quarto argumento, "gerar" SOBRESCREVE o arquivo do ano. Para testar
o gerador, passe um caminho fora do repositorio.
"""

import json
import random
import sys
from datetime import date, timedelta

LADO_PADRAO = 6
RETANGULOS_MIN = 6
RETANGULOS_MAX = 13


# ---------------------------------------------------------------- particao


def particionar(lado, rnd, min_pecas, max_pecas, tentativas=4000):
    """Devolve uma lista de retangulos (r, c, altura, largura) que cobre a grade.

    Sorteia retangulos ate a contagem cair na faixa pedida. A grade e pequena, entao
    repetir o sorteio e mais barato (e mais simples de ler) do que ponderar tamanho.
    """
    for _ in range(tentativas):
        grade = [[0] * lado for _ in range(lado)]
        retangulos = []

        def primeiro_vazio():
            for r in range(lado):
                for c in range(lado):
                    if grade[r][c] == 0:
                        return r, c
            return None

        def rec(rid):
            pos = primeiro_vazio()
            if pos is None:
                return True
            r, c = pos
            candidatos = []
            for altura in range(1, lado - r + 1):
                for largura in range(1, lado - c + 1):
                    if all(
                        grade[rr][cc] == 0
                        for rr in range(r, r + altura)
                        for cc in range(c, c + largura)
                    ):
                        candidatos.append((altura, largura))
            rnd.shuffle(candidatos)
            for altura, largura in candidatos:
                for rr in range(r, r + altura):
                    for cc in range(c, c + largura):
                        grade[rr][cc] = rid
                retangulos.append((r, c, altura, largura))
                if rec(rid + 1):
                    return True
                retangulos.pop()
                for rr in range(r, r + altura):
                    for cc in range(c, c + largura):
                        grade[rr][cc] = 0
            return False

        rec(1)
        if min_pecas <= len(retangulos) <= max_pecas:
            return retangulos
    return None


# ---------------------------------------------------------------- solver


def contar_solucoes(numeros, lado, limite=2):
    """Conta as solucoes (ate `limite`) de um tabuleiro.

    Mesma ideia da particao: a casa descoberta de menor ordem de leitura e o canto
    superior esquerdo do retangulo que a cobre, entao o leque de tentativas e pequeno.
    """
    coberto = [[False] * lado for _ in range(lado)]

    def rec():
        pos = None
        for r in range(lado):
            for c in range(lado):
                if not coberto[r][c]:
                    pos = (r, c)
                    break
            if pos:
                break
        if pos is None:
            return 1

        r, c = pos
        total = 0
        for altura in range(1, lado - r + 1):
            for largura in range(1, lado - c + 1):
                area = altura * largura
                valido = True
                alvo = None
                quantos = 0
                for rr in range(r, r + altura):
                    for cc in range(c, c + largura):
                        if coberto[rr][cc]:
                            valido = False
                            break
                        if numeros[rr][cc]:
                            quantos += 1
                            alvo = numeros[rr][cc]
                    if not valido:
                        break
                if not valido or quantos != 1 or area != alvo:
                    continue
                for rr in range(r, r + altura):
                    for cc in range(c, c + largura):
                        coberto[rr][cc] = True
                total += rec()
                for rr in range(r, r + altura):
                    for cc in range(c, c + largura):
                        coberto[rr][cc] = False
                if total >= limite:
                    return total
        return total

    return rec()


def com_numeros(retangulos, lado, rnd):
    """Coloca um numero (a area) por retangulo, numa casa sorteada dele."""
    numeros = [[0] * lado for _ in range(lado)]
    for (r, c, altura, largura) in retangulos:
        casa_r = r + rnd.randrange(altura)
        casa_c = c + rnd.randrange(largura)
        numeros[casa_r][casa_c] = altura * largura
    return numeros


# ---------------------------------------------------------------- um dia


def montar_dia(indice, data_iso, lado, rnd):
    """Monta o tabuleiro de um dia. Prefere solucao unica; aceita o solucel."""
    melhor = None
    for _ in range(120):
        retangulos = particionar(lado, rnd, RETANGULOS_MIN, RETANGULOS_MAX)
        if not retangulos:
            continue
        for _ in range(120):
            numeros = com_numeros(retangulos, lado, rnd)
            quantas = contar_solucoes(numeros, lado, limite=2)
            if quantas == 0:
                continue
            candidato = {
                "n": indice,
                "data": data_iso,
                "lado": lado,
                "numeros": numeros,
                "solucao": [[r, c, a, l] for (r, c, a, l) in retangulos],
                "solucoes": quantas,
                "retangulos": len(retangulos),
            }
            if quantas == 1:
                return candidato
            if melhor is None:
                melhor = candidato
    if melhor is None:
        raise SystemExit(f"nao consegui montar o tabuleiro do dia {indice} ({data_iso})")
    return melhor


# ---------------------------------------------------------------- comandos


def conferir_solucao(dia):
    """Confere, sem sorteio, que a solucao guardada respeita as tres regras."""
    lado = dia["lado"]
    numeros = dia["numeros"]
    coberto = [[0] * lado for _ in range(lado)]
    for (r, c, altura, largura) in dia["solucao"]:
        numeros_dentro = [
            numeros[rr][cc]
            for rr in range(r, r + altura)
            for cc in range(c, c + largura)
            if numeros[rr][cc]
        ]
        if len(numeros_dentro) != 1:
            return f"dia {dia['n']}: retangulo com {len(numeros_dentro)} numeros"
        if numeros_dentro[0] != altura * largura:
            return f"dia {dia['n']}: area {altura * largura} != numero {numeros_dentro[0]}"
        for rr in range(r, r + altura):
            for cc in range(c, c + largura):
                if rr >= lado or cc >= lado:
                    return f"dia {dia['n']}: retangulo sai da grade"
                coberto[rr][cc] += 1
    for r in range(lado):
        for c in range(lado):
            if coberto[r][c] != 1:
                return f"dia {dia['n']}: casa {r},{c} coberta {coberto[r][c]} vezes"
    return None


def comando_gerar(quantos, inicio_iso, destino="assets/data/retangulo-do-dia.json"):
    lado = LADO_PADRAO
    inicio = date.fromisoformat(inicio_iso)
    dias = []
    unicos = 0
    for i in range(quantos):
        dia_iso = (inicio + timedelta(days=i)).isoformat()
        rnd = random.Random(f"retangulo-do-dia:{inicio_iso}:{i}")
        dia = montar_dia(i + 1, dia_iso, lado, rnd)
        erro = conferir_solucao(dia)
        if erro:
            raise SystemExit(f"tabuleiro invalido: {erro}")
        if dia["solucoes"] == 1:
            unicos += 1
        dias.append(dia)

    saida = {
        "jogo": "O Retangulo do dia",
        "inicio": inicio_iso,
        "lado": lado,
        "dias": dias,
    }
    caminho = destino
    with open(caminho, "w", encoding="utf-8") as arquivo:
        json.dump(saida, arquivo, ensure_ascii=False, separators=(",", ":"))
    print(f"gerado: {caminho}")
    print(f"dias: {len(dias)} | de {inicio_iso} a {dias[-1]['data']} | lado {lado}x{lado}")
    print(f"solucao unica: {unicos} de {len(dias)} ({100 * unicos // len(dias)}%)")
    print(f"retangulos por dia: menor {min(d['retangulos'] for d in dias)} | "
          f"maior {max(d['retangulos'] for d in dias)}")
    print(f"solucoes declaradas: {sorted(set(d['solucoes'] for d in dias))}")
    print(f"primeiro dia: {json.dumps(dias[0], ensure_ascii=False)}")


def comando_conferir(caminho):
    with open(caminho, encoding="utf-8") as arquivo:
        dados = json.load(arquivo)
    lado = dados["lado"]
    problemas = 0
    contagens = {}
    for dia in dados["dias"]:
        erro = conferir_solucao(dia)
        if erro:
            print(f"FALHA {erro}")
            problemas += 1
            continue
        esperado = dia["solucoes"]
        real = contar_solucoes(dia["numeros"], dia["lado"], limite=2)
        contagens[real] = contagens.get(real, 0) + 1
        if real == 0:
            print(f"FALHA dia {dia['n']}: tabuleiro sem solucao")
            problemas += 1
        if esperado != real:
            print(f"FALHA dia {dia['n']}: arquivo diz {esperado} solucoes, solver achou {real}")
            problemas += 1
    area_esperada = lado * lado
    for dia in dados["dias"]:
        if len(dia["numeros"]) != lado or any(len(linha) != lado for linha in dia["numeros"]):
            print(f"FALHA dia {dia['n']}: grade fora de {lado}x{lado}")
            problemas += 1
        if sum(sum(linha) for linha in dia["numeros"]) != area_esperada:
            print(f"FALHA dia {dia['n']}: numeros nao somam {area_esperada}")
            problemas += 1
    print(f"conferido: {len(dados['dias'])} dias | problemas: {problemas}")
    print(f"distribuicao de solucoes: {contagens}")
    return 1 if problemas else 0


if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    if sys.argv[1] == "gerar":
        quantos = int(sys.argv[2]) if len(sys.argv) > 2 else 400
        inicio = sys.argv[3] if len(sys.argv) > 3 else "2026-10-04"
        destino = sys.argv[4] if len(sys.argv) > 4 else "assets/data/retangulo-do-dia.json"
        comando_gerar(quantos, inicio, destino)
    elif sys.argv[1] == "conferir":
        caminho = sys.argv[2] if len(sys.argv) > 2 else "assets/data/retangulo-do-dia.json"
        sys.exit(comando_conferir(caminho))
    else:
        raise SystemExit(__doc__)
