export type QualidadeIndicador = {
  resultadoBruto: number
  escoreG: number
}


export type QualidadeConfiabilidade = {

  coerencia: QualidadeIndicador

  fidelidadeIntrapessoal: QualidadeIndicador

  mediaRespostas: QualidadeIndicador

  convergencia: QualidadeIndicador

  varianciaRespostas: QualidadeIndicador

  viesSelecao: {
    probabilidade: number
  }

  parecerTecnico: string
}


export type ItemCotacao = {

  cluster: string

  resultadoBruto: number

  escoreG: number

  classificacao:
    | 'ponto forte'
    | 'na norma'
    | 'habilidade a ser desenvolvida'

  palavrasChave: string[]
}


export type CotacaoPerfil = {

  itens: ItemCotacao[]
}


export type AnaliseIntegrada = {

  potencialidades: string[]

  oportunidadesDesenvolvimento: string[]

  prioridadesDesenvolvimento: string[]
}


export type ItemPDI = {

  competencia: string

  objetivo: string

  acoesSugeridas: string[]

  papelGestor: string
}


export type RecomendacaoDesenvolvimento = {

  tipo:
    | 'acao_pratica'
    | 'livro'
    | 'podcast'
    | 'filme'
    | 'curso'
    | 'artigo'

  titulo: string

  autorOuFonte: string

  motivoRecomendacao: string
}


export type RelatorioIA = {

  identificacao: {

    participante: string

    dataAplicacao: string
  }


  apresentacao: string


  qualidadeConfiabilidade:
    QualidadeConfiabilidade


  cotacaoPerfil:
    CotacaoPerfil


  sinteseExecutiva:
    string


  analiseIntegrada:
    AnaliseIntegrada


  planoDesenvolvimento:
    ItemPDI[]


  recomendacoesDesenvolvimento:
    RecomendacaoDesenvolvimento[]


  recomendacoesGestor:
    string[]


  parecerFinal:
    string
}