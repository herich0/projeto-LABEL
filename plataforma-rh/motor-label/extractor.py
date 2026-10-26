import os
import shutil
import re
import pandas as pd
import pytesseract
import unicodedata
from pdf2image import convert_from_path
from sqlalchemy import create_engine

def limpar_nome_coluna(nome):
    nome = unicodedata.normalize('NFKD', nome).encode('ASCII', 'ignore').decode('utf-8')
    return nome.strip().lower().replace(' ', '_').replace('-', '_')

def extrair_texto_pdf_imagem(caminho_pdf):
    print(f"Processando: {caminho_pdf}")
    paginas = convert_from_path(caminho_pdf)
    texto_completo = ""
    
    for i, pagina in enumerate(paginas):
        texto_pagina = pytesseract.image_to_string(pagina, lang='por')
        texto_completo += texto_pagina + "\n"
        
    return texto_completo

def extrair_dados_label(texto_bruto):
    dados_extraidos = {}
    
    padrao_identificacao = r"Perfil\s+(.*?)\s+(\d+)\s+anos"
    match_id = re.search(padrao_identificacao, texto_bruto, re.IGNORECASE)
    if match_id:
        dados_extraidos['candidato_nome'] = match_id.group(1).strip()
        dados_extraidos['candidato_idade'] = int(match_id.group(2))
        
    padrao_ocupacao = r"OCUPA(?:C|Ç)(?:A|Ã)O ATUAL:\s+(.*)"
    match_ocupacao = re.search(padrao_ocupacao, texto_bruto, re.IGNORECASE)
    if match_ocupacao:
        dados_extraidos['candidato_ocupacao'] = match_ocupacao.group(1).strip()

    padrao_adjetivos = r"(\d+\.\d+)\s+([a-zA-ZÀ-ÿ\s\-]+)\s+\((\d)\)"
    adjetivos_encontrados = re.findall(padrao_adjetivos, texto_bruto)
    
    for peso, nome_adjetivo, nota in adjetivos_encontrados:
        chave = f"adj_{limpar_nome_coluna(nome_adjetivo)}"
        dados_extraidos[chave] = int(nota)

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
    
    for arquivo in arquivos:
        caminho_origem = os.path.join('entrada', arquivo)
        
        try:
            texto = extrair_texto_pdf_imagem(caminho_origem)
            dados = extrair_dados_label(texto)
            dados['nome_arquivo'] = arquivo
            
            df = pd.DataFrame([dados])
            df.to_sql('resultados_label', con=engine, if_exists='append', index=False)
            
            caminho_destino = os.path.join('processados', arquivo)
            shutil.move(caminho_origem, caminho_destino)
            print(f"Sucesso: {arquivo} enviado ao banco e movido para 'processados'.\n")
            
        except Exception as e:
            print(f"Erro ao processar {arquivo}: {e}")
            caminho_destino = os.path.join('erros', arquivo)
            shutil.move(caminho_origem, caminho_destino)

if __name__ == "__main__":
    main()