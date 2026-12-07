import { Router } from 'express';
import multer from 'multer';
import { executarExtracaoLabel, gerarLaudoClaudeLabel } from '../services/labelService.js';

const router = Router();

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, '../motor-label/entrada/');
    },
    filename: (req, file, cb) => {
        cb(null, file.originalname);
    }
});

const upload = multer({ storage });

router.post('/processar', upload.array('arquivos'), async (req, res) => {
    try {
        const dadosExtraidos = await executarExtracaoLabel();
        res.json({ sucesso: true, dados: dadosExtraidos });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/gerar-laudo', async (req, res) => {
    try {
        const { prompt, nome_arquivo } = req.body;
        if (!prompt || typeof prompt !== 'string') {
            return res.status(400).json({ error: 'Prompt ausente ou inválido.' });
        }

        const laudo = await gerarLaudoClaudeLabel(prompt, nome_arquivo);
        res.json({ sucesso: true, laudo });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

export default router;