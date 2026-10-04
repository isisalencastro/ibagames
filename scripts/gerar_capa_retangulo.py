"""
Capa d'O Retangulo do dia, no mesmo desenho medido das outras duas capas.

Layout lido e medido na capa do No do dia (1200x675) e replicado aqui:
  - marca "JOGOS IBA" no alto a esquerda, azul, caixa alta, espacada;
  - titulo do jogo, Archivo Black, quase preto;
  - subtitulo de formato em duas linhas, Inter Regular;
  - painel claro com o mascote (recortado da capa do No do dia, que ja e a arte
    aprovada da marca: recortar e melhor do que redesenhar o personagem);
  - linha pontilhada ligando o mascote ao tabuleiro;
  - painel do tabuleiro, com a grade e um recorte valido do jogo REAL (dia 1);
  - endereco do site em azul, sob o tabuleiro.

Uso:
  python3 scripts/gerar_capa_retangulo.py
"""
import json
import pathlib
import sys

from PIL import Image, ImageDraw, ImageFont

RAIZ = pathlib.Path(__file__).resolve().parent.parent
CAPA_IRMA = RAIZ / "assets/img/capa-no-do-dia.png"
DADOS = RAIZ / "assets/data/retangulo-do-dia.json"
SAIDA_GRANDE = RAIZ / "assets/img/capa-retangulo-do-dia.png"
SAIDA_CARTAO = RAIZ / "assets/img/capa-retangulo-do-dia-800.png"

F_ARCHIVO = "/opt/data/profiles/pessoal/workspace/pessoal/fontes/ArchivoBlack.ttf"
F_INTER = "/opt/data/profiles/pessoal/workspace/pessoal/fontes/Inter-400.ttf"
F_INTER_SEMI = "/opt/data/backups/pc/2026-10-04/conteudo/iba/destaques/fontes/Inter-SemiBold.ttf"
F_INTER_BOLD = "/opt/data/backups/pc/2026-10-04/conteudo/iba/destaques/fontes/Inter-Bold.ttf"

AZUL = "#185CB6"
AZUL_ESCURO = "#124C97"
AZUL_CLARO = "#7FA6D9"
AZUL_PONTO = "#185CB6"
AZUL_PAINEL = "#E9EEF6"
BORDA_PAINEL = "#B9D2EE"
GRADE = "#DCE6F2"
TINTA = "#101828"
CINZA = "#1F2937"
FUNDO_RETANGULO = "#E8F0FB"

L, A = 1200, 675
MARGEM = 70

# zonas medidas na capa irma
PAINEL_MASCOTE = (45, 265, 385, 610)
PAINEL_TABULEIRO = (690, 195, 1065, 550)


def fonte(caminho, tamanho):
    try:
        return ImageFont.truetype(caminho, tamanho)
    except OSError as erro:
        raise SystemExit(f"fonte nao carregou: {caminho} ({erro})")


def largura_texto(draw, texto, font):
    return draw.textbbox((0, 0), texto, font=font)[2]


def desenhar_espacado(draw, xy, texto, font, preencha, espaco):
    """PIL nao tem letter-spacing: desenha letra a letra com avanco extra."""
    x, y = xy
    for letra in texto:
        draw.text((x, y), letra, font=font, fill=preencha)
        x += largura_texto(draw, letra, font) + espaco
    return x


def ajustar_fonte(draw, texto, caminho, tamanho_max, largura_max):
    tamanho = tamanho_max
    while tamanho > 12:
        font = fonte(caminho, tamanho)
        if largura_texto(draw, texto, font) <= largura_max:
            return font
        tamanho -= 1
    return fonte(caminho, tamanho)


def quadrado_arredondado(draw, caixa, raio, **kwargs):
    draw.rounded_rectangle(caixa, radius=raio, **kwargs)


def desenhar_tabuleiro(img, dia):
    desenho = ImageDraw.Draw(img)
    x0, y0, x1, y1 = PAINEL_TABULEIRO
    quadrado_arredondado(desenho, PAINEL_TABULEIRO, 14, fill="#FFFFFF", outline=BORDA_PAINEL, width=2)

    lado = dia["lado"]
    area = 330
    gx = x0 + (x1 - x0 - area) // 2
    gy = y0 + 26
    passo = area / lado

    # grade fina
    for i in range(lado + 1):
        p = round(gx + i * passo)
        desenho.line([(p, gy), (p, gy + area)], fill=GRADE, width=1)
        desenho.line([(gx, gy + i * passo), (gx + area, gy + i * passo)], fill=GRADE, width=1)

    # retangulos da solucao do dia 1: o recorte de verdade que o jogo aceita
    for (r, c, altura, largura) in dia["solucao"]:
        caixa = [
            gx + c * passo + 1,
            gy + r * passo + 1,
            gx + (c + largura) * passo - 1,
            gy + (r + altura) * passo - 1,
        ]
        quadrado_arredondado(desenho, caixa, 5, fill=FUNDO_RETANGULO, outline=AZUL, width=2)

    fonte_numero = fonte(F_ARCHIVO, 21)
    for r in range(lado):
        for c in range(lado):
            numero = dia["numeros"][r][c]
            if not numero:
                continue
            texto = str(numero)
            cx = gx + c * passo + passo / 2
            cy = gy + r * passo + passo / 2
            caixa = desenho.textbbox((0, 0), texto, font=fonte_numero)
            desenho.text((cx - (caixa[2] - caixa[0]) / 2, cy - (caixa[3] - caixa[1]) / 2 - caixa[1]),
                         texto, font=fonte_numero, fill=TINTA)

    fonte_url = fonte(F_INTER_BOLD, 23)
    url = "jogos.ibaestudio.com"
    # Medido na capa irma: o endereco comeca na borda esquerda do painel do tabuleiro
    # (x=700) e a tinta vai de y=598 a 621. Nao e centralizado: e alinhado ao painel.
    desenho.text((700, 595), url, font=fonte_url, fill=AZUL)


def desenhar_mascote(img):
    irma = Image.open(CAPA_IRMA).convert("RGB")
    if irma.size != (L, A):
        raise SystemExit(f"capa irma com tamanho inesperado: {irma.size}")
    painel = irma.crop(PAINEL_MASCOTE)
    img.paste(painel, PAINEL_MASCOTE[:2])


def desenhar_pontilhado(desenho):
    # Medido na capa irma: 7 pontos que crescem da esquerda para a direita, de x=466 a
    # x=684, com o maior em ~22 px de diametro (y de 355 a 377).
    x0, x1, y = 470, 673, 366
    n = 7
    for i in range(n):
        raio = 4 + i * (11 - 4) / (n - 1)
        cx = x0 + (x1 - x0) * i / (n - 1)
        desenho.ellipse([cx - raio, y - raio, cx + raio, y + raio], fill=AZUL_CLARO)


def montar():
    with open(DADOS, encoding="utf-8") as arquivo:
        dados = json.load(arquivo)
    dia = dados["dias"][0]

    img = Image.new("RGB", (L, A), "#FFFFFF")
    desenho = ImageDraw.Draw(img)

    desenhar_mascote(img)
    desenhar_tabuleiro(img, dia)
    desenhar_pontilhado(desenho)

    fonte_marca = fonte(F_INTER_SEMI, 15)
    desenhar_espacado(desenho, (MARGEM, 38), "JOGOS IBA", fonte_marca, AZUL, 1.6)

    titulo = "O Retângulo do dia"
    fonte_titulo = ajustar_fonte(desenho, titulo, F_ARCHIVO, 52, 520)
    desenho.text((MARGEM, 70), titulo, font=fonte_titulo, fill=TINTA)

    fonte_sub = fonte(F_INTER, 19)
    desenho.text((MARGEM, 152), "Uma grade nova a cada dia,", font=fonte_sub, fill=CINZA)
    desenho.text((MARGEM, 176), "igual para todo mundo.", font=fonte_sub, fill=CINZA)

    img.save(SAIDA_GRANDE, optimize=True)
    img.resize((800, 450), Image.LANCZOS).save(SAIDA_CARTAO, optimize=True)

    # laudo
    folga_topo = 38
    folga_base = A - 610
    print(f"ok: {SAIDA_GRANDE} ({img.size[0]}, {img.size[1]})")
    print(f"ok: {SAIDA_CARTAO} (800, 450) LANCZOS")
    print(f"titulo: {fonte_titulo.size}px | marca: 15px | subtitulo: 19px | url: 23px")
    print(f"cores: azul {AZUL} | tinta {TINTA} | painel {AZUL_PAINEL} | fundo #FFFFFF")
    print(f"mascote: recorte {PAINEL_MASCOTE[2]-PAINEL_MASCOTE[0]}x{PAINEL_MASCOTE[3]-PAINEL_MASCOTE[1]} de {CAPA_IRMA.name}")
    print(f"tabuleiro: dia {dia['n']} ({dia['retangulos']} retangulos, {dia['solucoes']} solucao)")
    print(f"folga de topo: {folga_topo}px | folga de base: {folga_base}px")
    return 0


if __name__ == "__main__":
    sys.exit(montar())
