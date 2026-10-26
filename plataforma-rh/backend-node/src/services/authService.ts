import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../database/postgres';

const JWT_SECRET = process.env.JWT_SECRET || 'segredo_super_seguro_temporario';

export const registrarUsuario = async (nome: string, email: string, senhaPlana: string) => {
    const hash = await bcrypt.hash(senhaPlana, 10);
    const query = 'INSERT INTO usuarios (nome, email, senha_hash) VALUES ($1, $2, $3) RETURNING id, nome, email';
    const { rows } = await pool.query(query, [nome, email, hash]);
    return rows[0];
};

export const autenticarUsuario = async (email: string, senhaPlana: string) => {
    const query = 'SELECT * FROM usuarios WHERE email = $1';
    const { rows } = await pool.query(query, [email]);
    
    if (rows.length === 0) return null;
    
    const usuario = rows[0];
    const senhaValida = await bcrypt.compare(senhaPlana, usuario.senha_hash);
    
    if (!senhaValida) return null;
    
    const token = jwt.sign({ id: usuario.id, email: usuario.email }, JWT_SECRET, { expiresIn: '8h' });
    return { usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email }, token };
};