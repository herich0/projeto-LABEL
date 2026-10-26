import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import './App.css'
import Header from './components/Header'
import { Login } from './components/Login'
import { LabelAnalytics } from './components/LabelAnalytics'
import { criarAvaliacaoInicial, atualizarAvaliacao } from './services/avaliacaoService'
import { criarAvaliacao } from './services/criarAvaliacao'
import type { Avaliacao } from './types/avaliacao'
import UploadModal from './components/UploadModal'
import Biblioteca from './components/Biblioteca'

function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('@PlataformaRH:token'))
  const [abaAtiva, setAbaAtiva] = useState<'socrates' | 'label'>('socrates')

  const [busca, setBusca] = useState('')
  const [mostrarUpload, setMostrarUpload] = useState(false)
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const inputArquivoRef = useRef<HTMLInputElement | null>(null)
  const [avaliacoes, setAvaliacoes] = useState<Avaliacao[]>([])

  function transformarCaminhoEmUrl(caminho: string | null): string | null {
    if (!caminho) return null
    const caminhoNormalizado = caminho.replace(/\\/g, '/')
    const indiceUploads = caminhoNormalizado.indexOf('/uploads/')
    if (indiceUploads === -1) return null
    return `http://localhost:3000${caminhoNormalizado.substring(indiceUploads)}`
  }

  useEffect(() => {
    async function carregarAvaliacoes() {
      if (!token) return;

      try {
        const resposta = await fetch('http://localhost:3000/avaliacoes', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })
        
        if (!resposta.ok) {
           if(resposta.status === 401 || resposta.status === 403) {
               localStorage.removeItem('@PlataformaRH:token')
               setToken(null)
           }
           throw new Error('Falha na autenticação')
        }

        const dados = await resposta.json()

        const avaliacoesFormatadas: Avaliacao[] = dados.map((relatorio: any) => ({
            id: relatorio.id,
            nome: relatorio.nome,
            pdfOriginal: transformarCaminhoEmUrl(relatorio.arquivo_original) ?? '',
            pdfResumo: transformarCaminhoEmUrl(relatorio.arquivo_resumo),
            status: relatorio.status
        }))

        setAvaliacoes(avaliacoesFormatadas)
      } catch (erro) {
        console.error('Erro ao carregar avaliações', erro)
      }
    }

    carregarAvaliacoes()
  }, [token])

  function selecionarArquivo(event: ChangeEvent<HTMLInputElement>) {
    const arquivoSelecionado = event.target.files?.[0] ?? null
    if (!arquivoSelecionado) return

    if (arquivoSelecionado.type !== 'application/pdf') {
      event.target.value = ''
      setArquivo(null)
      setErro('Selecione apenas arquivos em formato PDF.')
      return
    }

    setArquivo(arquivoSelecionado)
    setErro(null)
  }

  function removerArquivo() {
    setArquivo(null)
    setErro(null)
    if (inputArquivoRef.current) inputArquivoRef.current.value = ''
  }

  function fecharUpload() {
    setMostrarUpload(false)
    setArquivo(null)
    setNome('')
    setErro(null)
    if (inputArquivoRef.current) inputArquivoRef.current.value = ''
  }

  async function adicionarPdfTeste() {
    if (!nome.trim()) {
      setErro('Informe o nome do colaborador.')
      return
    }
    if (!arquivo) {
      setErro('Selecione um PDF para adicionar.')
      return
    }

    let novaAvaliacao: Avaliacao | null = null

    try {
      novaAvaliacao = criarAvaliacaoInicial(arquivo, nome.trim())
      if (!novaAvaliacao) return

      setAvaliacoes((avaliacoesAtuais) => [...avaliacoesAtuais, novaAvaliacao!])
      fecharUpload()

      const avaliacaoProcessada = await criarAvaliacao(arquivo, nome.trim(), token!)

      setAvaliacoes((avaliacoesAtuais) =>
        atualizarAvaliacao(avaliacoesAtuais, novaAvaliacao!.id, {
          pdfResumo: avaliacaoProcessada.pdfResumo,
          status: 'concluido'
        })
      )
    } catch (error) {
      console.error(error)
      if (novaAvaliacao) {
        setAvaliacoes((avaliacoesAtuais) =>
          atualizarAvaliacao(avaliacoesAtuais, novaAvaliacao!.id, { status: 'erro' })
        )
      }
      setErro('Não foi possível processar o relatório.')
    }
  }

  function abrirPdf(url: string) {
    if (!url) return
    window.open(url, '_blank')
  }

  function baixarPdf(url: string, nomeArquivo: string) {
    if (!url) return
    const link = document.createElement('a')
    link.href = url
    link.download = nomeArquivo
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  function abrirUpload() {
    setMostrarUpload(true)
  }

  if (!token) {
      return <Login onLogin={setToken} />
  }

  return (
    <div className="app">
      <Header nome="Herich" />
      
      <button 
        onClick={() => {
            localStorage.removeItem('@PlataformaRH:token');
            setToken(null);
        }}
        style={{ position: 'absolute', top: '15px', right: '15px', padding: '8px 16px', backgroundColor: '#ef4444', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', zIndex: 1000 }}
      >
        Sair
      </button>

      <div style={{ backgroundColor: '#1f2937', padding: '10px 20px', display: 'flex', gap: '20px' }}>
        <button 
            onClick={() => setAbaAtiva('socrates')}
            style={{ 
                background: 'none', 
                border: 'none', 
                color: abaAtiva === 'socrates' ? '#60a5fa' : 'white', 
                fontSize: '1rem', 
                cursor: 'pointer', 
                borderBottom: abaAtiva === 'socrates' ? '2px solid #60a5fa' : '2px solid transparent',
                paddingBottom: '5px',
                fontWeight: abaAtiva === 'socrates' ? 'bold' : 'normal'
            }}
        >
            Biblioteca Socrates (Gemini)
        </button>
        <button 
            onClick={() => setAbaAtiva('label')}
            style={{ 
                background: 'none', 
                border: 'none', 
                color: abaAtiva === 'label' ? '#10b981' : 'white', 
                fontSize: '1rem', 
                cursor: 'pointer', 
                borderBottom: abaAtiva === 'label' ? '2px solid #10b981' : '2px solid transparent',
                paddingBottom: '5px',
                fontWeight: abaAtiva === 'label' ? 'bold' : 'normal'
            }}
        >
            Motor L.A.B.E.L. (ETL)
        </button>
      </div>

      <main style={{ minHeight: '80vh', backgroundColor: '#f3f4f6' }}>
        {abaAtiva === 'socrates' ? (
            <div className="biblioteca">
              <Biblioteca
                avaliacoes={avaliacoes}
                busca={busca}
                setBusca={setBusca}
                abrirUpload={abrirUpload}
                abrirPdf={abrirPdf}
                baixarPdf={baixarPdf}
              />
            </div>
        ) : (
            <LabelAnalytics />
        )}
      </main>

      <UploadModal
        mostrarUpload={mostrarUpload}
        nome={nome}
        arquivo={arquivo}
        erro={erro}
        inputArquivoRef={inputArquivoRef}
        setNome={setNome}
        selecionarArquivo={selecionarArquivo}
        removerArquivo={removerArquivo}
        fecharUpload={fecharUpload}
        adicionarPdfTeste={adicionarPdfTeste}
      />
    </div>
  )
}

export default App