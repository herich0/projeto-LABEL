import fs from 'fs/promises'
import crypto from 'crypto'

import {
  criarRelatorio,
  listarRelatorios,
  excluirRelatorio,
  atualizarArquivoResumo
} from '../repositories/relatoriosRepository.js'

import { Router } from 'express'
import multer from 'multer'

import { analisarPdf } from '../services/geminiService.js'
import { salvarArquivo } from '../services/arquivoService.js'


const router = Router()

const upload = multer({
  storage: multer.memoryStorage()
})


// =====================================================
// LISTAR RELATÓRIOS
// =====================================================

router.get(
  '/',
  async (req, res) => {

    try {

      const relatorios =
        await listarRelatorios()

      res.json(relatorios)

    } catch (erro) {

      console.error(
        'Erro ao listar relatórios:',
        erro
      )

      res.status(500).json({
        erro:
          'Não foi possível listar os relatórios'
      })

    }

  }
)


// =====================================================
// CRIAR AVALIAÇÃO
// =====================================================

router.post(
  '/',
  upload.single('arquivo'),
  async (req, res) => {

    try {

      const arquivo =
        req.file

      const nome =
        req.body.nome


      if (!arquivo) {

        return res.status(400).json({
          erro:
            'PDF não enviado'
        })

      }


      console.log(
        'Recebendo arquivo...'
      )

      console.log(
        arquivo.originalname
      )

      console.log(
        nome
      )


      // ---------------------------------------------
      // ANALISAR PDF COM GEMINI
      // ---------------------------------------------

      const analise =
        await analisarPdf(arquivo)


      // ---------------------------------------------
      // GERAR ID
      // ---------------------------------------------

      const id =
        crypto.randomUUID()


      // ---------------------------------------------
      // SALVAR PDF ORIGINAL
      // ---------------------------------------------

      const caminhoOriginal =
        salvarArquivo(
          arquivo.buffer,
          `${id}-${arquivo.originalname}`,
          'originais'
        )


      // ---------------------------------------------
      // CRIAR REGISTRO NO BANCO
      // ---------------------------------------------

      await criarRelatorio({

        id,

        nome,

        arquivoOriginal:
          caminhoOriginal,

        dadosJson:
          analise,

        status:
          'processando'

      })


      console.log(
        'ANÁLISE GEMINI:'
      )

      console.log(
        analise
      )


      // ---------------------------------------------
      // DEVOLVER ANÁLISE PARA O FRONTEND
      // ---------------------------------------------

      res.json({

        id,

        nome,

        ...analise

      })

    } catch (erro) {

      console.error(
        'Erro ao criar avaliação:',
        erro
      )

      res.status(500).json({
        erro:
          'Não foi possível criar a avaliação'
      })

    }

  }
)


// =====================================================
// SALVAR PDF RESUMO
// =====================================================
//
// O PDF já foi gerado no FRONTEND.
//
// Aqui o backend NÃO gera outro PDF.
//
// Ele recebe exatamente o PDF de 3 páginas
// criado pelo gerarRelatorioPdf.ts e salva
// esse mesmo arquivo em uploads/resumos.
// =====================================================

router.post(
  '/:id/resumo',
  upload.single('arquivo'),
  async (req, res) => {

    try {

      const id =
        String(req.params.id)

      const arquivo =
        req.file


      if (!arquivo) {

        return res.status(400).json({
          erro:
            'PDF resumo não enviado'
        })

      }


      console.log(
        'Recebendo PDF resumo:',
        arquivo.originalname
      )


      // ---------------------------------------------
      // SALVAR EXATAMENTE O PDF RECEBIDO
      // ---------------------------------------------

      const caminhoResumo =
        salvarArquivo(
          arquivo.buffer,
          `${id}-resumo.pdf`,
          'resumos'
        )


      // ---------------------------------------------
      // ATUALIZAR CAMINHO NO BANCO
      // ---------------------------------------------

      await atualizarArquivoResumo(
        id,
        caminhoResumo
      )


      res.json({

        mensagem:
          'PDF resumo salvo com sucesso',

        arquivoResumo:
          caminhoResumo,

        status:
          'concluido'

      })

    } catch (erro) {

      console.error(
        'Erro ao salvar PDF resumo:',
        erro
      )

      res.status(500).json({
        erro:
          'Não foi possível salvar o PDF resumo'
      })

    }

  }
)


// =====================================================
// EXCLUIR RELATÓRIO
// =====================================================

router.delete(
  '/:id',
  async (req, res) => {

    try {

      const id =
        String(req.params.id)


      const relatorio =
        await excluirRelatorio(id)


      if (!relatorio) {

        return res.status(404).json({
          erro:
            'Relatório não encontrado'
        })

      }


      // ---------------------------------------------
      // APAGAR PDF ORIGINAL
      // ---------------------------------------------

      if (relatorio.arquivo_original) {

        try {

          await fs.unlink(
            relatorio.arquivo_original
          )

        } catch (erro) {

          console.warn(
            'PDF original não encontrado:',
            relatorio.arquivo_original
          )

        }

      }


      // ---------------------------------------------
      // APAGAR PDF RESUMO
      // ---------------------------------------------

      if (relatorio.arquivo_resumo) {

        try {

          await fs.unlink(
            relatorio.arquivo_resumo
          )

        } catch (erro) {

          console.warn(
            'PDF resumo não encontrado:',
            relatorio.arquivo_resumo
          )

        }

      }


      res.json({
        mensagem:
          'Relatório excluído com sucesso'
      })

    } catch (erro) {

      console.error(
        'Erro ao excluir relatório:',
        erro
      )

      res.status(500).json({
        erro:
          'Não foi possível excluir o relatório'
      })

    }

  }
)


export default router