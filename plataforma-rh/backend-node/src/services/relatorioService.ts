import type { RelatorioIA } from '../../../shared/relatorioIA.js'


export function prepararRelatorio(
  dados: RelatorioIA
): RelatorioIA {

  return {

    identificacao: {
      ...dados.identificacao
    },

    apresentacao:
      dados.apresentacao,

    qualidadeConfiabilidade:
      dados.qualidadeConfiabilidade,

    cotacaoPerfil:
      dados.cotacaoPerfil,

    sinteseExecutiva:
      dados.sinteseExecutiva,

    analiseIntegrada:
      dados.analiseIntegrada,

    planoDesenvolvimento:
      dados.planoDesenvolvimento,

    recomendacoesDesenvolvimento:
      dados.recomendacoesDesenvolvimento,

    recomendacoesGestor:
      dados.recomendacoesGestor,

    parecerFinal:
      dados.parecerFinal

  }

}