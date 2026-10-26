import os
import shutil
import io
import streamlit as st
import pandas as pd
from sqlalchemy import create_engine, inspect, text
import plotly.graph_objects as go
from extractor import extrair_texto_pdf_imagem, extrair_dados_label

st.set_page_config(page_title="L.A.B.E.L. Analytics", layout="wide")
engine = create_engine('mysql+pymysql://root:root@localhost:3306/label_db')

menu = st.sidebar.radio("Navegação", ["Motor ETL", "Dashboard Analítico"])

if menu == "Motor ETL":
    st.title("Motor ETL - Extração L.A.B.E.L.")
    uploaded_files = st.file_uploader("Selecione os laudos em PDF", type=["pdf"], accept_multiple_files=True)

    if st.button("Processar Documentos") and uploaded_files:
        for pasta in ['entrada', 'processados', 'erros']:
            os.makedirs(pasta, exist_ok=True)

        for file in uploaded_files:
            caminho_origem = os.path.join('entrada', file.name)
            
            with open(caminho_origem, "wb") as f:
                f.write(file.getbuffer())
                
            try:
                inspector = inspect(engine)
                if inspector.has_table('resultados_label'):
                    with engine.connect() as conn:
                        query = text("SELECT COUNT(*) FROM resultados_label WHERE nome_arquivo = :nome")
                        count = conn.execute(query, {"nome": file.name}).scalar()
                        
                    if count > 0:
                        st.warning(f"O laudo '{file.name}' já existe no banco. Ignorando duplicata.")
                        os.remove(caminho_origem)
                        continue

                with st.spinner(f"Executando OCR e Regex em {file.name}..."):
                    texto = extrair_texto_pdf_imagem(caminho_origem)
                    dados = extrair_dados_label(texto)
                    
                    if len(dados) < 100:
                        st.error(f"Erro de Qualidade: Poucos dados extraídos de {file.name}.")
                        shutil.move(caminho_origem, os.path.join('erros', file.name))
                        continue
                        
                    dados['nome_arquivo'] = file.name
                    df = pd.DataFrame([dados])
                    df.to_sql('resultados_label', con=engine, if_exists='append', index=False)
                    shutil.move(caminho_origem, os.path.join('processados', file.name))
                    
                    st.success(f"{file.name} processado e salvo no banco de dados!")
                    
                    st.subheader("Resumo da Extração")
                    col1, col2 = st.columns(2)
                    
                    df_adjetivos = df.filter(like='adj_').T
                    df_adjetivos.columns = ['Nota']
                    
                    df_escalas = df.filter(like='escala_').T
                    df_escalas.columns = ['Valor']
                    
                    with col1:
                        st.markdown("**Adjetivos Extraídos**")
                        st.dataframe(df_adjetivos, height=400)
                        
                    with col2:
                        st.markdown("**Escalas e BIG FIVE**")
                        st.dataframe(df_escalas, height=400)
                    
            except Exception as e:
                st.error(f"Falha na extração de {file.name}: {e}")
                shutil.move(caminho_origem, os.path.join('erros', file.name))

    st.markdown("---")
    st.subheader("Exportar Dados")

    inspector = inspect(engine)
    if inspector.has_table('resultados_label'):
        df_banco = pd.read_sql_table('resultados_label', con=engine)
        
        buffer = io.BytesIO()
        with pd.ExcelWriter(buffer, engine='openpyxl') as writer:
            df_banco.to_excel(writer, index=False)
            
        st.download_button(
            label="Baixar Dados em Excel",
            data=buffer.getvalue(),
            file_name="resultados_label.xlsx",
            mime="application/vnd.ms-excel"
        )
    else:
        st.info("Nenhum dado processado no banco ainda.")

elif menu == "Dashboard Analítico":
    st.title("Dashboard Analítico de Perfis")
    
    inspector = inspect(engine)
    if inspector.has_table('resultados_label'):
        df = pd.read_sql_table('resultados_label', con=engine)
        
        if not df.empty:
            candidatos = df['candidato_nome'].unique()
            candidato_selecionado = st.selectbox("Selecione um Candidato", candidatos)
            
            df_candidato = df[df['candidato_nome'] == candidato_selecionado].iloc[0]
            
            st.subheader(f"Perfil Profissional: {candidato_selecionado}")
            st.write(f"Idade: {df_candidato.get('candidato_idade', 'N/A')} | Ocupação: {df_candidato.get('candidato_ocupacao', 'N/A')}")
            
            escalas_interesse = [
                'escala_extroversao_escore_g', 
                'escala_estabilidade_emocional_escore_g', 
                'escala_ordem_eai_escore_g', 
                'escala_afiliacao_escore_g', 
                'escala_criatividade_escore_g'
            ]
            
            valores_candidato = []
            categorias = []
            
            for escala in escalas_interesse:
                if escala in df_candidato:
                    valores_candidato.append(df_candidato[escala])
                    categorias.append(escala.replace('escala_', '').replace('_escore_g', '').replace('_', ' ').title())
            
            if valores_candidato:
                valores_candidato.append(valores_candidato[0])
                categorias.append(categorias[0])
                
                fig = go.Figure()
                fig.add_trace(go.Scatterpolar(
                    r=valores_candidato,
                    theta=categorias,
                    fill='toself',
                    name=candidato_selecionado
                ))
                
                fig.update_layout(
                    polar=dict(
                        radialaxis=dict(
                            visible=True,
                            range=[0, 100]
                        )),
                    showlegend=True
                )
                
                st.plotly_chart(fig)
            else:
                st.warning("Escalas não encontradas para gerar o gráfico.")
        else:
            st.info("A tabela existe, mas não possui registros.")
    else:
        st.info("O banco de dados ainda não possui dados processados.")