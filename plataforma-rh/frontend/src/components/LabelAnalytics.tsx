import { useState, useRef } from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

export function LabelAnalytics() {
    const [arquivos, setArquivos] = useState<File[]>([]);
    const [processando, setProcessando] = useState(false);
    const [dadosExtraidos, setDadosExtraidos] = useState<any>(null);
    const [erro, setErro] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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
            const resposta = await fetch('http://localhost:3000/label/processar', {
                method: 'POST',
                body: formData
            });

            if (!resposta.ok) {
                throw new Error('Erro ao processar o laudo no servidor.');
            }

            const json = await resposta.json();
            
            if (json.sucesso && json.dados) {
                const d = json.dados;
                
                const todosAdjetivos = Object.entries(d)
                    .filter(([key]) => key.startsWith('adj_'))
                    .map(([key, value]) => ({ 
                        nome: key.replace('adj_', '').replace(/_/g, ' ').toUpperCase(), 
                        nota: Number(value) 
                    }))
                    .sort((a, b) => b.nota - a.nota);

                const extremos = todosAdjetivos.filter(a => a.nota >= 8 || a.nota <= 2);

                setDadosExtraidos({
                    candidato: arquivos[0].name.replace('.pdf', ''),
                    totalVariaveis: Object.keys(d).length,
                    adjetivos: todosAdjetivos,
                    adjetivosExtremos: extremos,
                    escalas: [
                        { escala: "Extroversão", valor: Number(d.escala_extroversao_escore_g || 0) },
                        { escala: "Est. Emocional", valor: Number(d.escala_estabilidade_emocional_escore_g || 0) },
                        { escala: "Ordem", valor: Number(d.escala_ordem_eai_escore_g || 0) },
                        { escala: "Afiliação", valor: Number(d.escala_afiliacao_escore_g || 0) },
                        { escala: "Criatividade", valor: Number(d.escala_criatividade_escore_g || 0) }
                    ]
                });
            } else {
                throw new Error('Formato de dados inválido retornado pelo banco.');
            }
        } catch (err: any) {
            console.error(err);
            setErro(err.message || 'Falha na comunicação com o motor Python.');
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
                
                {erro && <div style={{ color: '#dc2626', backgroundColor: '#fee2e2', padding: '0.75rem', borderRadius: '4px', marginBottom: '1rem' }}>{erro}</div>}
                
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
                    <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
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

                    <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                        <h3 style={{ marginBottom: '1rem', color: '#374151' }}>Adjetivos Extremos (Notas &ge; 8 ou &le; 2)</h3>
                        <div style={{ height: '350px' }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={dadosExtraidos.adjetivosExtremos} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis type="number" domain={[0, 10]} />
                                    <YAxis dataKey="nome" type="category" width={120} tick={{ fontSize: 11 }} />
                                    <Tooltip />
                                    <Bar dataKey="nota" fill="#ef4444" radius={[0, 4, 4, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', gridColumn: '1 / -1' }}>
                        <h3 style={{ marginBottom: '1rem', color: '#374151' }}>Todos os Adjetivos ({dadosExtraidos.adjetivos.length} encontrados)</h3>
                        <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                <thead style={{ position: 'sticky', top: 0, backgroundColor: 'white' }}>
                                    <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                                        <th style={{ padding: '0.75rem', color: '#4b5563' }}>Característica Identificada</th>
                                        <th style={{ padding: '0.75rem', color: '#4b5563' }}>Nota Registrada (0-10)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {dadosExtraidos.adjetivos.map((adj: any, index: number) => (
                                        <tr key={index} style={{ borderBottom: '1px solid #f3f4f6', backgroundColor: index % 2 === 0 ? '#fafafa' : 'white' }}>
                                            <td style={{ padding: '0.75rem', color: '#374151', fontWeight: '500' }}>{adj.nome}</td>
                                            <td style={{ padding: '0.75rem', fontWeight: 'bold', color: adj.nota >= 8 ? '#ef4444' : adj.nota <= 2 ? '#3b82f6' : '#1f2937' }}>
                                                {adj.nota}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}