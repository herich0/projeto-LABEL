import { gerarRelatorioPdf } from './gerarRelatorioPdf'
import type { Avaliacao } from '../types/avaliacao'

export async function criarAvaliacao(
  arquivo: File,
  nome: string,
  token: string
): Promise<Avaliacao> {

  // =====================================================
  // ENVIAR PDF ORIGINAL PARA O BACKEND
  // =====================================================

  const formData = new FormData()

  formData.append(
    'arquivo',
    arquivo
  )

  formData.append(
    'nome',
    nome
  )

  const resposta =
    await fetch(
      'http://localhost:3000/avaliacoes',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      }
    )

  if (!resposta.ok) {
    throw new Error(
      'Não foi possível criar a avaliação'
    )
  }

  const retorno =
    await resposta.json()

  // =====================================================
  // NORMALIZAR DADOS DA ANÁLISE
  // =====================================================

  const dadosNormalizados = {
    ...retorno,
    analiseIntegrada: {
      potencialidades:
        retorno.analiseIntegrada?.potencialidades || [],
      oportunidadesDesenvolvimento:
        retorno.analiseIntegrada?.oportunidadesDesenvolvimento || [],
      prioridadesDesenvolvimento:
        retorno.analiseIntegrada?.prioridadesDesenvolvimento || [],
      leituraIntegrada:
        retorno.analiseIntegrada?.leituraIntegrada || ''
    },
    planoDesenvolvimento:
      retorno.planoDesenvolvimento || [],
    recomendacoesGestor:
      retorno.recomendacoesGestor || [],
    recomendacoesDesenvolvimento:
      retorno.recomendacoesDesenvolvimento || [],
    cotacaoPerfil: {
      itens:
        retorno.cotacaoPerfil?.itens || [],
      leituraCotacao:
        retorno.cotacaoPerfil?.leituraCotacao || ''
    }
  }

  // =====================================================
  // GERAR O PDF RESUMO
  // =====================================================

  const pdfResumo =
    await gerarRelatorioPdf(
      dadosNormalizados
    )

  // =====================================================
  // ENVIAR O MESMO PDF PARA O BACKEND
  // =====================================================

  const resumoFormData =
    new FormData()

  resumoFormData.append(
    'arquivo',
    pdfResumo,
    `${retorno.id}-resumo.pdf`
  )

  const respostaResumo =
    await fetch(
      `http://localhost:3000/avaliacoes/${retorno.id}/resumo`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: resumoFormData
      }
    )

  if (!respostaResumo.ok) {
    throw new Error(
      'PDF resumo não foi salvo no servidor'
    )
  }

  // =====================================================
  // URLS PARA VISUALIZAÇÃO IMEDIATA
  // =====================================================

  const urlPdfResumo =
    URL.createObjectURL(pdfResumo)

  const urlPdfOriginal =
    URL.createObjectURL(arquivo)

  // =====================================================
  // RETORNAR A AVALIAÇÃO
  // =====================================================

  return {
    // IMPORTANTE: usar o ID criado pelo BACKEND
    id:
      retorno.id,
    nome,
    pdfOriginal:
      urlPdfOriginal,
    pdfResumo:
      urlPdfResumo,
    status:
      'concluido'
  }
}