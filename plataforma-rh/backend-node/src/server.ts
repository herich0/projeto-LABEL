import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import avaliacaoRoutes from './routes/avaliacaoRoutes.js'
import authRoutes from './routes/authRoutes.js'
import labelRoutes from './routes/labelRoutes.js'

dotenv.config()

const app = express()

app.use(cors())
app.use(express.json())

app.use(
    '/uploads',
    express.static('uploads')
)

app.use('/avaliacoes', avaliacaoRoutes)
app.use('/auth', authRoutes)
app.use('/label', labelRoutes)

app.get('/', (req, res) => {
    res.send('Servidor Socrates funcionando!')
})

const PORT = 3000

app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`)
})