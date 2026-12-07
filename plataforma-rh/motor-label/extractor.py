import os
import re
import unicodedata

import pandas as pd
import pymupdf as fitz
from sqlalchemy import Integer, String, Text, create_engine, inspect, text


CLUSTERS_MARCA_PSIQUICA = {
    1: 'estabilidade',
    2: 'adaptabilidade',
    3: 'metodo',
    4: 'racionalidade',
    5: 'motivacao',
    6: 'combatividade',
    7: 'autoridade',
    8: 'expansividade',
    9: 'originalidade',
    10: 'sociabilidade',
    11: 'altruismo',
    12: 'dependencia',
    13: 'fragilidade'
}

ESCALAS_BIG_FIVE = {
    'abertura_as_experiencias',
    'consciencia',
    'extroversao',
    'afabilidade',
    'estabilidade_emocional'
}

PADRAO_CLUSTER = re.compile(
    r'\bCLUSTER\s*(\d{1,2})\s*[-–—]\s*'
    r'(ESTABILIDADE|ADAPTABILIDADE|METODO|RACIONALIDADE|MOTIVACAO|'
    r'COMBATIVIDADE|AUTORIDADE|EXPANSIVIDADE|ORIGINALIDADE|SOCIABILIDADE|'
    r'ALTRUISMO|DEPENDENCIA|FRAGILIDADE)'
    r'[\s\.\r\n]+(\d{1,3})\b',
    re.IGNORECASE
)

COLUNAS_TEXTO = {'texto_adjetivos_bruto', 'texto_subclusters_bruto'}

TIPOS_COLUNAS = {
    'nome_arquivo': String(255),
    'candidato_nome': String(255),
    'candidato_idade': Integer(),
    'candidato_ocupacao': String(255),
    **{
        f'cluster_{nome}': Integer()
        for nome in CLUSTERS_MARCA_PSIQUICA.values()
    },
    **{
        f'escala_{nome}_escore_g': Integer()
        for nome in ESCALAS_BIG_FIVE
    },
    **{nome: Text() for nome in COLUNAS_TEXTO}
}


def limpar_nome_coluna(nome):
    nome = unicodedata.normalize('NFKD', nome).encode(
        'ASCII', 'ignore'
    ).decode('utf-8')
    nome = re.sub(r'[^a-zA-Z0-9]+', '_', nome.strip().lower())
    return nome.strip('_')


def normalizar_texto(texto):
    texto = texto.replace('–', '-').replace('—', '-')
    return unicodedata.normalize('NFKD', texto).encode(
        'ASCII', 'ignore'
    ).decode('utf-8')


def extrair_texto_ordenado_pagina(pagina):
    blocos = pagina.get_text("blocks")
    blocos_texto = [b for b in blocos if b[6] == 0]
    blocos_ordenados = sorted(
        blocos_texto,
        key=lambda b: (round(b[0] / 120), round(b[1], 1))
    )
    return "\n".join(b[4].strip() for b in blocos_ordenados if b[4].strip())


def extrair_paginas_pdf(caminho_pdf):
    print(f"Processando: {caminho_pdf}")
    paginas_texto = []

    with fitz.open(caminho_pdf) as documento:
        for pagina in documento:
            paginas_texto.append(extrair_texto_ordenado_pagina(pagina))

    return paginas_texto


def extrair_marca_psiquica(texto_bruto):
    clusters = {
        f'cluster_{nome}': 0
        for nome in CLUSTERS_MARCA_PSIQUICA.values()
    }
    texto_normalizado = normalizar_texto(texto_bruto)

    for numero, nome_encontrado, escore in PADRAO_CLUSTER.findall(texto_normalizado):
        numero_cluster = int(numero)
        nome_esperado = CLUSTERS_MARCA_PSIQUICA.get(numero_cluster)
        nome_normalizado = limpar_nome_coluna(nome_encontrado)
        pontuacao = int(escore)

        if nome_esperado == nome_normalizado and 0 <= pontuacao <= 100:
            clusters[f'cluster_{nome_esperado}'] = pontuacao

    return clusters


def extrair_big_five(texto_bruto):
    big_five = {
        f'escala_{nome}_escore_g': 0
        for nome in ESCALAS_BIG_FIVE
    }
    padrao_escalas = re.compile(
        r"\d+\)\s+([a-zA-ZÀ-ÿ\s\-\(\):]+?)\s+"
        r"(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+)"
    )

    for nome_escala, _, _, _, escore_g in padrao_escalas.findall(texto_bruto):
        nome_limpo = limpar_nome_coluna(nome_escala.split('(')[0])
        if nome_limpo in ESCALAS_BIG_FIVE:
            big_five[f'escala_{nome_limpo}_escore_g'] = int(escore_g)

    return big_five


def garantir_colunas_dinamicas(engine, dados):
    inspetor = inspect(engine)

    if not inspetor.has_table('resultados_label'):
        return

    colunas_existentes = {
        coluna['name']
        for coluna in inspetor.get_columns('resultados_label')
    }

    with engine.begin() as conexao:
        for chave in dados:
            if chave not in TIPOS_COLUNAS:
                raise ValueError(f'Coluna não permitida: {chave}')

            if chave not in colunas_existentes:
                if chave in COLUNAS_TEXTO:
                    tipo_sql = "TEXT"
                elif isinstance(TIPOS_COLUNAS[chave], Integer):
                    tipo_sql = "INT DEFAULT 0"
                else:
                    tipo_sql = "VARCHAR(255)"

                conexao.execute(text(
                    f'ALTER TABLE resultados_label '
                    f'ADD COLUMN `{chave}` {tipo_sql}'
                ))


def extrair_dados_label(paginas):
    texto_completo = "\n".join(paginas)
    dados_extraidos = extrair_marca_psiquica(texto_completo)
    dados_extraidos.update(extrair_big_five(texto_completo))

    dados_extraidos.update({
        'candidato_nome': None,
        'candidato_idade': None,
        'candidato_ocupacao': None,
        'texto_adjetivos_bruto': paginas[7] if len(paginas) > 7 else '',
        'texto_subclusters_bruto': paginas[9] if len(paginas) > 9 else ''
    })

    padrao_identificacao = r"([A-ZÀ-Ÿ\s]+),\s+(\d+)\s+anos"
    match_id = re.search(padrao_identificacao, texto_completo)

    if match_id:
        dados_extraidos['candidato_nome'] = match_id.group(1).strip().title()
        dados_extraidos['candidato_idade'] = int(match_id.group(2))

    padrao_ocupacao = r"OCUPA(?:C|Ç)(?:A|Ã)O ATUAL:\s+(.*)"
    match_ocupacao = re.search(
        padrao_ocupacao, texto_completo, re.IGNORECASE
    )

    if match_ocupacao:
        dados_extraidos['candidato_ocupacao'] = match_ocupacao.group(1).strip()

    return dados_extraidos


def main():
    pastas = ['entrada', 'processados', 'erros']

    for pasta in pastas:
        os.makedirs(pasta, exist_ok=True)

    arquivos = [
        f for f in os.listdir('entrada')
        if f.lower().endswith('.pdf')
    ]

    if not arquivos:
        print("Nenhum PDF encontrado na pasta 'entrada'.")
        return

    engine = create_engine(
        'mysql+pymysql://root:root@localhost:3306/label_db'
    )

    for arquivo in arquivos:
        caminho_origem = os.path.join('entrada', arquivo)

        try:
            paginas = extrair_paginas_pdf(caminho_origem)
            dados = extrair_dados_label(paginas)
            dados['nome_arquivo'] = arquivo

            garantir_colunas_dinamicas(engine, dados)

            df = pd.DataFrame([dados])

            with engine.begin() as conexao:
                if inspect(conexao).has_table('resultados_label'):
                    conexao.execute(
                        text(
                            "DELETE FROM resultados_label "
                            "WHERE nome_arquivo = :nome"
                        ),
                        {"nome": arquivo}
                    )

                df.to_sql(
                    'resultados_label',
                    con=conexao,
                    if_exists='append',
                    index=False,
                    dtype=TIPOS_COLUNAS
                )

            caminho_destino = os.path.join('processados', arquivo)
            os.replace(caminho_origem, caminho_destino)
            print(
                f"Sucesso: {arquivo} enviado ao banco "
                "e movido para 'processados'.\n"
            )

        except Exception as e:
            print(f"Erro ao processar {arquivo}: {e}")
            caminho_destino = os.path.join('erros', arquivo)
            os.replace(caminho_origem, caminho_destino)


if __name__ == "__main__":
    main()