export type StatusRelatorio =

  | 'aguardando'

  | 'processando'

  | 'concluido'

  | 'erro'


export type Avaliacao = {

  id: string

  nome: string

  pdfOriginal: string

  pdfResumo: string | null

  status: StatusRelatorio

}