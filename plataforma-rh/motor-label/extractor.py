import os
import re
import pandas as pd
import pymupdf as fitz
import unicodedata
from sqlalchemy import create_engine, inspect, text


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

PADRAO_CLUSTER = re.compile(
    r'\bCLUSTER\s*(\d{1,2})\s*[-–—]\s*'
    r'(ESTABILIDADE|ADAPTABILIDADE|METODO|RACIONALIDADE|MOTIVACAO|'
    r'COMBATIVIDADE|AUTORIDADE|EXPANSIVIDADE|ORIGINALIDADE|SOCIABILIDADE|'
    r'ALTRUISMO|DEPENDENCIA|FRAGILIDADE)'
    r'\s+(\d{1,3})(?=\D|$)',
    re.IGNORECASE
)


def limpar_nome_coluna(nome):
    nome = unicodedata.normalize('NFKD', nome).encode('ASCII', 'ignore').decode('utf-8')
    nome = re.sub(r'[^a-zA-Z0-9]+', '_', nome.strip().lower())
    return nome.strip('_')


def normalizar_texto(texto):
    texto = texto.replace('–', '-').replace('—', '-')
    return unicodedata.normalize('NFKD', texto).encode('ASCII', 'ignore').decode('utf-8')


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


def garantir_colunas_clusters(engine):
    inspetor = inspect(engine)

    if not inspetor.has_table('resultados_label'):
        return

    colunas_existentes = {
        coluna['name']
        for coluna in inspetor.get_columns('resultados_label')
    }

    with engine.begin() as conexao:
        for nome in CLUSTERS_MARCA_PSIQUICA.values():
            coluna = f'cluster_{nome}'
            if coluna not in colunas_existentes:
                conexao.execute(text(
                    f'ALTER TABLE resultados_label '
                    f'ADD COLUMN `{coluna}` INT NOT NULL DEFAULT 0'
                ))


def extrair_texto_pdf(caminho_pdf):
    print(f"Processando: {caminho_pdf}")
    with fitz.open(caminho_pdf) as documento:
        textos = [pagina.get_text('text', sort=True) for pagina in documento]
    return "\n".join(textos)


def extrair_dados_label(texto_bruto):
    dados_extraidos = extrair_marca_psiquica(texto_bruto)

    padrao_identificacao = r"Perfil\s+(.*?)\s+(\d+)\s+anos"
    match_id = re.search(padrao_identificacao, texto_bruto, re.IGNORECASE)
    if match_id:
        dados_extraidos['candidato_nome'] = match_id.group(1).strip()
        dados_extraidos['candidato_idade'] = int(match_id.group(2))

    padrao_ocupacao = r"OCUPA(?:C|Ç)(?:A|Ã)O ATUAL:\s+(.*)"
    match_ocupacao = re.search(padrao_ocupacao, texto_bruto, re.IGNORECASE)
    if match_ocupacao:
        dados_extraidos['candidato_ocupacao'] = match_ocupacao.group(1).strip()

    padrao_adjetivos = r"(\d+[.,]\d+)\s+([a-zA-ZÀ-ÿ\s\-]+?)\s+\((\d+)\)"
    adjetivos_encontrados = re.findall(padrao_adjetivos, texto_bruto)

    for _, nome_adjetivo, nota in adjetivos_encontrados:
        nota_numerica = int(nota)
        if 1 <= nota_numerica <= 5:
            chave = f"adj_{limpar_nome_coluna(nome_adjetivo)}"
            dados_extraidos[chave] = nota_numerica

    padrao_escalas = r"\d+\)\s+([a-zA-ZÀ-ÿ\s\-\(\)]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+)"
    escalas_encontradas = re.findall(padrao_escalas, texto_bruto)

    for nome_escala, bruto, media, desvio, escore_g in escalas_encontradas:
        nome_escala_limpo = nome_escala.split('(')[0]
        chave = f"escala_{limpar_nome_coluna(nome_escala_limpo)}"
        dados_extraidos[f"{chave}_bruto"] = float(bruto)
        dados_extraidos[f"{chave}_escore_g"] = int(escore_g)

    return dados_extraidos


def main():
    pastas = ['entrada', 'processados', 'erros']
    for pasta in pastas:
        os.makedirs(pasta, exist_ok=True)

    arquivos = [f for f in os.listdir('entrada') if f.lower().endswith('.pdf')]

    if not arquivos:
        print("Nenhum PDF encontrado na pasta 'entrada'. Coloque os laudos lá e tente novamente.")
        return

    engine = create_engine('mysql+pymysql://root:root@localhost:3306/label_db')
    garantir_colunas_clusters(engine)

    for arquivo in arquivos:
        caminho_origem = os.path.join('entrada', arquivo)

        try:
            texto = extrair_texto_pdf(caminho_origem)
            dados = extrair_dados_label(texto)
            dados['nome_arquivo'] = arquivo

            df = pd.DataFrame([dados])
            exclusao_anterior = text(
                'DELETE FROM resultados_label WHERE nome_arquivo = :nome'
            ).bindparams(nome=arquivo)

            with engine.begin() as conexao:
                conexao.execute(exclusao_anterior)
                df.to_sql(
                    'resultados_label',
                    con=conexao,
                    if_exists='append',
                    index=False
                )

            caminho_destino = os.path.join('processados', arquivo)
            os.replace(caminho_origem, caminho_destino)
            print(f"Sucesso: {arquivo} enviado ao banco e movido para 'processados'.\n")

        except Exception as e:
            print(f"Erro ao processar {arquivo}: {e}")
            caminho_destino = os.path.join('erros', arquivo)
            os.replace(caminho_origem, caminho_destino)


if __name__ == "__main__":
    main()