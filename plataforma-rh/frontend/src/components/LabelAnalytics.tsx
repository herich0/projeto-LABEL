import { useState, useRef } from 'react';
import type { ChangeEvent } from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts';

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

interface Adjetivo {
    nome: string;
    nota: number;
}

interface Escala {
    escala: string;
    valor: number;
}

interface DadosExtraidos {
    candidato: string;
    totalVariaveis: number;
    adjetivos: Adjetivo[];
    escalas: Escala[];
    marcaPsiquica: PontuacaoMarcaPsiquica[];
}

const CATEGORIAS_ADJETIVOS = [
    {
        titulo: 'Pontos Fortes',
        faixa: 'Notas 4-5',
        notaMinima: 4,
        notaMaxima: 5,
        fundo: '#ecfdf5',
        borda: '#a7f3d0',
        texto: '#065f46',
        destaque: '#059669'
    },
    {
        titulo: 'Zona Neutra',
        faixa: 'Nota 3',
        notaMinima: 3,
        notaMaxima: 3,
        fundo: '#fffbeb',
        borda: '#fde68a',
        texto: '#92400e',
        destaque: '#d97706'
    },
    {
        titulo: 'Atenção/Desenvolvimento',
        faixa: 'Notas 1-2',
        notaMinima: 1,
        notaMaxima: 2,
        fundo: '#fff7ed',
        borda: '#fed7aa',
        texto: '#9a3412',
        destaque: '#ea580c'
    }
] as const;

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
    const fonte = dados.marcaPsiquica ?? dados.marca_psiquica;
    const valoresPorChave = new Map<string, unknown>();

    Object.entries(dados).forEach(([chave, valor]) => {
        valoresPorChave.set(normalizarChave(chave), valor);
    });

    if (Array.isArray(fonte)) {
        fonte.forEach(item => {
            if (item && typeof item === 'object') {
                const registro = item as Record<string, unknown>;
                const nome = registro.cluster ?? registro.nome ?? registro.name;
                const valor = registro.valor ?? registro.pontuacao ?? registro.escore ?? registro.score;

                if (typeof nome === 'string') {
                    valoresPorChave.set(normalizarChave(nome), valor);
                }
            }
        });
    } else if (fonte && typeof fonte === 'object') {
        Object.entries(fonte as Record<string, unknown>).forEach(([chave, valor]) => {
            valoresPorChave.set(normalizarChave(chave), valor);
        });
    }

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

export function LabelAnalytics() {
    const [arquivos, setArquivos] = useState<File[]>([]);
    const [processando, setProcessando] = useState(false);
    const [dadosExtraidos, setDadosExtraidos] = useState<DadosExtraidos | null>(null);
    const [erro, setErro] = useState<string | null>(null);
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

                const todosAdjetivos = Object.entries(d)
                    .filter(([key]) => key.startsWith('adj_'))
                    .map(([key, value]) => ({
                        nome: key.replace('adj_', '').replace(/_/g, ' ').toUpperCase(),
                        nota: converterPontuacao(value)
                    }))
                    .sort((a, b) => b.nota - a.nota);

                setDadosExtraidos({
                    candidato: arquivos[0].name.replace('.pdf', ''),
                    totalVariaveis: Object.keys(d).length,
                    adjetivos: todosAdjetivos,
                    escalas: [
                        { escala: 'Extroversão', valor: converterPontuacao(d.escala_extroversao_escore_g) },
                        { escala: 'Est. Emocional', valor: converterPontuacao(d.escala_estabilidade_emocional_escore_g) },
                        { escala: 'Ordem', valor: converterPontuacao(d.escala_ordem_eai_escore_g) },
                        { escala: 'Afiliação', valor: converterPontuacao(d.escala_afiliacao_escore_g) },
                        { escala: 'Criatividade', valor: converterPontuacao(d.escala_criatividade_escore_g) }
                    ],
                    marcaPsiquica: extrairMarcaPsiquica(d)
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

    return (
        <div style={{ padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h2 style={{ color: '#1f2937', margin: 0 }}>Motor ETL - Extração L.A.B.E.L.</h2>
                {dadosExtraidos && (
                    <div style={{ backgroundColor: '#10b981', color: 'white', padding: '0.5rem 1rem', borderRadius: '4px', fontWeight: 'bold' }}>
                        Variáveis Analisadas: {dadosExtraidos.totalVariaveis}
                    </div>
                )}
            </div>

            <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', marginBottom: '2rem' }}>
                <h3 style={{ fontSize: '1.125rem', marginBottom: '1rem', color: '#374151' }}>Selecionar Laudos em PDF</h3>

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
                    {processando ? 'Executando OCR e Python em background...' : 'Processar Documentos'}
                </button>
            </div>

            {dadosExtraidos && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '2rem' }}>
                    <section style={{ background: 'linear-gradient(135deg, #ffffff 0%, #f5f3ff 100%)', padding: '1.75rem', borderRadius: '12px', boxShadow: '0 4px 16px rgba(91, 33, 182, 0.12)', border: '1px solid #ddd6fe', gridColumn: '1 / -1' }}>
                        <div style={{ marginBottom: '1.5rem' }}>
                            <h3 style={{ margin: 0, color: '#5b21b6', fontSize: '1.35rem' }}>Marca Psíquica L.A.B.E.L.</h3>
                            <p style={{ margin: '0.4rem 0 0', color: '#6b7280' }}>Distribuição dos 13 clusters oficiais em uma escala de 0 a 100</p>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(280px, 1fr)', gap: '2rem', alignItems: 'center' }}>
                            <div style={{ height: '500px', minWidth: 0 }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <RadarChart cx="50%" cy="50%" outerRadius="72%" data={dadosExtraidos.marcaPsiquica}>
                                        <PolarGrid stroke="#c4b5fd" strokeDasharray="3 3" />
                                        <PolarAngleAxis dataKey="cluster" tick={{ fill: '#4c1d95', fontSize: 11, fontWeight: 600 }} />
                                        <PolarRadiusAxis
                                            angle={90}
                                            domain={[0, 100]}
                                            ticks={[0, 30, 50, 70, 100]}
                                            tick={{ fill: '#6b7280', fontSize: 10 }}
                                        />
                                        <Tooltip formatter={(valor) => [`${Number(valor)} pontos`, 'Pontuação']} />
                                        <Radar
                                            name="Marca Psíquica"
                                            dataKey="valor"
                                            stroke="#7c3aed"
                                            fill="#8b5cf6"
                                            fillOpacity={0.45}
                                            strokeWidth={2}
                                        />
                                        <Radar
                                            name="Média da População"
                                            dataKey="media"
                                            stroke="#1f2937"
                                            fillOpacity={0}
                                            strokeWidth={2}
                                            dot={false}
                                        />
                                    </RadarChart>
                                </ResponsiveContainer>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.65rem' }}>
                                {dadosExtraidos.marcaPsiquica.map(({ cluster, valor }) => (
                                    <div key={cluster} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', padding: '0.75rem 0.9rem', backgroundColor: 'rgba(255, 255, 255, 0.88)', border: '1px solid #e9d5ff', borderRadius: '8px' }}>
                                        <span style={{ color: '#374151', fontWeight: 500 }}>{cluster}</span>
                                        <span style={{ minWidth: '2.5rem', textAlign: 'center', padding: '0.25rem 0.45rem', borderRadius: '999px', backgroundColor: '#7c3aed', color: 'white', fontWeight: 700 }}>
                                            {valor}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', gridColumn: '1 / -1' }}>
                        <h3 style={{ marginBottom: '1rem', color: '#374151' }}>Perfil BIG FIVE: {dadosExtraidos.candidato}</h3>
                        <div style={{ height: '350px' }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={dadosExtraidos.escalas}>
                                    <PolarGrid />
                                    <PolarAngleAxis dataKey="escala" tick={{ fill: '#4b5563', fontSize: 12 }} />
                                    <PolarRadiusAxis angle={30} domain={[0, 100]} />
                                    <Radar name="Escore G" dataKey="valor" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.6} />
                                </RadarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <section style={{ backgroundColor: 'white', padding: '1.75rem', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', gridColumn: '1 / -1' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
                            <div>
                                <h3 style={{ margin: 0, color: '#1f2937', fontSize: '1.25rem' }}>Análise de Adjetivos</h3>
                                <p style={{ margin: '0.35rem 0 0', color: '#6b7280' }}>Distribuição comportamental por faixa de pontuação</p>
                            </div>
                            <span style={{ backgroundColor: '#f3f4f6', color: '#4b5563', padding: '0.4rem 0.75rem', borderRadius: '999px', fontSize: '0.875rem', fontWeight: 700 }}>
                                {dadosExtraidos.adjetivos.length} identificados
                            </span>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem', alignItems: 'start' }}>
                            {CATEGORIAS_ADJETIVOS.map(categoria => {
                                const adjetivos = dadosExtraidos.adjetivos.filter(
                                    adjetivo => adjetivo.nota >= categoria.notaMinima && adjetivo.nota <= categoria.notaMaxima
                                );

                                return (
                                    <div key={categoria.titulo} style={{ backgroundColor: categoria.fundo, border: `1px solid ${categoria.borda}`, borderRadius: '10px', padding: '1rem', minWidth: 0 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '1rem' }}>
                                            <div>
                                                <h4 style={{ margin: 0, color: categoria.texto, fontSize: '1rem' }}>{categoria.titulo}</h4>
                                                <span style={{ color: categoria.texto, opacity: 0.75, fontSize: '0.8rem' }}>{categoria.faixa}</span>
                                            </div>
                                            <span style={{ backgroundColor: categoria.destaque, color: 'white', minWidth: '2rem', padding: '0.25rem 0.5rem', borderRadius: '999px', textAlign: 'center', fontSize: '0.8rem', fontWeight: 700 }}>
                                                {adjetivos.length}
                                            </span>
                                        </div>

                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '0.6rem', maxHeight: '300px', overflowY: 'auto', paddingRight: '0.35rem', scrollbarWidth: 'thin', scrollbarColor: `${categoria.destaque} transparent` }}>
                                            {adjetivos.map(adjetivo => (
                                                <div key={adjetivo.nome} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', backgroundColor: 'rgba(255, 255, 255, 0.88)', border: `1px solid ${categoria.borda}`, borderRadius: '8px', padding: '0.7rem 0.75rem', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
                                                    <span style={{ color: categoria.texto, fontSize: '0.82rem', fontWeight: 600, lineHeight: 1.25 }}>{adjetivo.nome}</span>
                                                    <span style={{ flexShrink: 0, backgroundColor: categoria.destaque, color: 'white', width: '1.75rem', height: '1.75rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', fontSize: '0.8rem', fontWeight: 800 }}>
                                                        {adjetivo.nota}
                                                    </span>
                                                </div>
                                            ))}

                                            {adjetivos.length === 0 && (
                                                <div style={{ gridColumn: '1 / -1', color: categoria.texto, opacity: 0.65, textAlign: 'center', padding: '2rem 1rem', fontSize: '0.875rem' }}>
                                                    Nenhum adjetivo nesta faixa
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                </div>
            )}
        </div>
    );
}