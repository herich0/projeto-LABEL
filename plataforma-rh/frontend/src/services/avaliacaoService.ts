import type { Avaliacao } from '../types/avaliacao'


export function criarAvaliacaoInicial(
    arquivo: File,
    nome: string
): Avaliacao {

    return {

        id: crypto.randomUUID(),

        nome,

        pdfOriginal:
            URL.createObjectURL(arquivo),

        pdfResumo:
            null,

        status:
            'processando'

    }

}



export function atualizarAvaliacao(

    avaliacoes: Avaliacao[],

    id: string,

    dados: Partial<Avaliacao>

): Avaliacao[] {


    return avaliacoes.map((avaliacao) =>

        avaliacao.id === id

            ? {
                ...avaliacao,
                ...dados
            }

            : avaliacao

    )

}