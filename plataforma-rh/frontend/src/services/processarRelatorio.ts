export async function processarRelatorioPdf(
  arquivo: File
) {

  const formData = new FormData()

  formData.append(
    'pdf',
    arquivo
  )


  const resposta = await fetch(
    'http://localhost:3001/processar-pdf',
    {
      method: 'POST',
      body: formData,
    }
  )


  const resultado = await resposta.json()


  if (!resposta.ok) {
    throw new Error(
      resultado.erro ||
      'Erro ao processar PDF'
    )
  }


  return resultado.dadosRelatorio
}