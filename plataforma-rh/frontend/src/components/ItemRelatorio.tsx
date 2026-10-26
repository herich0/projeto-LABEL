type Props = {
  nome: string

  descricao: string

  pdf?: string

  abrirPdf: (
    url: string
  ) => void

  baixarPdf: (
    url: string,
    nomeArquivo: string
  ) => void

  nomeArquivoDownload: string

  aguardando?: boolean
}


export default function ItemRelatorio({

  nome,

  descricao,

  pdf,

  abrirPdf,

  baixarPdf,

  nomeArquivoDownload,

  aguardando = false

}: Props) {


  if (aguardando) {

    return (

      <div className="item-relatorio aguardando">


        <div className="area-aguardando">


          <span className="icone-pdf">
            PDF
          </span>


          <span className="dados-relatorio">

            <strong>
              {nome}
            </strong>


            <small>
              {descricao}
            </small>


          </span>


        </div>


        <span className="status-aguardando">
          •
        </span>


      </div>

    )

  }



  return (

    <div className="item-relatorio">


      <button

        type="button"

        className="area-abrir-relatorio"

        onClick={() =>
          pdf &&
          abrirPdf(pdf)
        }

      >

        <span className="icone-pdf">
          PDF
        </span>


        <span className="dados-relatorio">


          <strong>
            {nome}
          </strong>


          <small>
            {descricao}
          </small>


        </span>


      </button>



      {pdf && (

        <button

          type="button"

          className="botao-download-item"

          title="Baixar PDF"

          aria-label={`Baixar ${nomeArquivoDownload}`}

          onClick={() =>
            baixarPdf(
              pdf,
              nomeArquivoDownload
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

      )}


    </div>

  )

}