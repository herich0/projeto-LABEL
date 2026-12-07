import { exec } from 'child_process';
import util from 'util';
import mysql from 'mysql2/promise';

const execPromise = util.promisify(exec);

const MODELOS_GEMINI = [
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
    'gemini-2.0-flash'
];

export const executarExtracaoLabel = async () => {
    try {
        console.log('Iniciando extração via Python...');
        const comando = `cd ../motor-label && ./venv/bin/python extractor.py`;
        const { stdout, stderr } = await execPromise(comando);

        if (stderr) console.warn('Aviso no Python:', stderr);
        console.log('Saída do Python:', stdout);

        const conexao = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: 'root',
            database: 'label_db',
            port: 3306
        });

        const [linhas]: any = await conexao.execute('SELECT * FROM resultados_label');
        await conexao.end();

        if (linhas.length > 0) {
            return linhas[linhas.length - 1];
        } else {
            throw new Error('Nenhum dado encontrado no banco após a extração.');
        }
    } catch (error) {
        console.error('Erro na ponte Node -> Python:', error);
        throw error;
    }
};

export const gerarLaudoClaudeLabel = async (prompt: string, nomeArquivo?: string): Promise<string> => {
    const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();

    if (anthropicKey) {
        const resposta = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': anthropicKey,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: 'claude-3-5-sonnet-20241022',
                max_tokens: 4096,
                temperature: 0.3,
                messages: [
                    {
                        role: 'user',
                        content: prompt
                    }
                ]
            })
        });

        if (!resposta.ok) {
            const erroTexto = await resposta.text();
            throw new Error(`Erro na API da Anthropic (${resposta.status}): ${erroTexto}`);
        }

        const json: any = await resposta.json();
        return json?.content?.[0]?.text || 'Resposta vazia retornada pelo Claude.';
    }

    const geminiKey = process.env.GEMINI_API_KEY?.trim();

    if (geminiKey) {
        const modelo = 'gemini-3.5-flash-lite';

        for (let tentativa = 1; tentativa <= 2; tentativa++) {
            const resposta = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-goog-api-key': geminiKey,
                    'Api-Revision': '2026-05-20'
                },
                signal: AbortSignal.timeout(45000),
                body: JSON.stringify({
                    model: modelo,
                    input: prompt
                })
            });

            if (resposta.ok) {
                const json: any = await resposta.json();
                const stepSaida = json?.steps?.find((s: any) => s.type === 'model_output');
                const texto = stepSaida?.content
                    ?.filter((c: any) => c.type === 'text')
                    ?.map((c: any) => c.text)
                    ?.join('\n');

                if (!texto) {
                    throw new Error(`Resposta sem texto retornada pela Interactions API: ${JSON.stringify(json)}`);
                }

                console.log(`Laudo gerado com sucesso via ${modelo} (Interactions API).`);
                return texto;
            }

            const erroTexto = await resposta.text();
            if (resposta.status === 503 && tentativa === 1) {
                console.warn(`${modelo} ocupado (503). Tentando novamente em 2s...`);
                await new Promise(resolve => setTimeout(resolve, 2000));
                continue;
            }

            throw new Error(`Erro na Interactions API (${resposta.status}): ${erroTexto}`);
        }
    }

    throw new Error(`Nenhuma chave de IA configurada (ANTHROPIC_API_KEY ou GEMINI_API_KEY) para processar ${nomeArquivo || 'o arquivo'}.`);
};