import { GoogleGenerativeAI } from '@google/generative-ai'
import dotenv from 'dotenv'
import type { RelatorioIA } from '../../../shared/relatorioIA.js'


dotenv.config()


const apiKey =
  process.env.GEMINI_API_KEY


if (!apiKey) {
  throw new Error(
    'GEMINI_API_KEY não encontrada'
  )
}


const genAI =
  new GoogleGenerativeAI(apiKey)


const model =
  genAI.getGenerativeModel({
    model:
      process.env.GEMINI_MODEL ||
      'gemini-3.5-flash-lite'
  })


export async function analisarPdf(
  arquivo: Express.Multer.File
): Promise<RelatorioIA> {


  const pdfBase64 =
    arquivo.buffer.toString('base64')


  const resultado =
    await model.generateContent([

      {
        inlineData: {

          mimeType:
            'application/pdf',

          data:
            pdfBase64

        }

      },

      {
        text:
          `
Analise cuidadosamente o relatório SOCR@T-S anexado.

Você deve atuar como um especialista em avaliação comportamental e desenvolvimento profissional.

Leia TODO o arquivo PDF antes de responder.

O objetivo é gerar dados estruturados para um relatório de desenvolvimento profissional baseado exclusivamente nas informações presentes no documento original.

REGRAS IMPORTANTES:

1. Utilize somente informações encontradas no PDF para:
- identificação;
- resultados;
- escores;
- classificações;
- parecer técnico;
- interpretação comportamental;
- potencialidades;
- oportunidades de desenvolvimento.

2. Não invente:
- resultados;
- notas;
- escores G;
- classificações;
- datas;
- informações pessoais;
- fatos sobre o participante.

3. Quando uma informação objetiva não estiver disponível no PDF, utilize:
"Não informado"

4. Preserve a nomenclatura original utilizada pelo SOCR@T-S.

5. Leia obrigatoriamente:
- identificação do participante;
- apresentação do relatório;
- indicadores de qualidade e confiabilidade;
- parecer técnico;
- tabelas de resultados;
- gráficos;
- escalas;
- cotação do perfil;
- sínteses e interpretações existentes no relatório.

6. Para qualidade e confiabilidade:

Extraia apenas:
- resultado bruto;
- escore G;
- parecer técnico.

Não calcule valores.
Não inclua média da norma.
Não inclua desvio-padrão da norma.

7. Para cotacaoPerfil:

Extraia TODOS os traços/competências apresentados na tabela ou gráfico de cotação.

Cada item deve conter:

- cluster;
- resultado bruto;
- escore G;
- classificação;
- palavras-chave.

A classificação deve utilizar somente:

"ponto forte"

"na norma"

"habilidade a ser desenvolvida"

Não inclua:
- média da norma;
- desvio-padrão da norma;
- padrão desejado.

O padrão desejado será aplicado posteriormente pelo sistema.

Os nomes dos clusters devem ser copiados EXATAMENTE como aparecem
na tabela de cotação do relatório SOCR@T-S.

NÃO:
- renomeie clusters;
- resuma nomes;
- agrupe competências;
- crie sinônimos;
- interprete o nome do cluster;
- substitua o cluster por uma descrição comportamental.

Devem ser retornados exatamente os 17 clusters presentes
na cotação original, preservando sua nomenclatura.

8. Não transforme pontuações baixas automaticamente em características negativas.

Interprete cada competência considerando o significado específico apresentado pelo SOCR@T-S.

9. Gere uma única "sinteseExecutiva" consolidada.

A síntese executiva deve integrar, em um único texto coeso e sem subdivisões:

- a leitura da cotação do perfil comportamental;
- as principais potencialidades identificadas;
- as principais oportunidades de desenvolvimento;
- a leitura integrada do perfil.

O texto não deve simplesmente repetir ou concatenar análises separadas.

Construa uma interpretação integrada, fluida e objetiva, relacionando os resultados entre si.

Evite repetições de competências, resultados ou conclusões.

A síntese deve permitir que o leitor compreenda, em uma única leitura:

- como se caracteriza o perfil comportamental apresentado;
- quais são suas principais potencialidades;
- quais aspectos apresentam maior oportunidade de desenvolvimento;
- como esses elementos se relacionam no contexto de desenvolvimento profissional.

Utilize exclusivamente evidências sustentadas pelos resultados do relatório SOCR@T-S.

Não faça avaliação de seleção, contratação ou adequação a cargos.

10. AnaliseIntegrada:

Retorne somente:

- potencialidades;
- oportunidadesDesenvolvimento;
- prioridadesDesenvolvimento.

Não retorne "leituraIntegrada".

11. Plano de desenvolvimento:

Elabore um Plano de Desenvolvimento Individual (PDI) com base nas
prioridades de desenvolvimento identificadas na análise integrada.

Retorne exatamente 3 prioridades de desenvolvimento.

Para cada prioridade, apresente:

- competencia;
- objetivo;
- acoesSugeridas;
- papelGestor.

Regras:

- cada prioridade deve estar diretamente sustentada pelos resultados do SOCR@T-S;
- o objetivo deve ser curto, específico e voltado ao desenvolvimento profissional;
- retorne no máximo 2 ações sugeridas por prioridade;
- as ações devem ser práticas, objetivas e aplicáveis ao cotidiano profissional;
- o papelGestor deve indicar de forma breve como a liderança pode apoiar e acompanhar o desenvolvimento;
- evite repetir o mesmo conteúdo apresentado em prioridadesDesenvolvimento;
- não crie prazos, metas numéricas ou fatos que não estejam sustentados pelo relatório;
- não faça avaliação de adequação a cargo ou função.

12. Recomendações de desenvolvimento:

As recomendações devem estar diretamente relacionadas às competências e oportunidades de desenvolvimento identificadas no relatório.

Retorne obrigatoriamente EXATAMENTE 12 recomendações, distribuídas da seguinte forma:

- exatamente 3 recomendações do tipo "livro";
- exatamente 3 recomendações do tipo "podcast";
- exatamente 3 recomendações do tipo "filme";
- exatamente 1 recomendação do tipo "acao_pratica";
- exatamente 1 recomendação do tipo "curso";
- exatamente 1 recomendação do tipo "artigo".

Todos os 6 tipos são obrigatórios.

Nenhum dos tipos pode ser omitido.

Não retorne quantidade superior ou inferior à definida acima.

Regras:

Livro:
- utilizar somente livros reais e reconhecidos;
- informar título verdadeiro;
- informar autor verdadeiro;
- relacionar cada livro às competências ou oportunidades de desenvolvimento identificadas.

Podcast:
- utilizar somente podcasts reais e existentes;
- informar título/nome verdadeiro;
- informar fonte verdadeira;
- relacionar cada podcast às competências ou oportunidades de desenvolvimento identificadas.

Filme:
- utilizar somente filmes reais;
- informar título verdadeiro;
- informar fonte, estúdio ou referência real quando aplicável;
- relacionar cada filme às competências ou oportunidades de desenvolvimento identificadas.

Curso:
- utilizar somente cursos, plataformas ou instituições reais;
- informar o nome verdadeiro do curso, plataforma ou instituição;
- relacionar o curso às competências ou oportunidades de desenvolvimento identificadas.

Artigo:
- utilizar somente artigos, pesquisas ou publicações reais;
- informar título e fonte verdadeiros;
- relacionar o artigo às competências ou oportunidades de desenvolvimento identificadas.

Ação prática:
- criar uma ação aplicável no cotidiano profissional;
- deve estar diretamente relacionada às competências ou oportunidades de desenvolvimento identificadas;
- não necessita de fonte externa.

Nunca invente livros, podcasts, filmes, cursos ou artigos.

Caso não tenha segurança sobre uma referência externa, substitua por outra referência real equivalente.

Evite recomendações genéricas ou sem relação clara com o perfil analisado.

13. Recomendações ao gestor:

Retorne obrigatoriamente exatamente 3 recomendações ao gestor.

As 3 recomendações devem contemplar, de forma objetiva e sem repetição:

- formas de acompanhamento do desenvolvimento;
- estilo de feedback mais adequado;
- pontos de atenção e formas de apoiar o desenvolvimento profissional.

As recomendações devem estar diretamente relacionadas ao perfil e às oportunidades de desenvolvimento identificadas no relatório.

Não retorne quantidade superior ou inferior a 3 recomendações.

14. O relatório possui finalidade exclusivamente de desenvolvimento profissional.

Não faça avaliação de seleção, contratação ou adequação a cargos.

Não utilize expressões como:

- recomendado para o cargo;
- não recomendado;
- apto;
- inapto;
- ideal para a função;
- adequado para a posição;
- não indicado para cargo.

15. O parecer final deve ser exclusivamente descritivo, abordando:

- principais potencialidades;
- oportunidades de desenvolvimento;
- direcionamentos de crescimento profissional.

16. Retorne APENAS JSON válido.

Não utilize markdown.
Não escreva explicações antes ou depois do JSON.

O JSON deve respeitar exatamente esta estrutura:

{
  "identificacao": {
    "participante": "",
    "dataAplicacao": ""
  },

  "apresentacao": "",

  "qualidadeConfiabilidade": {
    "coerencia": {
      "resultadoBruto": 0,
      "escoreG": 0
    },

    "fidelidadeIntrapessoal": {
      "resultadoBruto": 0,
      "escoreG": 0
    },

    "mediaRespostas": {
      "resultadoBruto": 0,
      "escoreG": 0
    },

    "convergencia": {
      "resultadoBruto": 0,
      "escoreG": 0
    },

    "varianciaRespostas": {
      "resultadoBruto": 0,
      "escoreG": 0
    },

    "viesSelecao": {
      "probabilidade": 0
    },

    "parecerTecnico": ""
  },

  "cotacaoPerfil": {
    "itens": [
      {
        "cluster": "",
        "resultadoBruto": 0,
        "escoreG": 0,
        "classificacao": "",
        "palavrasChave": []
      }
    ]
  },

  "sinteseExecutiva": "",

  "analiseIntegrada": {
    "potencialidades": [],
    "oportunidadesDesenvolvimento": [],
    "prioridadesDesenvolvimento": []
  },

  "planoDesenvolvimento": [
    {
      "competencia": "",
      "objetivo": "",
      "acoesSugeridas": [],
      "papelGestor": ""
    }
  ],

  "recomendacoesDesenvolvimento": [
    {
      "tipo": "",
      "titulo": "",
      "autorOuFonte": "",
      "motivoRecomendacao": ""
    }
  ],

  "recomendacoesGestor": [],

  "parecerFinal": ""
}
`
      }

    ])


  const texto =
    resultado.response.text()


  const jsonLimpo =
    texto
      .replace('```json', '')
      .replace('```', '')
      .trim()


  let relatorio

  try {

    relatorio = JSON.parse(jsonLimpo)

  } catch (erro) {

    console.error("ERRO AO CONVERTER JSON DO GEMINI")
    console.error(jsonLimpo)

    throw new Error(
      "O Gemini retornou um JSON inválido. Verifique o retorno acima."
    )
  }


  return relatorio as RelatorioIA

}