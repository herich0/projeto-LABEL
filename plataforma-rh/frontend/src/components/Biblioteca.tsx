import type { Avaliacao } from '../types/avaliacao'
import ItemRelatorio from './ItemRelatorio'

type Props = {

    avaliacoes: Avaliacao[]

    busca: string

    setBusca: (
        valor: string
    ) => void

    abrirUpload: () => void

    abrirPdf: (
        url: string
    ) => void

    baixarPdf: (
        url: string,
        nomeArquivo: string
    ) => void

}



export default function Biblioteca({

    avaliacoes,

    busca,

    setBusca,

    abrirUpload,

    abrirPdf,

    baixarPdf

}: Props) {


    const avaliacoesFiltradas =
        avaliacoes
            .filter((avaliacao) =>
                avaliacao.nome
                    .toLowerCase()
                    .includes(
                        busca.toLowerCase()
                    )
            )
            .sort((a, b) =>
                a.nome.localeCompare(
                    b.nome,
                    'pt-BR'
                )
            )


    return (

        <main className="biblioteca">


            <section className="biblioteca-topo">


                <div className="campo-busca">

                    <input

                        type="text"

                        placeholder="Buscar por nome..."

                        value={busca}

                        onChange={(e) =>
                            setBusca(e.target.value)
                        }

                    />

                </div>



                <button

                    className="botao-adicionar"

                    onClick={abrirUpload}

                >

                    + Adicionar PDF

                </button>


            </section>


            <section className="biblioteca-painel">


                {/* =========================
              SOCR@T-S COMPLETO
          ========================= */}

                <div className="coluna-biblioteca">

                    <div className="titulo-coluna">

                        <div>
                            <h2>SOCR@T-S Completo</h2>
                            <p>Relatórios originais</p>
                        </div>

                    </div>


                    <div className="lista-relatorios">

                        {avaliacoesFiltradas.map((avaliacao) => (

                            <ItemRelatorio

                                key={`original-${avaliacao.id}`}

                                nome={avaliacao.nome}

                                descricao="Visualizar relatório completo"

                                pdf={avaliacao.pdfOriginal}

                                abrirPdf={abrirPdf}

                                baixarPdf={baixarPdf}

                                nomeArquivoDownload={
                                    `SOCRATS-completo-${avaliacao.nome}.pdf`
                                }

                            />

                        ))}

                    </div>

                </div>


                <div className="divisor-biblioteca" />


                {/* =========================
              RELATÓRIO RESUMIDO
          ========================= */}

                <div className="coluna-biblioteca">

                    <div className="titulo-coluna">

                        <div>
                            <h2>Relatório Resumido</h2>
                            <p>Relatórios de desenvolvimento</p>
                        </div>

                    </div>


                    <div className="lista-relatorios">

                        {avaliacoesFiltradas.map((avaliacao) => (

                            avaliacao.pdfResumo ? (

                                <div
                                    key={`resumo-${avaliacao.id}`}
                                    className="item-relatorio"
                                >

                                    {/* ABRIR RESUMO */}

                                    <button
                                        type="button"
                                        className="area-abrir-relatorio"
                                        onClick={() =>
                                            abrirPdf(avaliacao.pdfResumo!)
                                        }
                                    >

                                        <span className="icone-pdf">
                                            PDF
                                        </span>

                                        <span className="dados-relatorio">

                                            <strong>
                                                {avaliacao.nome}
                                            </strong>

                                            <small>
                                                Visualizar relatório resumido
                                            </small>

                                        </span>

                                    </button>


                                    {/* BAIXAR RESUMO */}

                                    <button
                                        type="button"
                                        className="botao-download-item"
                                        title="Baixar relatório resumido"
                                        aria-label={`Baixar relatório resumido de ${avaliacao.nome}`}
                                        onClick={() =>
                                            baixarPdf(
                                                avaliacao.pdfResumo!,
                                                `relatorio-resumido-${avaliacao.nome}.pdf`
                                            )
                                        }
                                    >

                                        <svg
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.8"
                                        >
                                            <path d="M12 3v12" />
                                            <path d="M7 10l5 5 5-5" />
                                            <path d="M5 21h14" />
                                        </svg>

                                    </button>

                                </div>

                            ) : (

                                <div
                                    key={`resumo-${avaliacao.id}`}
                                    className="item-relatorio aguardando"
                                >

                                    <div className="area-aguardando">

                                        <span className="icone-pdf">
                                            PDF
                                        </span>

                                        <span className="dados-relatorio">

                                            <strong>
                                                {avaliacao.nome}
                                            </strong>

                                            <small>
                                                Aguardando processamento
                                            </small>

                                        </span>

                                    </div>


                                    <span className="status-aguardando">
                                        •
                                    </span>

                                </div>

                            )

                        ))}

                    </div>

                </div>

            </section>


        </main>

    )

}