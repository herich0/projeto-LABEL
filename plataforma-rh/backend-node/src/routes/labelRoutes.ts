import { Router } from 'express';
import multer from 'multer';
import { executarExtracaoLabel } from '../services/labelService.js';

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

export default router;