import fs from 'fs'
import path from 'path'


export function salvarArquivo(
    buffer: Buffer,
    nome: string,
    pasta: string
){

    const caminhoPasta =
        path.resolve(
            'uploads',
            pasta
        )


    if(!fs.existsSync(caminhoPasta)){
        fs.mkdirSync(
            caminhoPasta,
            {
                recursive:true
            }
        )
    }


    const caminhoArquivo =
        path.join(
            caminhoPasta,
            nome
        )


    fs.writeFileSync(
        caminhoArquivo,
        buffer
    )


    return caminhoArquivo

}