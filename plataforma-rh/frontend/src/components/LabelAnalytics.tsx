import { useState, useRef } from 'react';
import type { ChangeEvent } from 'react';
import { gerarLaudoLabelPdf } from '../services/gerarLaudoLabelPdf';

const CLUSTERS_MARCA_PSIQUICA = [
    'Estabilidade',
    'Adaptabilidade',
    'Método',
    'Racionalidade',
    'Motivação',
    'Combatividade',
    'Autoridade',
    'Expansividade',
    'Originalidade',
    'Sociabilidade',
    'Altruísmo',
    'Dependência',
    'Fragilidade'
] as const;

type ClusterMarcaPsiquica = typeof CLUSTERS_MARCA_PSIQUICA[number];

interface PontuacaoMarcaPsiquica {
    cluster: ClusterMarcaPsiquica;
    valor: number;
    media: number;
}

interface Escala {
    escala: string;
    valor: number;
}

interface DadosExtraidos {
    nomeArquivo: string;
    candidato: string;
    idade: number | null;
    ocupacao: string | null;
    totalVariaveis: number;
    escalas: Escala[];
    marcaPsiquica: PontuacaoMarcaPsiquica[];
    textoAdjetivosBruto: string;
    textoSubclustersBruto: string;
}

type DadosBackend = Record<string, unknown>;

const normalizarChave = (valor: string) => valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toLowerCase();

const converterPontuacao = (valor: unknown): number => {
    const numero = typeof valor === 'string'
        ? Number(valor.replace(',', '.'))
        : Number(valor);

    return Number.isFinite(numero) ? Math.min(100, Math.max(0, numero)) : 0;
};

const extrairMarcaPsiquica = (dados: DadosBackend): PontuacaoMarcaPsiquica[] => {
    const valoresPorChave = new Map<string, unknown>();

    Object.entries(dados).forEach(([chave, valor]) => {
        valoresPorChave.set(normalizarChave(chave), valor);
    });

    return CLUSTERS_MARCA_PSIQUICA.map(cluster => {
        const chave = normalizarChave(cluster);
        const valor = valoresPorChave.get(chave)
            ?? valoresPorChave.get(`marcapsiquica${chave}`)
            ?? valoresPorChave.get(`cluster${chave}`)
            ?? valoresPorChave.get(`cluster${chave}escoreg`);

        return {
            cluster,
            valor: converterPontuacao(valor),
            media: 50
        };
    });
};

const montarPromptClaude = (dados: DadosExtraidos): string => {
    const resumoClusters = dados.marcaPsiquica
        .map(c => `- ${c.cluster}: ${c.valor}/100 (Média populacional: 50)`)
        .join('\n');

    const resumoBigFive = dados.escalas
        .map(e => `- ${e.escala}: ${e.valor}/100`)
        .join('\n');

    return `Você é um psicólogo organizacional sênior especialista na metodologia psicométrica L.A.B.E.L. (Lista de Adjetivos Bipolares e em Escala de Likert).
Sua tarefa é elaborar um Laudo Executivo de Avaliação de Perfil Comportamental detalhado, claro e orientado para tomada de decisão em Recursos Humanos, baseando-se estritamente nos dados extraídos do teste do candidato abaixo.

=== IDENTIFICAÇÃO DO CANDIDATO ===
Nome: ${dados.candidato}
Idade: ${dados.idade ?? 'Não informada'} anos
Ocupação Atual: ${dados.ocupacao ?? 'Não informada'}

=== 1. MARCA PSÍQUICA (13 CLUSTERS - ESCORE G 0 A 100) ===
${resumoClusters}

=== 2. PERFIL BIG FIVE (ESCORE G 0 A 100) ===
${resumoBigFive}

=== 3. DETALHAMENTO DE SUBCLUSTERS E FACETAS (EXTRAÇÃO PÁGINA 10) ===
${dados.textoSubclustersBruto || '(Sem texto bruto extraído da página 10)'}

=== 4. DINÂMICA DE ADJETIVOS E ÍNDICES DE CONTROLE (EXTRAÇÃO PÁGINA 8) ===
${dados.textoAdjetivosBruto || '(Sem texto bruto extraído da página 8)'}

=== ESTRUTURA OBRIGATÓRIA DO LAUDO ===
1. Síntese Executiva do Perfil (visão geral da personalidade e estilo de trabalho).
2. Análise da Marca Psíquica e Dinâmica Comportamental (destaque os clusters acima de 70 e abaixo de 30, cruzando com os subclusters da página 10).
3. Pontos Fortes e Competências de Destaque (baseado nos adjetivos melhor descritivos e clusters dominantes).
4. Pontos de Atenção, Riscos e Autopercepção (analise adjetivos subestimados/superestimados e possíveis tensões comportamentais).
5. Recomendações de Gestão e Adequação ao Cargo.`;
};

export function LabelAnalytics() {
    const [arquivos, setArquivos] = useState<File[]>([]);
    const [processando, setProcessando] = useState(false);
    const [dadosExtraidos, setDadosExtraidos] = useState<DadosExtraidos | null>(null);
    const [erro, setErro] = useState<string | null>(null);
    const [gerandoLaudo, setGerandoLaudo] = useState(false);
    const [laudoGerado, setLaudoGerado] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setArquivos(Array.from(e.target.files));
        }
    };

    const processarDocumentos = async () => {
        if (arquivos.length === 0) return;

        setProcessando(true);
        setErro(null);
        setLaudoGerado(null);

        const formData = new FormData();
        arquivos.forEach(arquivo => {
            formData.append('arquivos', arquivo);
        });

        try {
            const token = localStorage.getItem('@PlataformaRH:token');
            const resposta = await fetch('http://localhost:3000/label/processar', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token ?? ''}`
                },
                body: formData
            });

            if (!resposta.ok) {
                throw new Error('Erro ao processar o laudo no servidor.');
            }

            const json: unknown = await resposta.json();

            if (json && typeof json === 'object' && 'sucesso' in json && 'dados' in json && json.sucesso && json.dados && typeof json.dados === 'object') {
                const d = json.dados as DadosBackend;
                const nomeCand = typeof d.candidato_nome === 'string' && d.candidato_nome.trim()
                    ? d.candidato_nome
                    : arquivos[0].name.replace('.pdf', '');

                setDadosExtraidos({
                    nomeArquivo: typeof d.nome_arquivo === 'string' ? d.nome_arquivo : arquivos[0].name,
                    candidato: nomeCand,
                    idade: typeof d.candidato_idade === 'number' ? d.candidato_idade : null,
                    ocupacao: typeof d.candidato_ocupacao === 'string' ? d.candidato_ocupacao : null,
                    totalVariaveis: Object.keys(d).length,
                    escalas: [
                        { escala: 'Abertura', valor: converterPontuacao(d.escala_abertura_as_experiencias_escore_g) },
                        { escala: 'Consciência', valor: converterPontuacao(d.escala_consciencia_escore_g) },
                        { escala: 'Extroversão', valor: converterPontuacao(d.escala_extroversao_escore_g) },
                        { escala: 'Afabilidade', valor: converterPontuacao(d.escala_afabilidade_escore_g) },
                        { escala: 'Est. Emocional', valor: converterPontuacao(d.escala_estabilidade_emocional_escore_g) }
                    ],
                    marcaPsiquica: extrairMarcaPsiquica(d),
                    textoAdjetivosBruto: typeof d.texto_adjetivos_bruto === 'string' ? d.texto_adjetivos_bruto : '',
                    textoSubclustersBruto: typeof d.texto_subclusters_bruto === 'string' ? d.texto_subclusters_bruto : ''
                });
            } else {
                throw new Error('Formato de dados inválido retornado pelo banco.');
            }
        } catch (err: unknown) {
            console.error(err);
            setErro(err instanceof Error ? err.message : 'Falha na comunicação com o motor Python.');
        } finally {
            setProcessando(false);
            setArquivos([]);
            if (inputRef.current) inputRef.current.value = '';
        }
    };

    const gerarLaudoClaude = async () => {
        if (!dadosExtraidos) return;
        setGerandoLaudo(true);
        setErro(null);

        try {
            const token = localStorage.getItem('@PlataformaRH:token');
            const resposta = await fetch('http://localhost:3000/label/gerar-laudo', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token ?? ''}`
                },
                body: JSON.stringify({
                    nome_arquivo: dadosExtraidos.nomeArquivo,
                    prompt: montarPromptClaude(dadosExtraidos)
                })
            });

            const json = await resposta.json();
            if (!resposta.ok) {
                throw new Error(json.error || 'Erro ao comunicar com a API de IA.');
            }

            setLaudoGerado(json.laudo);
        } catch (err: unknown) {
            setErro(err instanceof Error ? err.message : 'Erro ao gerar laudo via IA.');
        } finally {
            setGerandoLaudo(false);
        }
    };

    const exportarPdf = async (acao: 'abrir' | 'baixar') => {
        if (!dadosExtraidos || !laudoGerado) return;

        setErro(null);

        try {
            const arquivoPdf = await gerarLaudoLabelPdf(laudoGerado, {
                candidato: dadosExtraidos.candidato,
                idade: dadosExtraidos.idade,
                ocupacao: dadosExtraidos.ocupacao,
                marcaPsiquica: dadosExtraidos.marcaPsiquica,
                escalas: dadosExtraidos.escalas
            });

            const url = URL.createObjectURL(arquivoPdf);
            const link = document.createElement('a');
            link.href = url;

            if (acao === 'abrir') {
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
            } else {
                link.download = arquivoPdf.name;
            }

            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            setTimeout(() => URL.revokeObjectURL(url), 10000);
        } catch (err: unknown) {
            console.error('Erro ao gerar PDF L.A.B.E.L.:', err);
            setErro(err instanceof Error ? `Erro ao gerar PDF: ${err.message}` : 'Erro ao gerar PDF.');
        }
    };

    return (
        <div style={{ padding: '2rem', maxWidth: '1000px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h2 style={{ color: '#1f2937', margin: 0 }}>Motor L.A.B.E.L. — Análise & Laudo IA</h2>
                {dadosExtraidos && (
                    <div style={{ backgroundColor: '#10b981', color: 'white', padding: '0.5rem 1rem', borderRadius: '6px', fontWeight: 'bold', fontSize: '0.875rem' }}>
                        Candidato: {dadosExtraidos.candidato} ({dadosExtraidos.totalVariaveis} campos extraídos)
                    </div>
                )}
            </div>

            <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.125rem', marginBottom: '1rem', color: '#374151' }}>1. Selecionar Laudo em PDF</h3>

                {erro && (
                    <div style={{ color: '#dc2626', backgroundColor: '#fee2e2', padding: '0.75rem', borderRadius: '4px', marginBottom: '1rem' }}>
                        {erro}
                    </div>
                )}

                <input
                    type="file"
                    multiple
                    accept="application/pdf"
                    ref={inputRef}
                    onChange={handleFileChange}
                    style={{ display: 'block', marginBottom: '1rem' }}
                />

                <button
                    onClick={processarDocumentos}
                    disabled={arquivos.length === 0 || processando}
                    style={{
                        padding: '0.75rem 1.5rem',
                        backgroundColor: arquivos.length === 0 ? '#d1d5db' : '#10b981',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: arquivos.length === 0 ? 'not-allowed' : 'pointer',
                        fontWeight: 'bold'
                    }}
                >
                    {processando ? 'Extraindo dados do PDF...' : 'Extrair Dados do Laudo'}
                </button>
            </div>

            {dadosExtraidos && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <div style={{
                        backgroundColor: 'white',
                        padding: '1.5rem',
                        borderRadius: '8px',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '1rem'
                    }}>
                        <div>
                            <h3 style={{ margin: 0, color: '#374151', fontSize: '1.125rem' }}>2. Gerar Laudo Executivo</h3>
                            <p style={{ margin: '0.25rem 0 0', color: '#6b7280', fontSize: '0.875rem' }}>
                                Dados extraídos de <strong>{dadosExtraidos.candidato}</strong> prontos para análise pela IA.
                            </p>
                        </div>

                        <button
                            onClick={gerarLaudoClaude}
                            disabled={gerandoLaudo}
                            style={{
                                padding: '0.75rem 1.5rem',
                                backgroundColor: gerandoLaudo ? '#9ca3af' : '#7c3aed',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: gerandoLaudo ? 'not-allowed' : 'pointer',
                                fontWeight: 700,
                                fontSize: '0.9rem'
                            }}
                        >
                            {gerandoLaudo ? 'Gerando Laudo via IA...' : 'Gerar Laudo via IA'}
                        </button>
                    </div>

                    {laudoGerado && (
                        <section style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '12px', boxShadow: '0 4px 16px rgba(0,0,0,0.08)', border: '2px solid #7c3aed' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.75rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                                <h3 style={{ margin: 0, color: '#5b21b6', fontSize: '1.35rem' }}>
                                    Relatório Executivo L.A.B.E.L. — {dadosExtraidos.candidato}
                                </h3>
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <button
                                        onClick={() => exportarPdf('abrir')}
                                        style={{
                                            padding: '0.45rem 0.9rem',
                                            backgroundColor: '#7c3aed',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '6px',
                                            cursor: 'pointer',
                                            fontWeight: 600,
                                            fontSize: '0.8rem'
                                        }}
                                    >
                                        Visualizar PDF
                                    </button>
                                    <button
                                        onClick={() => exportarPdf('baixar')}
                                        style={{
                                            padding: '0.45rem 0.9rem',
                                            backgroundColor: '#10b981',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '6px',
                                            cursor: 'pointer',
                                            fontWeight: 600,
                                            fontSize: '0.8rem'
                                        }}
                                    >
                                        Baixar PDF
                                    </button>
                                    <button
                                        onClick={() => navigator.clipboard.writeText(laudoGerado ?? '')}
                                        style={{
                                            padding: '0.45rem 0.9rem',
                                            backgroundColor: '#f3f4f6',
                                            color: '#374151',
                                            border: '1px solid #d1d5db',
                                            borderRadius: '6px',
                                            cursor: 'pointer',
                                            fontWeight: 600,
                                            fontSize: '0.8rem'
                                        }}
                                    >
                                        Copiar Texto
                                    </button>
                                </div>
                            </div>
                            <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7, color: '#1f2937', fontSize: '0.95rem' }}>
                                {laudoGerado}
                            </div>
                        </section>
                    )}
                </div>
            )}
        </div>
    );
}