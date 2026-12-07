import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';

interface ItemMarcaPsiquica {
    cluster: string;
    valor: number;
    media?: number;
}

interface ItemEscala {
    escala: string;
    valor: number;
}

interface DadosCabecalhoLabel {
    candidato: string;
    idade: number | null;
    ocupacao: string | null;
    marcaPsiquica?: ItemMarcaPsiquica[];
    escalas?: ItemEscala[];
}

const LARGURA_A4 = 595.28;
const ALTURA_A4 = 841.89;
const MARGEM_X = 48;
const MARGEM_SUPERIOR = 54;
const MARGEM_INFERIOR = 56;
const LARGURA_UTIL = LARGURA_A4 - MARGEM_X * 2;

const NAVY = rgb(0 / 255, 28 / 255, 47 / 255);
const BLUE = rgb(0 / 255, 116 / 255, 255 / 255);
const ALERTA = rgb(217 / 255, 65 / 255, 65 / 255);
const FUNDO_CARD = rgb(248 / 255, 250 / 255, 253 / 255);
const FUNDO_BARRA = rgb(232 / 255, 237 / 255, 245 / 255);
const COR_TEXTO = rgb(24 / 255, 48 / 255, 66 / 255);
const COR_SUAVE = rgb(0.42, 0.45, 0.5);
const COR_LINHA = rgb(215 / 255, 222 / 255, 234 / 255);

function sanitizarWinAnsi(texto: string): string {
    return (texto || '')
        .replace(/[█▓▒░▉▊▋▌▍▎▏]/g, '#')
        .replace(/[–—]/g, '-')
        .replace(/[“”]/g, '"')
        .replace(/[‘’]/g, "'")
        .replace(/•/g, '-')
        .replace(/→/g, '->')
        .replace(/\t/g, '    ')
        .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
}

function limparMarkdownInline(texto: string): string {
    return texto
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/\*(.*?)\*/g, '$1')
        .replace(/`(.*?)`/g, '$1');
}

function quebrarLinhas(
    texto: string,
    fonte: PDFFont,
    tamanho: number,
    larguraMaxima: number
): string[] {
    const limpo = sanitizarWinAnsi(texto);
    if (!limpo.trim()) return [''];

    const palavras = limpo.split(' ');
    const linhas: string[] = [];
    let linhaAtual = '';

    for (const palavra of palavras) {
        const teste = linhaAtual ? `${linhaAtual} ${palavra}` : palavra;
        if (fonte.widthOfTextAtSize(teste, tamanho) <= larguraMaxima) {
            linhaAtual = teste;
        } else {
            if (linhaAtual) linhas.push(linhaAtual);
            linhaAtual = palavra;
        }
    }

    if (linhaAtual) linhas.push(linhaAtual);
    return linhas;
}

function desenharPainelGraficos(
    pagina: PDFPage,
    yTopo: number,
    marcaPsiquica: ItemMarcaPsiquica[],
    escalas: ItemEscala[],
    fonteRegular: PDFFont,
    fonteBold: PDFFont
): number {
    const alturaCard = 232;
    const espacoEntre = 12;
    const larguraRadar = 295;
    const larguraBigFive = LARGURA_UTIL - larguraRadar - espacoEntre;
    const yBase = yTopo - alturaCard;

    // ---------------------------------------------------------
    // CARD ESQUERDO: GRÁFICO DE RADAR (13 CLUSTERS)
    // ---------------------------------------------------------
    pagina.drawRectangle({
        x: MARGEM_X,
        y: yBase,
        width: larguraRadar,
        height: alturaCard,
        color: FUNDO_CARD,
        borderColor: COR_LINHA,
        borderWidth: 0.8
    });

    pagina.drawText(sanitizarWinAnsi('MARCA PSÍQUICA (13 CLUSTERS - ESCORE G)'), {
        x: MARGEM_X + 12,
        y: yTopo - 18,
        size: 8,
        font: fonteBold,
        color: NAVY
    });

    const cx = MARGEM_X + larguraRadar / 2;
    const cy = yBase + 114;
    const raio = 66;
    const total = marcaPsiquica.length;

    const pontoPolar = (indice: number, percentual: number) => {
        const angulo = Math.PI / 2 - (2 * Math.PI * indice) / total;
        const r = raio * (Math.min(100, Math.max(0, percentual)) / 100);
        return {
            x: cx + r * Math.cos(angulo),
            y: cy + r * Math.sin(angulo),
            cos: Math.cos(angulo),
            sin: Math.sin(angulo)
        };
    };

    // Anéis da grade (25, 50, 75, 100)
    for (const nivel of [25, 50, 75, 100]) {
        const ehMedia = nivel === 50;
        for (let i = 0; i < total; i++) {
            const p1 = pontoPolar(i, nivel);
            const p2 = pontoPolar((i + 1) % total, nivel);
            pagina.drawLine({
                start: { x: p1.x, y: p1.y },
                end: { x: p2.x, y: p2.y },
                thickness: ehMedia ? 1.1 : 0.4,
                color: ehMedia ? NAVY : COR_LINHA
            });
        }
    }

    // Eixos radiais + rótulos com nota
    for (let i = 0; i < total; i++) {
        const ponta = pontoPolar(i, 100);
        pagina.drawLine({
            start: { x: cx, y: cy },
            end: { x: ponta.x, y: ponta.y },
            thickness: 0.35,
            color: COR_LINHA
        });

        const item = marcaPsiquica[i];
        const rotulo = sanitizarWinAnsi(`${item.cluster} (${Math.round(item.valor)})`);
        const tamanhoFonte = 6.0;
        const larguraTxt = fonteRegular.widthOfTextAtSize(rotulo, tamanhoFonte);
        const posRotulo = pontoPolar(i, 114);

        let rx = posRotulo.x - larguraTxt / 2;
        if (posRotulo.cos > 0.25) {
            rx = posRotulo.x + 2;
        } else if (posRotulo.cos < -0.25) {
            rx = posRotulo.x - larguraTxt - 2;
        }

        const ry = posRotulo.y + (posRotulo.sin > 0.5 ? 2 : posRotulo.sin < -0.5 ? -5 : -2);

        pagina.drawText(rotulo, {
            x: rx,
            y: ry,
            size: tamanhoFonte,
            font: item.valor >= 70 || item.valor <= 30 ? fonteBold : fonteRegular,
            color: item.valor >= 70 ? BLUE : item.valor <= 30 ? ALERTA : COR_TEXTO
        });
    }

    // Polígono do candidato
    for (let i = 0; i < total; i++) {
        const p1 = pontoPolar(i, marcaPsiquica[i].valor);
        const p2 = pontoPolar((i + 1) % total, marcaPsiquica[(i + 1) % total].valor);
        pagina.drawLine({
            start: { x: p1.x, y: p1.y },
            end: { x: p2.x, y: p2.y },
            thickness: 1.8,
            color: BLUE
        });
        pagina.drawCircle({
            x: p1.x,
            y: p1.y,
            size: 2.2,
            color: BLUE
        });
    }

    // Legenda do radar
    pagina.drawLine({
        start: { x: MARGEM_X + 12, y: yBase + 12 },
        end: { x: MARGEM_X + 24, y: yBase + 12 },
        thickness: 1.8,
        color: BLUE
    });
    pagina.drawText('Candidato', {
        x: MARGEM_X + 28,
        y: yBase + 9.5,
        size: 6.5,
        font: fonteRegular,
        color: COR_TEXTO
    });

    pagina.drawLine({
        start: { x: MARGEM_X + 82, y: yBase + 12 },
        end: { x: MARGEM_X + 94, y: yBase + 12 },
        thickness: 1.1,
        color: NAVY
    });
    pagina.drawText(sanitizarWinAnsi('Média populacional (50)'), {
        x: MARGEM_X + 98,
        y: yBase + 9.5,
        size: 6.5,
        font: fonteRegular,
        color: COR_TEXTO
    });

    // ---------------------------------------------------------
    // CARD DIREITO: BARRAS HORIZONTAIS (BIG FIVE)
    // ---------------------------------------------------------
    const xBig = MARGEM_X + larguraRadar + espacoEntre;
    pagina.drawRectangle({
        x: xBig,
        y: yBase,
        width: larguraBigFive,
        height: alturaCard,
        color: FUNDO_CARD,
        borderColor: COR_LINHA,
        borderWidth: 0.8
    });

    pagina.drawText('PERFIL BIG FIVE (ESCORE G)', {
        x: xBig + 12,
        y: yTopo - 18,
        size: 8,
        font: fonteBold,
        color: NAVY
    });

    const barX = xBig + 12;
    const barLargura = larguraBigFive - 24;
    const barAltura = 10;
    let yItem = yTopo - 44;

    escalas.slice(0, 5).forEach((esc) => {
        const valor = Math.min(100, Math.max(0, Math.round(esc.valor)));
        const corBarra = valor < 30 ? ALERTA : BLUE;

        pagina.drawText(sanitizarWinAnsi(esc.escala), {
            x: barX,
            y: yItem,
            size: 7.5,
            font: fonteBold,
            color: COR_TEXTO
        });

        const txtVal = `${valor}`;
        const largVal = fonteBold.widthOfTextAtSize(txtVal, 7.5);
        pagina.drawText(txtVal, {
            x: barX + barLargura - largVal,
            y: yItem,
            size: 7.5,
            font: fonteBold,
            color: corBarra
        });

        // Trilha de fundo (0 a 100)
        const yBarra = yItem - 14;
        pagina.drawRectangle({
            x: barX,
            y: yBarra,
            width: barLargura,
            height: barAltura,
            color: FUNDO_BARRA
        });

        // Barra preenchida
        pagina.drawRectangle({
            x: barX,
            y: yBarra,
            width: Math.max(2, (barLargura * valor) / 100),
            height: barAltura,
            color: corBarra
        });

        // Linha de referência da média (50)
        pagina.drawLine({
            start: { x: barX + barLargura * 0.5, y: yBarra - 2 },
            end: { x: barX + barLargura * 0.5, y: yBarra + barAltura + 2 },
            thickness: 0.9,
            color: NAVY
        });

        yItem -= 35;
    });

    pagina.drawText(sanitizarWinAnsi('Marca vertical: média 50  |  Vermelho: < 30'), {
        x: xBig + 12,
        y: yBase + 9.5,
        size: 6.2,
        font: fonteRegular,
        color: COR_SUAVE
    });

    return yBase - 18;
}

export async function gerarLaudoLabelPdf(
    laudoMarkdown: string,
    cabecalho: DadosCabecalhoLabel
): Promise<File> {
    const pdf = await PDFDocument.create();
    const fonteRegular = await pdf.embedFont(StandardFonts.Helvetica);
    const fonteBold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const fonteMono = await pdf.embedFont(StandardFonts.Courier);

    let pagina: PDFPage = pdf.addPage([LARGURA_A4, ALTURA_A4]);
    let y = ALTURA_A4;

    const desenharCabecalhoInicial = () => {
        pagina.drawRectangle({
            x: 0,
            y: ALTURA_A4 - 92,
            width: LARGURA_A4,
            height: 92,
            color: NAVY
        });

        pagina.drawLine({
            start: { x: 0, y: ALTURA_A4 - 92 },
            end: { x: LARGURA_A4, y: ALTURA_A4 - 92 },
            thickness: 2,
            color: BLUE
        });

        pagina.drawText(sanitizarWinAnsi('RELATÓRIO DE AVALIAÇÃO PSICOMÉTRICA - L.A.B.E.L.'), {
            x: MARGEM_X,
            y: ALTURA_A4 - 38,
            size: 13.5,
            font: fonteBold,
            color: rgb(1, 1, 1)
        });

        pagina.drawText(sanitizarWinAnsi('PLATAFORMA RH  |  ANÁLISE COMPORTAMENTAL'), {
            x: MARGEM_X,
            y: ALTURA_A4 - 56,
            size: 9,
            font: fonteRegular,
            color: rgb(0.78, 0.85, 0.94)
        });

        const dataHoje = new Date().toLocaleDateString('pt-BR');
        const infoCandidato = sanitizarWinAnsi(
            `Participante: ${cabecalho.candidato}  |  Idade: ${cabecalho.idade ?? 'N/I'} anos  |  Emissão: ${dataHoje}`
        );

        pagina.drawText(infoCandidato, {
            x: MARGEM_X,
            y: ALTURA_A4 - 76,
            size: 9.5,
            font: fonteBold,
            color: rgb(1, 1, 1)
        });

        y = ALTURA_A4 - 110;
    };

    const garantirEspaco = (alturaNecessaria: number) => {
        if (y - alturaNecessaria < MARGEM_INFERIOR) {
            pagina = pdf.addPage([LARGURA_A4, ALTURA_A4]);
            y = ALTURA_A4 - MARGEM_SUPERIOR;
        }
    };

    desenharCabecalhoInicial();

    // Desenha os gráficos vetoriais na Página 1 se os dados foram enviados
    if (cabecalho.marcaPsiquica?.length && cabecalho.escalas?.length) {
        y = desenharPainelGraficos(
            pagina,
            y,
            cabecalho.marcaPsiquica,
            cabecalho.escalas,
            fonteRegular,
            fonteBold
        );
    }

    const linhasBrutas = laudoMarkdown.replace(/\r\n/g, '\n').split('\n');
    let dentroDeBlocoCodigo = false;

    for (const linhaOriginal of linhasBrutas) {
        const trimmed = linhaOriginal.trim();

        if (trimmed.startsWith('```')) {
            dentroDeBlocoCodigo = !dentroDeBlocoCodigo;
            y -= 4;
            continue;
        }

        if (dentroDeBlocoCodigo) {
            const linhasCodigo = quebrarLinhas(linhaOriginal, fonteMono, 8.5, LARGURA_UTIL - 16);
            for (const lc of linhasCodigo) {
                garantirEspaco(13);
                pagina.drawText(lc, {
                    x: MARGEM_X + 8,
                    y,
                    size: 8.5,
                    font: fonteMono,
                    color: NAVY
                });
                y -= 12.5;
            }
            continue;
        }

        if (!trimmed) {
            y -= 7;
            continue;
        }

        if (/^---+$/.test(trimmed)) {
            garantirEspaco(14);
            pagina.drawLine({
                start: { x: MARGEM_X, y: y - 2 },
                end: { x: LARGURA_A4 - MARGEM_X, y: y - 2 },
                thickness: 0.75,
                color: COR_LINHA
            });
            y -= 14;
            continue;
        }

        const matchTitulo = trimmed.match(/^(#{1,4})\s+(.*)$/);
        if (matchTitulo) {
            const nivel = matchTitulo[1].length;
            const textoTitulo = limparMarkdownInline(matchTitulo[2]);
            const tamanho = nivel === 1 ? 13 : nivel === 2 ? 11.5 : 10.5;
            const cor = nivel <= 2 ? NAVY : BLUE;

            y -= nivel <= 2 ? 8 : 5;
            const linhasTitulo = quebrarLinhas(textoTitulo, fonteBold, tamanho, LARGURA_UTIL);
            garantirEspaco(linhasTitulo.length * (tamanho + 4) + 6);

            for (const lt of linhasTitulo) {
                pagina.drawText(lt, {
                    x: MARGEM_X,
                    y,
                    size: tamanho,
                    font: fonteBold,
                    color: cor
                });
                y -= tamanho + 4;
            }
            y -= 2;
            continue;
        }

        const matchLista = trimmed.match(/^([-*]|\d+\.)\s+(.*)$/);
        if (matchLista) {
            const marcador = matchLista[1] === '-' || matchLista[1] === '*' ? '-' : matchLista[1];
            const textoItem = limparMarkdownInline(matchLista[2]);
            const linhasItem = quebrarLinhas(textoItem, fonteRegular, 9.8, LARGURA_UTIL - 18);

            for (let i = 0; i < linhasItem.length; i++) {
                garantirEspaco(14);
                if (i === 0) {
                    pagina.drawText(sanitizarWinAnsi(marcador), {
                        x: MARGEM_X + 4,
                        y,
                        size: 9.8,
                        font: fonteBold,
                        color: BLUE
                    });
                }
                pagina.drawText(linhasItem[i], {
                    x: MARGEM_X + 18,
                    y,
                    size: 9.8,
                    font: fonteRegular,
                    color: COR_TEXTO
                });
                y -= 14;
            }
            y -= 2;
            continue;
        }

        const textoParagrafo = limparMarkdownInline(trimmed);
        const ehNegritoTotal = trimmed.startsWith('**') && trimmed.endsWith('**');
        const fonteAtual = ehNegritoTotal ? fonteBold : fonteRegular;
        const linhasParagrafo = quebrarLinhas(textoParagrafo, fonteAtual, 10, LARGURA_UTIL);

        for (const lp of linhasParagrafo) {
            garantirEspaco(14.5);
            pagina.drawText(lp, {
                x: MARGEM_X,
                y,
                size: 10,
                font: fonteAtual,
                color: COR_TEXTO
            });
            y -= 14.5;
        }
        y -= 3;
    }

    const paginas = pdf.getPages();
    const totalPaginas = paginas.length;

    paginas.forEach((pag, idx) => {
        pag.drawLine({
            start: { x: MARGEM_X, y: 36 },
            end: { x: LARGURA_A4 - MARGEM_X, y: 36 },
            thickness: 0.5,
            color: COR_LINHA
        });

        pag.drawText(
            sanitizarWinAnsi('Documento confidencial - Gerado automaticamente pela Plataforma RH (L.A.B.E.L.)'),
            {
                x: MARGEM_X,
                y: 22,
                size: 8,
                font: fonteRegular,
                color: COR_SUAVE
            }
        );

        const textoPagina = sanitizarWinAnsi(`Página ${idx + 1} de ${totalPaginas}`);
        const larguraTexto = fonteRegular.widthOfTextAtSize(textoPagina, 8);
        pag.drawText(textoPagina, {
            x: LARGURA_A4 - MARGEM_X - larguraTexto,
            y: 22,
            size: 8,
            font: fonteRegular,
            color: COR_SUAVE
        });
    });

    const pdfBytes = await pdf.save();
    const arrayBuffer = pdfBytes.buffer.slice(
        pdfBytes.byteOffset,
        pdfBytes.byteOffset + pdfBytes.byteLength
    ) as ArrayBuffer;

    const nomeLimpo = sanitizarWinAnsi(cabecalho.candidato)
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .toLowerCase();

    return new File(
        [arrayBuffer],
        `laudo-label-${nomeLimpo || 'candidato'}.pdf`,
        { type: 'application/pdf' }
    );
}