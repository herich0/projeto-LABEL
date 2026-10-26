import * as pdfjsLib from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker


export async function lerRelatorioPdf(
  arquivo: File
) {

  const arrayBuffer =
    await arquivo.arrayBuffer()

  console.log(
    "WORKER:",
    pdfjsLib.GlobalWorkerOptions.workerSrc
  )
  const pdf =
    await pdfjsLib.getDocument({
      data: arrayBuffer
    }).promise


  let texto = ''


  for (
    let pagina = 1;
    pagina <= pdf.numPages;
    pagina++
  ) {

    const page =
      await pdf.getPage(pagina)


    const content =
      await page.getTextContent()


    texto += content.items
      .map(
        (item: any) => item.str
      )
      .join(' ')


    texto += '\n'
  }

  return {
    texto,
    nomeArquivo: arquivo.name
  }

}