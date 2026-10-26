import { Router } from 'express';
import { registrarUsuario, autenticarUsuario } from '../services/authService';

const router = Router();

router.post('/register', async (req, res) => {
    try {
        const { nome, email, senha } = req.body;
        const novoUsuario = await registrarUsuario(nome, email, senha);
        res.status(201).json(novoUsuario);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao registrar usuário' });
    }
});

router.post('/login', async (req, res) => {
    try {
        const { email, senha } = req.body;
        const resultado = await autenticarUsuario(email, senha);
        
        if (!resultado) {
            return res.status(401).json({ error: 'Credenciais inválidas' });
        }
        
        res.json(resultado);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao autenticar' });
    }
});

export default router;