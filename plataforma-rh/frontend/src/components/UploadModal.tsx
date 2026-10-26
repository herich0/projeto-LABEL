type Props = {
  mostrarUpload: boolean

  nome: string
  arquivo: File | null
  erro: string | null

  inputArquivoRef: React.RefObject<HTMLInputElement | null>

  setNome: (valor: string) => void
  selecionarArquivo: (
    event: React.ChangeEvent<HTMLInputElement>
  ) => void

  removerArquivo: () => void

  fecharUpload: () => void
  adicionarPdfTeste: () => void
}


export default function UploadModal({
  mostrarUpload,
  nome,
  arquivo,
  erro,
  inputArquivoRef,
  setNome,
  selecionarArquivo,
  removerArquivo,
  fecharUpload,
  adicionarPdfTeste

}: Props) {


  if (!mostrarUpload) {
    return null
  }


  return (

    <div className="modal-fundo">

      <div className="modal">


        <div className="modal-cabecalho">

          <div>

            <h2>
              Adicionar avaliação
            </h2>

            <p>
              Utilize apenas relatórios censurados
              durante os testes.
            </p>

          </div>


          <button
            className="modal-fechar"
            onClick={fecharUpload}
            aria-label="Fechar"
          >
            ×
          </button>

        </div>


        <div className="modal-conteudo">


          <label className="campo-label">

            Nome do colaborador

            <input
              type="text"
              value={nome}
              onChange={(event) =>
                setNome(event.target.value)
              }
              placeholder="Ex.: Colaborador Teste"
            />

          </label>



          <div className="upload-area">

            <p>
              PDF SOCR@T-S
            </p>


            <label className="botao-selecionar-pdf">

              Selecionar PDF

              <input
                ref={inputArquivoRef}
                type="file"
                accept="application/pdf"
                onChange={selecionarArquivo}
              />

            </label>


            {arquivo && (

              <div className="arquivo-modal">

                <span>
                  {arquivo.name}
                </span>


                <button
                  type="button"
                  onClick={removerArquivo}
                  aria-label="Remover arquivo"
                >
                  ×
                </button>

              </div>

            )}

          </div>



          {erro && (

            <div className="mensagem-erro">

              <span className="icone-erro">
                !
              </span>

              <span>
                {erro}
              </span>

            </div>

          )}


        </div>



        <div className="modal-acoes">


          <button
            className="botao-cancelar"
            onClick={fecharUpload}
          >
            Cancelar
          </button>


          <button
            className="botao-confirmar"
            onClick={adicionarPdfTeste}
          >
            Adicionar à biblioteca
          </button>


        </div>


      </div>

    </div>

  )
}