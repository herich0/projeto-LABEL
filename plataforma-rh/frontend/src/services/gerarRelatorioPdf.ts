import { padroesPerfil } from '../../../shared/padroesPerfil'

import {
    PDFDocument,
    PageSizes,
    rgb,
    StandardFonts,
    type PDFFont,
} from 'pdf-lib'

import type { RelatorioIA } from '../../../shared/relatorioIA'


// CORES
const NAVY = rgb(0 / 255, 28 / 255, 47 / 255)
const BLUE = rgb(0 / 255, 116 / 255, 255 / 255)
const WHITE = rgb(1, 1, 1)
const BACKGROUND = rgb(235 / 255, 239 / 255, 247 / 255)
const TEXT = rgb(24 / 255, 48 / 255, 66 / 255)
const BORDER = rgb(215 / 255, 222 / 255, 234 / 255)
const GREEN = rgb(38 / 255, 166 / 255, 115 / 255)


// =========================
// GERADOR PRINCIPAL
// =========================

function quebrarTexto(
    texto: string,
    fonte: PDFFont,
    tamanho: number,
    larguraMaxima: number
): string[] {

    if (!texto) {
        return []
    }

    const palavras =
        texto.split(/\s+/)

    const linhas: string[] = []

    let linhaAtual = ''

    for (const palavra of palavras) {

        const teste =
            linhaAtual
                ? `${linhaAtual} ${palavra}`
                : palavra

        const largura =
            fonte.widthOfTextAtSize(
                teste,
                tamanho
            )

        if (largura <= larguraMaxima) {

            linhaAtual = teste

        } else {

            if (linhaAtual) {
                linhas.push(linhaAtual)
            }

            linhaAtual = palavra
        }
    }

    if (linhaAtual) {
        linhas.push(linhaAtual)
    }

    return linhas
}

function normalizarCluster(texto: string): string {
    return (texto || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/^[A-Z]\s*-\s*/i, '')
        .replace(/[^a-zA-Z0-9 ]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .toUpperCase()
}

function obterClusterOficial(
    clusterRecebido: string
): string {

    const recebido =
        normalizarCluster(clusterRecebido)

    for (
        const clusterOficial of Object.keys(padroesPerfil)
    ) {

        if (
            normalizarCluster(clusterOficial) === recebido
        ) {
            return clusterOficial
        }
    }

    return clusterRecebido
}


function obterPadrao(
    clusterRecebido: string
): number {

    const recebido =
        normalizarCluster(clusterRecebido)

    for (
        const [clusterOficial, padrao]
        of Object.entries(padroesPerfil)
    ) {

        if (
            normalizarCluster(clusterOficial) === recebido
        ) {
            return padrao
        }
    }

    console.warn(
        `Padrão não encontrado: ${clusterRecebido}`
    )

    return 0
}


export async function gerarRelatorioPdf(
    dados: RelatorioIA
): Promise<File> {

    const pdf =
        await PDFDocument.create()


    const fonte =
        await pdf.embedFont(
            StandardFonts.Helvetica
        )

    const fonteNegrito =
        await pdf.embedFont(
            StandardFonts.HelveticaBold
        )


    // =========================
    // PÁGINA 1
    // =========================

    const pagina =
        pdf.addPage(
            PageSizes.A4
        )

    const { width, height } =
        pagina.getSize()

    const margem = 48


    // =========================
    // FUNDO
    // =========================

    pagina.drawRectangle({
        x: 0,
        y: 0,
        width,
        height,
        color: BACKGROUND
    })


    // =========================
    // CABEÇALHO
    // =========================

    pagina.drawRectangle({
        x: 0,
        y: height - 72,
        width,
        height: 72,
        color: WHITE
    })


    pagina.drawText(
        'RELATÓRIO DE DESENVOLVIMENTO SOCR@T-S',
        {
            x: margem,
            y: height - 43,
            size: 13,
            font: fonteNegrito,
            color: NAVY
        }
    )


    pagina.drawLine({
        start: {
            x: 0,
            y: height - 72
        },
        end: {
            x: width,
            y: height - 72
        },
        thickness: 1.5,
        color: BLUE
    })



    // =====================================================
    // 01 IDENTIFICAÇÃO
    // =====================================================

    let y =
        height - 98


    pagina.drawText(
        '01',
        {
            x: margem,
            y,
            size: 8,
            font: fonteNegrito,
            color: BLUE
        }
    )


    pagina.drawText(
        'Identificação',
        {
            x: margem + 26,
            y: y - 1,
            size: 12,
            font: fonteNegrito,
            color: NAVY
        }
    )


    y -= 34


    pagina.drawRectangle({
        x: margem,
        y,
        width: width - margem * 2,
        height: 26,
        color: WHITE,
        borderColor: BORDER,
        borderWidth: 0.8
    })


    pagina.drawText(
        `Participante: ${dados.identificacao.participante || 'Não informado'}`,
        {
            x: margem + 12,
            y: y + 8,
            size: 8,
            font: fonte,
            color: TEXT
        }
    )


    pagina.drawText(
        `Data da aplicação: ${dados.identificacao.dataAplicacao || 'Não informado'}`,
        {
            x: width / 2 + 5,
            y: y + 8,
            size: 8,
            font: fonte,
            color: TEXT
        }
    )



    // =====================================================
    // 02 APRESENTAÇÃO
    // =====================================================


    y -= 18


    pagina.drawText(
        '02',
        {
            x: margem,
            y,
            size: 8,
            font: fonteNegrito,
            color: BLUE
        }
    )


    pagina.drawText(
        'Apresentação',
        {
            x: margem + 26,
            y: y - 1,
            size: 12,
            font: fonteNegrito,
            color: NAVY
        }
    )


    y -= 10


    const apresentacaoTexto =
        dados.apresentacao || 'Não informado'


    const apresentacaoLinhas =
        quebrarTexto(
            apresentacaoTexto,
            fonte,
            8.5,
            width - margem * 2 - 24
        )


    const alturaLinhaApresentacao = 10


    const alturaCaixaApresentacao =
        apresentacaoLinhas.length *
        alturaLinhaApresentacao +
        18


    pagina.drawRectangle({
        x: margem,
        y: y - alturaCaixaApresentacao,
        width: width - margem * 2,
        height: alturaCaixaApresentacao,
        color: WHITE,
        borderColor: BORDER,
        borderWidth: 0.8
    })


    let textoY =
        y - 13


    apresentacaoLinhas.forEach(
        linha => {

            pagina.drawText(
                linha,
                {
                    x: margem + 12,
                    y: textoY,
                    size: 8.5,
                    font: fonte,
                    color: TEXT
                }
            )

            textoY -= alturaLinhaApresentacao
        }
    )


    y =
        y -
        alturaCaixaApresentacao -
        12



    // =====================================================
    // 03 QUALIDADE E CONFIABILIDADE
    // =====================================================


    pagina.drawText(
        '03',
        {
            x: margem,
            y,
            size: 8,
            font: fonteNegrito,
            color: BLUE
        }
    )


    pagina.drawText(
        'Qualidade e confiabilidade da avaliação',
        {
            x: margem + 26,
            y: y - 1,
            size: 12,
            font: fonteNegrito,
            color: NAVY
        }
    )


    y -= 10


    const parecerTexto =
        dados.qualidadeConfiabilidade
            .parecerTecnico ||
        'Não informado'


    const parecerLinhas =
        quebrarTexto(
            parecerTexto,
            fonte,
            8.5,
            width - margem * 2 - 24
        )


    const alturaLinhaParecer = 10


    const alturaCaixaParecer =
        parecerLinhas.length *
        alturaLinhaParecer +
        18


    pagina.drawRectangle({
        x: margem,
        y: y - alturaCaixaParecer,
        width: width - margem * 2,
        height: alturaCaixaParecer,
        color: WHITE,
        borderColor: BORDER,
        borderWidth: 0.8
    })


    textoY =
        y - 13


    parecerLinhas.forEach(
        linha => {

            pagina.drawText(
                linha,
                {
                    x: margem + 12,
                    y: textoY,
                    size: 8.5,
                    font: fonte,
                    color: TEXT
                }
            )

            textoY -= alturaLinhaParecer
        }
    )


    y =
        y -
        alturaCaixaParecer -
        15


    // =====================================================
    // 04 COTAÇÃO DO PERFIL COMPORTAMENTAL
    // =====================================================

    let y2 =
        height - 300

    pagina.drawText(
        '04',
        {
            x: margem,
            y: y2 - 3,
            size: 8,
            font: fonteNegrito,
            color: BLUE
        }
    )

    pagina.drawText(
        'Cotação do Perfil Comportamental',
        {
            x: margem + 26,
            y: y2 - 5,
            size: 12,
            font: fonteNegrito,
            color: NAVY
        }
    )


    // =====================================================
    // TABELA
    // =====================================================

    const ordemOficial =
        Object.keys(padroesPerfil)

    const itens =
        ordemOficial
            .map((clusterOficial) => {

                const clusterNormalizado =
                    normalizarCluster(clusterOficial)

                const itemEncontrado =
                    dados.cotacaoPerfil.itens.find((item) =>
                        normalizarCluster(item.cluster) === clusterNormalizado
                    )

                if (!itemEncontrado) {
                    console.warn(
                        `Cluster não encontrado: ${clusterOficial}`
                    )

                    return null
                }

                return {
                    ...itemEncontrado,

                    // Nome SEMPRE vem da nossa tabela oficial
                    cluster: clusterOficial
                }
            })
            .filter(
                (item): item is NonNullable<typeof item> =>
                    item !== null
            )

    const tabelaX =
        margem

    const tabelaLargura =
        width -
        margem * 2

    const tabelaTopo =
        y2 - 18

    const alturaCabecalho =
        20

    const alturaLinha =
        15


    // =========================
    // LARGURAS DAS COLUNAS
    // =========================

    const colunas = {

        numero:
            tabelaLargura * 0.05,

        cluster:
            tabelaLargura * 0.24,

        resultado:
            tabelaLargura * 0.10,

        padrao:
            tabelaLargura * 0.09,

        escoreG:
            tabelaLargura * 0.07,

        classificacao:
            tabelaLargura * 0.20,

        palavrasChave:
            tabelaLargura * 0.25
    }


    // =========================
    // POSIÇÕES X
    // =========================

    const xNumero =
        tabelaX

    const xCluster =
        xNumero +
        colunas.numero

    const xResultado =
        xCluster +
        colunas.cluster

    const xPadrao =
        xResultado +
        colunas.resultado

    const xEscoreG =
        xPadrao +
        colunas.padrao

    const xClassificacao =
        xEscoreG +
        colunas.escoreG

    const xPalavras =
        xClassificacao +
        colunas.classificacao


    // =========================
    // CABEÇALHO DA TABELA
    // =========================

    pagina.drawRectangle({
        x: tabelaX,
        y:
            tabelaTopo -
            alturaCabecalho,

        width:
            tabelaLargura,

        height:
            alturaCabecalho,

        color:
            NAVY
    })


    const desenharCabecalhoTabela = (
        texto: string,
        x: number,
        largura: number
    ) => {

        const tamanho =
            5.2

        const larguraTexto =
            fonteNegrito
                .widthOfTextAtSize(
                    texto,
                    tamanho
                )

        pagina.drawText(
            texto,
            {
                x:
                    x +
                    (
                        largura -
                        larguraTexto
                    ) / 2,

                y:
                    tabelaTopo -
                    13,

                size:
                    tamanho,

                font:
                    fonteNegrito,

                color:
                    WHITE
            }
        )
    }


    desenharCabecalhoTabela(
        'Nº',
        xNumero,
        colunas.numero
    )

    desenharCabecalhoTabela(
        'CLUSTER',
        xCluster,
        colunas.cluster
    )

    desenharCabecalhoTabela(
        'RESULTADO',
        xResultado,
        colunas.resultado
    )

    desenharCabecalhoTabela(
        'PADRÃO',
        xPadrao,
        colunas.padrao
    )

    desenharCabecalhoTabela(
        'G',
        xEscoreG,
        colunas.escoreG
    )

    desenharCabecalhoTabela(
        'CLASSIFICAÇÃO',
        xClassificacao,
        colunas.classificacao
    )

    desenharCabecalhoTabela(
        'PALAVRAS-CHAVE',
        xPalavras,
        colunas.palavrasChave
    )


    // =====================================================
    // LINHAS DA TABELA
    // =====================================================

    let linhaTopo =
        tabelaTopo -
        alturaCabecalho


    itens.forEach(
        (item, indice) => {

            const linhaY =
                linhaTopo -
                alturaLinha


            // Fundo alternado

            if (
                indice % 2 !== 0
            ) {

                pagina.drawRectangle({
                    x:
                        tabelaX,

                    y:
                        linhaY,

                    width:
                        tabelaLargura,

                    height:
                        alturaLinha,

                    color:
                        rgb(
                            248 / 255,
                            250 / 255,
                            253 / 255
                        )
                })
            }


            // Linha horizontal

            pagina.drawLine({
                start: {
                    x:
                        tabelaX,

                    y:
                        linhaY
                },

                end: {
                    x:
                        tabelaX +
                        tabelaLargura,

                    y:
                        linhaY
                },

                thickness:
                    0.3,

                color:
                    BORDER
            })


            // Nº

            pagina.drawText(
                String(
                    indice + 1
                ),
                {
                    x:
                        xNumero + 8,

                    y:
                        linhaY + 5,

                    size:
                        5.5,

                    font:
                        fonteNegrito,

                    color:
                        BLUE
                }
            )


            // Cluster

            const nomeCluster =
                obterClusterOficial(
                    item.cluster || ''
                ).toLowerCase()

            const linhasCluster =
                quebrarTexto(
                    nomeCluster,
                    fonte,
                    5.2,
                    colunas.cluster - 8
                )

            pagina.drawText(
                linhasCluster[0] || '',
                {
                    x:
                        xCluster + 4,

                    y:
                        linhaY + 5,

                    size:
                        5.2,

                    font:
                        fonte,

                    color:
                        TEXT
                }
            )


            // Resultado

            const resultado =
                Number(
                    item.resultadoBruto ?? 0
                )

            const textoResultado =
                resultado
                    .toFixed(2)
                    .replace(
                        '.',
                        ','
                    )

            pagina.drawText(
                textoResultado,
                {
                    x:
                        xResultado + 10,

                    y:
                        linhaY + 5,

                    size:
                        5.5,

                    font:
                        fonteNegrito,

                    color:
                        BLUE
                }
            )


            // Padrão

            const padrao =
                obterPadrao(
                    nomeCluster
                )

            const textoPadrao =
                padrao
                    .toFixed(2)
                    .replace(
                        '.',
                        ','
                    )

            pagina.drawText(
                textoPadrao,
                {
                    x:
                        xPadrao + 10,

                    y:
                        linhaY + 5,

                    size:
                        5.5,

                    font:
                        fonteNegrito,

                    color:
                        NAVY
                }
            )


            // G

            pagina.drawText(
                String(
                    item.escoreG ?? ''
                ),
                {
                    x:
                        xEscoreG + 9,

                    y:
                        linhaY + 5,

                    size:
                        5.2,

                    font:
                        fonteNegrito,

                    color:
                        NAVY
                }
            )


            // Classificação

            const classificacao =
                item.classificacao || ''

            pagina.drawText(
                classificacao,
                {
                    x:
                        xClassificacao + 4,

                    y:
                        linhaY + 5,

                    size:
                        4.8,

                    font:
                        fonte,

                    color:
                        TEXT,

                    maxWidth:
                        colunas.classificacao - 8
                }
            )


            // Palavras-chave

            const palavras =
                Array.isArray(
                    item.palavrasChave
                )
                    ?
                    item.palavrasChave
                        .join(', ')
                    :
                    ''

            const linhasPalavras =
                quebrarTexto(
                    palavras,
                    fonte,
                    4.5,
                    colunas.palavrasChave - 8
                ).slice(0, 2)

            linhasPalavras.forEach((linha, indice) => {
                pagina.drawText(
                    linha,
                    {
                        x:
                            xPalavras + 4,

                        y:
                            linhaY + 8 - (indice * 5),

                        size:
                            4.5,

                        font:
                            fonte,

                        color:
                            TEXT
                    }
                )
            })


            linhaTopo =
                linhaY
        }
    )


    // Moldura tabela

    pagina.drawRectangle({
        x:
            tabelaX,

        y:
            linhaTopo,

        width:
            tabelaLargura,

        height:
            tabelaTopo -
            linhaTopo,

        borderColor:
            BORDER,

        borderWidth:
            0.6
    })


    // =====================================================
    // 05 GRÁFICO RESULTADO X PADRÃO
    // =====================================================

    const graficoTituloY =
        linhaTopo - 25


    pagina.drawText(
        '05',
        {
            x:
                margem,

            y:
                graficoTituloY,

            size:
                8,

            font:
                fonteNegrito,

            color:
                BLUE
        }
    )


    pagina.drawText(
        'Perfil Atual x Perfil Padrão',
        {
            x:
                margem + 26,

            y:
                graficoTituloY - 1,

            size:
                12,

            font:
                fonteNegrito,

            color:
                NAVY
        }
    )


    // =========================
    // ÁREA DO GRÁFICO
    // =========================

    const graficoX =
        margem

    const graficoY =
        30

    const graficoLargura =
        width -
        margem * 2

    const graficoAltura =
        210


    pagina.drawRectangle({
        x:
            graficoX,

        y:
            graficoY,

        width:
            graficoLargura,

        height:
            graficoAltura,

        color:
            WHITE,

        borderColor:
            BORDER,

        borderWidth:
            0.8
    })


    // =========================
    // LEGENDA
    // =========================

    pagina.drawRectangle({
        x:
            graficoX + 15,

        y:
            graficoY +
            graficoAltura -
            20,

        width:
            7,

        height:
            7,

        color:
            BLUE
    })


    pagina.drawText(
        'Resultado bruto',
        {
            x:
                graficoX + 27,

            y:
                graficoY +
                graficoAltura -
                20,

            size:
                5.5,

            font:
                fonte,

            color:
                TEXT
        }
    )


    pagina.drawLine({
        start: {
            x:
                graficoX + 110,

            y:
                graficoY +
                graficoAltura -
                16
        },

        end: {
            x:
                graficoX + 132,

            y:
                graficoY +
                graficoAltura -
                16
        },

        thickness:
            1.5,

        color:
            NAVY
    })


    pagina.drawText(
        'Padrão',
        {
            x:
                graficoX + 138,

            y:
                graficoY +
                graficoAltura -
                20,

            size:
                5.5,

            font:
                fonte,

            color:
                TEXT
        }
    )


    // =========================
    // ÁREA INTERNA DO GRÁFICO
    // =========================

    const areaX =
        graficoX + 30

    const areaY =
        graficoY + 30

    const areaLargura =
        graficoLargura - 45

    const areaAltura =
        graficoAltura - 65


    // Escala 0 a 5

    for (
        let escala = 0;
        escala <= 5;
        escala++
    ) {

        const linhaY =
            areaY +
            (
                escala / 5
            ) *
            areaAltura


        pagina.drawLine({
            start: {
                x:
                    areaX,

                y:
                    linhaY
            },

            end: {
                x:
                    areaX +
                    areaLargura,

                y:
                    linhaY
            },

            thickness:
                0.3,

            color:
                BORDER
        })


        pagina.drawText(
            String(
                escala
            ),
            {
                x:
                    areaX - 14,

                y:
                    linhaY - 2,

                size:
                    4.5,

                font:
                    fonte,

                color:
                    TEXT
            }
        )
    }


    // =========================
    // BARRAS + PADRÃO
    // =========================

    const quantidadeItens =
        Math.max(
            itens.length,
            1
        )

    const larguraGrupo =
        areaLargura /
        quantidadeItens

    const larguraBarra =
        Math.min(
            12,
            larguraGrupo * 0.35
        )


    const pontosPadrao: {
        x: number
        y: number
    }[] = []


    itens.forEach(
        (item, indice) => {

            const centroX =
                areaX +
                larguraGrupo *
                indice +
                larguraGrupo / 2


            const resultado =
                Number(
                    item.resultadoBruto ?? 0
                )


            const alturaResultado =
                (
                    resultado / 5
                ) *
                areaAltura


            // Barra resultado

            pagina.drawRectangle({

                x:
                    centroX -
                    larguraBarra / 2,

                y:
                    areaY,

                width:
                    larguraBarra,

                height:
                    Math.max(
                        0,
                        alturaResultado
                    ),

                color:
                    BLUE
            })


            // Padrão

            const padrao =
                obterPadrao(
                    item.cluster
                )


            const padraoY =
                areaY +
                (
                    padrao / 5
                ) *
                areaAltura


            pontosPadrao.push({
                x:
                    centroX,

                y:
                    padraoY
            })


            // Número do cluster

            const numero =
                String(
                    indice + 1
                )

            pagina.drawText(
                numero,
                {
                    x:
                        centroX -
                        2,

                    y:
                        areaY - 11,

                    size:
                        4.5,

                    font:
                        fonteNegrito,

                    color:
                        TEXT
                }
            )
        }
    )


    // =========================
    // LINHA DO PADRÃO
    // =========================

    for (
        let indice = 0;
        indice <
        pontosPadrao.length - 1;
        indice++
    ) {

        pagina.drawLine({

            start:
                pontosPadrao[indice],

            end:
                pontosPadrao[
                indice + 1
                ],

            thickness:
                1.4,

            color:
                NAVY
        })
    }


    // Pontos da linha

    pontosPadrao.forEach(
        ponto => {

            pagina.drawCircle({
                x:
                    ponto.x,

                y:
                    ponto.y,

                size:
                    2.2,

                color:
                    NAVY
            })
        }
    )

    // ================================================
    // PÁGINA 2
    // ANÁLISE INTEGRADA + PRIORIDADES + PDI
    // ==================================================

    const pagina2 = pdf.addPage([595.28, 841.89])

    const {
        width: width3,
        height: height3
    } = pagina2.getSize()

    // Fundo da página
    pagina2.drawRectangle({
        x: 0,
        y: 0,
        width: width3,
        height: height3,
        color: BACKGROUND
    })

    // =========================
    // CABEÇALHO
    // =========================

    pagina2.drawRectangle({
        x: 0,
        y: height3 - 72,
        width: width3,
        height: 72,
        color: WHITE
    })

    pagina2.drawText(
        'RELATÓRIO DE DESENVOLVIMENTO SOCR@T-S',
        {
            x: margem,
            y: height3 - 43,
            size: 13,
            font: fonteNegrito,
            color: NAVY
        }
    )

    pagina2.drawLine({
        start: {
            x: 0,
            y: height3 - 72
        },
        end: {
            x: width3,
            y: height3 - 72
        },
        thickness: 1.5,
        color: BLUE
    })

    // ==================================================
    // ==================================================
    // 06 - SÍNTESE EXECUTIVA
    // ==================================================

    const textoSinteseExecutiva =
        dados.sinteseExecutiva || 'Não informado'

    const linhasSinteseExecutiva =
        quebrarTexto(
            textoSinteseExecutiva,
            fonte,
            8.5,
            width3 - margem * 2 - 24
        )

    const alturaLinhaSintese = 11

    const alturaCaixaSintese =
        Math.max(
            70,
            linhasSinteseExecutiva.length * alturaLinhaSintese + 24
        )

    const ySintese =
        height3 - 105

    pagina2.drawText(
        '06',
        {
            x: margem,
            y: ySintese,
            size: 8,
            font: fonteNegrito,
            color: BLUE
        }
    )

    pagina2.drawText(
        'Síntese Executiva',
        {
            x: margem + 26,
            y: ySintese - 1,
            size: 12,
            font: fonteNegrito,
            color: NAVY
        }
    )

    const caixaSinteseY =
        ySintese - 18 - alturaCaixaSintese

    pagina2.drawRectangle({
        x: margem,
        y: caixaSinteseY,
        width: width3 - margem * 2,
        height: alturaCaixaSintese,
        color: WHITE,
        borderColor: BORDER,
        borderWidth: 0.6
    })

    let textoYSintese =
        caixaSinteseY + alturaCaixaSintese - 17

    linhasSinteseExecutiva.forEach(
        linha => {

            pagina2.drawText(
                linha,
                {
                    x: margem + 12,
                    y: textoYSintese,
                    size: 8.5,
                    font: fonte,
                    color: TEXT
                }
            )

            textoYSintese -= alturaLinhaSintese
        }
    )

    // 07 - ANÁLISE INTEGRADA DO PERFIL
    // ==================================================

    const yAnalise = caixaSinteseY - 25

    // Número da seção
    pagina2.drawText(
        '07',
        {
            x: margem,
            y: yAnalise,
            size: 8,
            font: fonteNegrito,
            color: BLUE
        }
    )

    // Título
    pagina2.drawText(
        'Análise Integrada do Perfil',
        {
            x: margem + 26,
            y: yAnalise - 1,
            size: 12,
            font: fonteNegrito,
            color: NAVY
        }
    )


    // ==================================================
    // DUAS CAIXAS
    // ==================================================

    const espacoCaixas = 12

    const larguraCaixaAnalise =
        (width3 - margem * 2 - espacoCaixas) / 2

    const alturaCaixaAnalise = 145

    const yCaixasAnalise =
        yAnalise - 20 - alturaCaixaAnalise


    // Caixa esquerda - Potencialidades
    pagina2.drawRectangle({
        x: margem,
        y: yCaixasAnalise,
        width: larguraCaixaAnalise,
        height: alturaCaixaAnalise,
        color: WHITE,
        borderColor: BORDER,
        borderWidth: 0.6
    })


    // Caixa direita - Oportunidades
    const xCaixaOportunidades =
        margem + larguraCaixaAnalise + espacoCaixas

    pagina2.drawRectangle({
        x: xCaixaOportunidades,
        y: yCaixasAnalise,
        width: larguraCaixaAnalise,
        height: alturaCaixaAnalise,
        color: WHITE,
        borderColor: BORDER,
        borderWidth: 0.6
    })


    // ==================================================
    // POTENCIALIDADES
    // ==================================================

    // Bolinha
    pagina2.drawCircle({
        x: margem + 14,
        y: yCaixasAnalise + alturaCaixaAnalise - 20,
        size: 4,
        color: GREEN
    })

    pagina2.drawText(
        'POTENCIALIDADES',
        {
            x: margem + 26,
            y: yCaixasAnalise + alturaCaixaAnalise - 23,
            size: 7,
            font: fonteNegrito,
            color: NAVY
        }
    )


    // Conteúdo das potencialidades

    let yPotencialidade =
        yCaixasAnalise + alturaCaixaAnalise - 43

    dados.analiseIntegrada.potencialidades
        .slice(0, 5)
        .forEach(item => {

            const linhas =
                quebrarTexto(
                    item,
                    fonte,
                    7,
                    larguraCaixaAnalise - 35
                )

            // bullet
            pagina2.drawCircle({
                x: margem + 15,
                y: yPotencialidade + 2,
                size: 1.7,
                color: GREEN
            })

            linhas.forEach(linha => {

                pagina2.drawText(
                    linha,
                    {
                        x: margem + 24,
                        y: yPotencialidade,
                        size: 7,
                        font: fonte,
                        color: TEXT
                    }
                )

                yPotencialidade -= 9
            })

            yPotencialidade -= 6
        })


    // ==================================================
    // OPORTUNIDADES DE DESENVOLVIMENTO
    // ==================================================

    // Bolinha
    pagina2.drawCircle({
        x: xCaixaOportunidades + 14,
        y: yCaixasAnalise + alturaCaixaAnalise - 20,
        size: 4,
        color: BLUE
    })

    pagina2.drawText(
        'OPORTUNIDADES DE DESENVOLVIMENTO',
        {
            x: xCaixaOportunidades + 26,
            y: yCaixasAnalise + alturaCaixaAnalise - 23,
            size: 6.2,
            font: fonteNegrito,
            color: NAVY
        }
    )


    // Conteúdo das oportunidades

    let yOportunidade =
        yCaixasAnalise + alturaCaixaAnalise - 43

    dados.analiseIntegrada.oportunidadesDesenvolvimento
        .slice(0, 5)
        .forEach(item => {

            const linhas =
                quebrarTexto(
                    item,
                    fonte,
                    7,
                    larguraCaixaAnalise - 35
                )

            // bullet
            pagina2.drawCircle({
                x: xCaixaOportunidades + 15,
                y: yOportunidade + 2,
                size: 1.7,
                color: BLUE
            })

            linhas.forEach(linha => {

                pagina2.drawText(
                    linha,
                    {
                        x: xCaixaOportunidades + 24,
                        y: yOportunidade,
                        size: 7,
                        font: fonte,
                        color: TEXT
                    }
                )

                yOportunidade -= 9
            })

            yOportunidade -= 6
        })

    // ================================================
    // 08 - PRIORIDADES DE DESENVOLVIMENTO
    // ================================================

    // posição abaixo das caixas da análise integrada
    const yPrioridadesTitulo = yCaixasAnalise - 35

    pagina2.drawText(
        '08',
        {
            x: margem,
            y: yPrioridadesTitulo,
            size: 8,
            font: fonteNegrito,
            color: BLUE
        }
    )

    pagina2.drawText(
        'Prioridades de Desenvolvimento',
        {
            x: margem + 26,
            y: yPrioridadesTitulo - 1,
            size: 12,
            font: fonteNegrito,
            color: NAVY
        }
    )

    const prioridades =
        dados.analiseIntegrada.prioridadesDesenvolvimento || []

    const prioridadeAltura = 20
    const prioridadeEspaco = 6

    let prioridadeY =
        yPrioridadesTitulo - 28

    prioridades
        .slice(0, 3)
        .forEach((prioridade) => {

            pagina2.drawRectangle({
                x: margem,
                y: prioridadeY - prioridadeAltura,
                width: width3 - margem * 2,
                height: prioridadeAltura,
                color: WHITE,
                borderColor: BORDER,
                borderWidth: 0.4
            })

            // marcador azul
            pagina2.drawCircle({
                x: margem + 15,
                y: prioridadeY - prioridadeAltura / 2,
                size: 2.2,
                color: BLUE
            })

            // quebra o texto caso seja necessário
            const linhasPrioridade =
                quebrarTexto(
                    prioridade,
                    fonte,
                    7.5,
                    width3 - margem * 2 - 42
                )

            linhasPrioridade
                .slice(0, 2)
                .forEach((linha, indice) => {

                    pagina2.drawText(
                        linha,
                        {
                            x: margem + 27,
                            y:
                                prioridadeY -
                                12 -
                                indice * 8,
                            size: 7.5,
                            font: fonte,
                            color: TEXT
                        }
                    )
                })

            prioridadeY -=
                prioridadeAltura +
                prioridadeEspaco
        })

    // ================================================
    // 09 - PLANO DE DESENVOLVIMENTO INDIVIDUAL
    // ================================================

    // Posição do título do PDI
    const yPDITitulo = prioridadeY - 25

    pagina2.drawText(
        '09',
        {
            x: margem,
            y: yPDITitulo,
            size: 8,
            font: fonteNegrito,
            color: BLUE
        }
    )

    pagina2.drawText(
        'Plano de Desenvolvimento Individual (PDI)',
        {
            x: margem + 26,
            y: yPDITitulo - 1,
            size: 12,
            font: fonteNegrito,
            color: NAVY
        }
    )

    // ================================================
    // CONFIGURAÇÃO DA TABELA
    // ================================================

    const tabelaPDIX = margem
    const tabelaPDIY = yPDITitulo - 15
    const tabelaPDILargura = width3 - margem * 2

    // Largura das quatro colunas
    const colunaCompetencia = tabelaPDILargura * 0.18
    const colunaObjetivo = tabelaPDILargura * 0.24
    const colunaAcoes = tabelaPDILargura * 0.36
    const colunaGestor = tabelaPDILargura * 0.22

    const alturaCabecalhoPDI = 28

    // ================================================
    // CABEÇALHO DA TABELA
    // ================================================

    pagina2.drawRectangle({
        x: tabelaPDIX,
        y: tabelaPDIY - alturaCabecalhoPDI,
        width: tabelaPDILargura,
        height: alturaCabecalhoPDI,
        color: NAVY
    })

    // Linhas verticais do cabeçalho

    const xColuna2 =
        tabelaPDIX + colunaCompetencia

    const xColuna3 =
        xColuna2 + colunaObjetivo

    const xColuna4 =
        xColuna3 + colunaAcoes

        ;[
            xColuna2,
            xColuna3,
            xColuna4
        ].forEach(x => {

            pagina2.drawLine({
                start: {
                    x,
                    y: tabelaPDIY
                },
                end: {
                    x,
                    y: tabelaPDIY - alturaCabecalhoPDI
                },
                thickness: 0.5,
                color: BORDER
            })

        })

    // ================================================
    // TEXTOS DO CABEÇALHO
    // ================================================

    pagina2.drawText(
        'COMPETÊNCIA',
        {
            x: tabelaPDIX + 7,
            y: tabelaPDIY - 17,
            size: 6.5,
            font: fonteNegrito,
            color: WHITE
        }
    )

    pagina2.drawText(
        'OBJETIVO',
        {
            x: xColuna2 + 7,
            y: tabelaPDIY - 17,
            size: 6.5,
            font: fonteNegrito,
            color: WHITE
        }
    )

    pagina2.drawText(
        'AÇÕES SUGERIDAS',
        {
            x: xColuna3 + 7,
            y: tabelaPDIY - 17,
            size: 6.5,
            font: fonteNegrito,
            color: WHITE
        }
    )

    pagina2.drawText(
        'PAPEL DO GESTOR',
        {
            x: xColuna4 + 7,
            y: tabelaPDIY - 17,
            size: 6.5,
            font: fonteNegrito,
            color: WHITE
        }
    )

    // ================================================
    // LINHAS DO PDI
    // ================================================

    let yLinhaPDI =
        tabelaPDIY - alturaCabecalhoPDI

    const itensPDI =
        (dados.planoDesenvolvimento || []).slice(0, 3)

    itensPDI.forEach(item => {

        // --------------------------------------------
        // QUEBRA DOS TEXTOS
        // --------------------------------------------

        const linhasCompetencia =
            quebrarTexto(
                item.competencia || '',
                fonteNegrito,
                6.5,
                colunaCompetencia - 14
            )

        const linhasObjetivo =
            quebrarTexto(
                item.objetivo || '',
                fonte,
                6.5,
                colunaObjetivo - 14
            )

        const linhasGestor =
            quebrarTexto(
                item.papelGestor || '',
                fonte,
                6.5,
                colunaGestor - 14
            )

        // Cada ação vira suas próprias linhas
        const linhasAcoes: string[] = []

            ; (item.acoesSugeridas || []).forEach(acao => {

                const linhas =
                    quebrarTexto(
                        `• ${acao}`,
                        fonte,
                        6.5,
                        colunaAcoes - 14
                    )

                linhasAcoes.push(...linhas)
            })

        // --------------------------------------------
        // ALTURA DINÂMICA DA LINHA
        // --------------------------------------------

        const alturaTextoCompetencia =
            linhasCompetencia.length * 9

        const alturaTextoObjetivo =
            linhasObjetivo.length * 9

        const alturaTextoAcoes =
            linhasAcoes.length * 9

        const alturaTextoGestor =
            linhasGestor.length * 9

        const alturaLinhaPDI =
            Math.max(
                48,
                alturaTextoCompetencia + 16,
                alturaTextoObjetivo + 16,
                alturaTextoAcoes + 16,
                alturaTextoGestor + 16
            )

        // --------------------------------------------
        // FUNDO DA LINHA
        // --------------------------------------------

        pagina2.drawRectangle({
            x: tabelaPDIX,
            y: yLinhaPDI - alturaLinhaPDI,
            width: tabelaPDILargura,
            height: alturaLinhaPDI,
            color: WHITE,
            borderColor: BORDER,
            borderWidth: 0.5
        })

            // --------------------------------------------
            // DIVISÕES VERTICAIS
            // --------------------------------------------

            ;[
                xColuna2,
                xColuna3,
                xColuna4
            ].forEach(x => {

                pagina2.drawLine({
                    start: {
                        x,
                        y: yLinhaPDI
                    },
                    end: {
                        x,
                        y: yLinhaPDI - alturaLinhaPDI
                    },
                    thickness: 0.5,
                    color: BORDER
                })

            })

        // ============================================
        // COMPETÊNCIA
        // ============================================

        let yCompetencia =
            yLinhaPDI - 13

        linhasCompetencia.forEach(linha => {

            pagina2.drawText(
                linha,
                {
                    x: tabelaPDIX + 7,
                    y: yCompetencia,
                    size: 6.5,
                    font: fonteNegrito,
                    color: TEXT
                }
            )

            yCompetencia -= 9
        })

        // ============================================
        // OBJETIVO
        // ============================================

        let yObjetivo =
            yLinhaPDI - 13

        linhasObjetivo.forEach(linha => {

            pagina2.drawText(
                linha,
                {
                    x: xColuna2 + 7,
                    y: yObjetivo,
                    size: 6.5,
                    font: fonte,
                    color: TEXT
                }
            )

            yObjetivo -= 9
        })

        // ============================================
        // AÇÕES SUGERIDAS
        // ============================================

        let yAcoes =
            yLinhaPDI - 13

        linhasAcoes.forEach(linha => {

            pagina2.drawText(
                linha,
                {
                    x: xColuna3 + 7,
                    y: yAcoes,
                    size: 6.5,
                    font: fonte,
                    color: TEXT
                }
            )

            yAcoes -= 9
        })

        // ============================================
        // PAPEL DO GESTOR
        // ============================================

        let yGestor =
            yLinhaPDI - 13

        linhasGestor.forEach(linha => {

            pagina2.drawText(
                linha,
                {
                    x: xColuna4 + 7,
                    y: yGestor,
                    size: 6.5,
                    font: fonte,
                    color: TEXT
                }
            )

            yGestor -= 9
        })

        // Próxima linha
        yLinhaPDI -= alturaLinhaPDI
    })

    // ==================================================
    // PÁGINA 3
    // RECOMENDAÇÕES + GESTOR + PARECER FINAL
    // ==================================================

    const pagina3 = pdf.addPage([595.28, 841.89])

    const {
        width: width4,
        height: height4
    } = pagina3.getSize()


    // Fundo da página
    pagina3.drawRectangle({
        x: 0,
        y: 0,
        width: width4,
        height: height4,
        color: BACKGROUND
    })


    // =========================
    // CABEÇALHO
    // =========================

    pagina3.drawRectangle({
        x: 0,
        y: height4 - 72,
        width: width4,
        height: 72,
        color: WHITE
    })

    pagina3.drawText(
        'RELATÓRIO DE DESENVOLVIMENTO SOCR@T-S',
        {
            x: margem,
            y: height4 - 43,
            size: 13,
            font: fonteNegrito,
            color: NAVY
        }
    )

    pagina3.drawLine({
        start: {
            x: 0,
            y: height4 - 72
        },
        end: {
            x: width4,
            y: height4 - 72
        },
        thickness: 1.5,
        color: BLUE
    })


    // ==================================================
    // 10 - RECOMENDAÇÕES DE DESENVOLVIMENTO
    // ==================================================

    const yRecomendacoesTitulo =
        height4 - 105

    pagina3.drawText(
        '10',
        {
            x: margem,
            y: yRecomendacoesTitulo,
            size: 8,
            font: fonteNegrito,
            color: BLUE
        }
    )

    pagina3.drawText(
        'Recomendações de Desenvolvimento',
        {
            x: margem + 26,
            y: yRecomendacoesTitulo - 1,
            size: 12,
            font: fonteNegrito,
            color: NAVY
        }
    )

    // ==================================================
    // CARDS DAS RECOMENDAÇÕES
    // ==================================================

    const recomendacoes =
        dados.recomendacoesDesenvolvimento || []

    const cardsX = margem

    const cardsY =
        yRecomendacoesTitulo - 24

    const espacoColunas = 12

    const cardLargura =
        (width4 - margem * 2 - espacoColunas) / 2

    const cardAltura = 67

    const espacoLinhas = 8


    // Nome visual de cada tipo
    const nomeTipo: Record<string, string> = {
        livro: 'LIVRO',
        podcast: 'PODCAST',
        filme: 'FILME',
        acao_pratica: 'AÇÃO PRÁTICA',
        curso: 'CURSO',
        artigo: 'ARTIGO'
    }


    recomendacoes
        .slice(0, 12)
        .forEach((item, indice) => {

            const coluna =
                indice % 2

            const linha =
                Math.floor(indice / 2)

            const x =
                cardsX +
                coluna *
                (cardLargura + espacoColunas)

            const yTopo =
                cardsY -
                linha *
                (cardAltura + espacoLinhas)

            const y =
                yTopo - cardAltura


            // Fundo do card
            pagina3.drawRectangle({
                x,
                y,
                width: cardLargura,
                height: cardAltura,
                color: WHITE,
                borderColor: BORDER,
                borderWidth: 0.5
            })


            // Barra azul lateral
            pagina3.drawRectangle({
                x,
                y,
                width: 3,
                height: cardAltura,
                color: BLUE
            })


            // Tipo
            pagina3.drawText(
                nomeTipo[item.tipo] ||
                item.tipo.toUpperCase(),
                {
                    x: x + 11,
                    y: yTopo - 14,
                    size: 5.5,
                    font: fonteNegrito,
                    color: BLUE
                }
            )


            // Título
            const linhasTitulo =
                quebrarTexto(
                    item.titulo || 'Não informado',
                    fonteNegrito,
                    7.5,
                    cardLargura - 22
                ).slice(0, 2)

            let tituloY =
                yTopo - 27

            linhasTitulo.forEach(linhaTitulo => {

                pagina3.drawText(
                    linhaTitulo,
                    {
                        x: x + 11,
                        y: tituloY,
                        size: 7.5,
                        font: fonteNegrito,
                        color: NAVY
                    }
                )

                tituloY -= 9
            })


            // Autor / fonte
            const autorY =
                tituloY - 1

            const linhasAutor =
                quebrarTexto(
                    item.autorOuFonte ||
                    'Aplicação prática',
                    fonte,
                    5.5,
                    cardLargura - 22
                ).slice(0, 1)

            linhasAutor.forEach(linhaAutor => {

                pagina3.drawText(
                    linhaAutor,
                    {
                        x: x + 11,
                        y: autorY,
                        size: 5.5,
                        font: fonte,
                        color: TEXT
                    }
                )
            })


            // Motivo da recomendação
            const linhasMotivo =
                quebrarTexto(
                    item.motivoRecomendacao || '',
                    fonte,
                    5.7,
                    cardLargura - 22
                ).slice(0, 2)

            let motivoY =
                autorY - 11

            linhasMotivo.forEach(linhaMotivo => {

                pagina3.drawText(
                    linhaMotivo,
                    {
                        x: x + 11,
                        y: motivoY,
                        size: 5.7,
                        font: fonte,
                        color: TEXT
                    }
                )

                motivoY -= 7
            })
        })

    // ==================================================
    // 11 - RECOMENDAÇÕES AO GESTOR
    // ==================================================

    // posição final da grade de recomendações
    const fimCardsY =
        cardsY -
        6 * (cardAltura + espacoLinhas)

    const yGestorTitulo =
        fimCardsY - 12


    pagina3.drawText(
        '11',
        {
            x: margem,
            y: yGestorTitulo,
            size: 8,
            font: fonteNegrito,
            color: BLUE
        }
    )

    pagina3.drawText(
        'Recomendações ao Gestor',
        {
            x: margem + 26,
            y: yGestorTitulo - 1,
            size: 12,
            font: fonteNegrito,
            color: NAVY
        }
    )


    // Recomendações
    const recomendacoesGestor =
        (dados.recomendacoesGestor || [])
            .slice(0, 3)


    // Quebra cada recomendação em linhas
    const linhasGestor =
        recomendacoesGestor.map(item =>
            quebrarTexto(
                item,
                fonte,
                7,
                width4 - margem * 2 - 36
            )
        )


    // Calcula altura necessária da caixa
    const totalLinhasGestor =
        linhasGestor.reduce(
            (total, linhas) =>
                total + linhas.length,
            0
        )

    const alturaCaixaGestor =
        Math.max(
            55,
            totalLinhasGestor * 9 +
            recomendacoesGestor.length * 7 +
            20
        )


    const caixaGestorY =
        yGestorTitulo -
        18 -
        alturaCaixaGestor


    // Caixa
    pagina3.drawRectangle({
        x: margem,
        y: caixaGestorY,
        width: width4 - margem * 2,
        height: alturaCaixaGestor,
        color: WHITE,
        borderColor: BORDER,
        borderWidth: 0.5
    })


    // Conteúdo
    let gestorY =
        yGestorTitulo - 35


    linhasGestor.forEach(linhas => {

        // bullet
        pagina3.drawCircle({
            x: margem + 15,
            y: gestorY + 2,
            size: 2,
            color: BLUE
        })


        linhas.forEach(linha => {

            pagina3.drawText(
                linha,
                {
                    x: margem + 27,
                    y: gestorY,
                    size: 7,
                    font: fonte,
                    color: TEXT
                }
            )

            gestorY -= 9
        })


        gestorY -= 5
    })

    // ==========================================
    // 12 - PARECER FINAL
    // ==========================================

    // Espaço abaixo da caixa de Recomendações ao Gestor
    const yParecerTitulo =
        caixaGestorY - 28


    // Número da seção
    pagina3.drawText(
        '12',
        {
            x: margem,
            y: yParecerTitulo,
            size: 8,
            font: fonteNegrito,
            color: BLUE
        }
    )


    // Título
    pagina3.drawText(
        'Parecer Final',
        {
            x: margem + 27,
            y: yParecerTitulo,
            size: 12,
            font: fonteNegrito,
            color: NAVY
        }
    )


    // ==========================================
    // CAIXA DO PARECER FINAL
    // ==========================================

    const textoParecerFinal =
        dados.parecerFinal ||
        'Não informado'


    const linhasParecerFinal =
        quebrarTexto(
            textoParecerFinal,
            fonte,
            7,
            width4 - margem * 2 - 28
        )


    const alturaLinhaParecerFinal =
        9


    const alturaCaixaParecerFinal =
        Math.max(
            65,
            linhasParecerFinal.length *
            alturaLinhaParecerFinal +
            24
        )


    // Caixa começa abaixo do título
    const caixaParecerFinalY =
        yParecerTitulo -
        18 -
        alturaCaixaParecerFinal


    pagina3.drawRectangle({
        x: margem,
        y: caixaParecerFinalY,
        width: width4 - margem * 2,
        height: alturaCaixaParecerFinal,
        color: WHITE,
        borderColor: BORDER,
        borderWidth: 0.5
    })


    // Barra azul lateral
    pagina3.drawRectangle({
        x: margem,
        y: caixaParecerFinalY,
        width: 3,
        height: alturaCaixaParecerFinal,
        color: BLUE
    })


    // Texto do parecer
    let parecerY =
        caixaParecerFinalY +
        alturaCaixaParecerFinal -
        17


    linhasParecerFinal.forEach(
        linha => {

            pagina3.drawText(
                linha,
                {
                    x: margem + 12,
                    y: parecerY,
                    size: 7,
                    font: fonte,
                    color: TEXT
                }
            )

            parecerY -=
                alturaLinhaParecerFinal
        }
    )

    // =========================
    // SALVAR PDF
    // =========================

    const pdfBytes =
        await pdf.save()


    const arrayBuffer =
        pdfBytes.buffer.slice(
            pdfBytes.byteOffset,
            pdfBytes.byteOffset +
            pdfBytes.byteLength
        ) as ArrayBuffer


    return new File(
        [arrayBuffer],
        `relatorio-resumido-${dados.identificacao.participante}.pdf`,
        {
            type: 'application/pdf'
        }
    )

}