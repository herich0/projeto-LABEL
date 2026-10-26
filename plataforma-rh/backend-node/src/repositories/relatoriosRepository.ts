import { pool } from '../database/postgres.js'


export async function criarRelatorio(data: {

    id: string
    nome: string
    arquivoOriginal: string
    arquivoResumo?: string
    dadosJson: object
    status: string

}) {


    const resultado =
        await pool.query(

            `
            INSERT INTO relatorios
            (
                id,
                nome,
                arquivo_original,
                arquivo_resumo,
                dados_json,
                status
            )

            VALUES
            (
                $1,
                $2,
                $3,
                $4,
                $5,
                $6
            )

            RETURNING *
            `,

            [

                data.id,
                data.nome,
                data.arquivoOriginal,
                data.arquivoResumo ?? null,
                data.dadosJson,
                data.status

            ]

        )


    return resultado.rows[0]

}

export async function listarRelatorios() {

    const resultado =
        await pool.query(
            `
            SELECT *
            FROM relatorios
            ORDER BY criado_em DESC
            `
        )

    return resultado.rows
}

export async function excluirRelatorio(id: string) {

    const resultado =
        await pool.query(
            `
            DELETE FROM relatorios
            WHERE id = $1
            RETURNING *
            `,
            [id]
        )

    return resultado.rows[0]
}

export async function atualizarArquivoResumo(
    id: string,
    arquivoResumo: string
) {

    const resultado =
        await pool.query(
            `
            UPDATE relatorios
            SET
                arquivo_resumo = $1,
                status = 'concluido'
            WHERE id = $2
            RETURNING *
            `,
            [
                arquivoResumo,
                id
            ]
        )

    return resultado.rows[0]

}