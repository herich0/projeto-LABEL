import { exec } from 'child_process';
import util from 'util';
import mysql from 'mysql2/promise';

const execPromise = util.promisify(exec);

export const executarExtracaoLabel = async () => {
    try {
        console.log('Iniciando extração OCR via Python...');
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