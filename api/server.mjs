/**
 * API HTTP do banco `projeto_fust` (Controle FUST).
 *
 * Serviço do docker-compose (rede interna `db`, porta 3000 publicada).
 * Autenticação por TOKEN fixo (header `x-api-token`, do .env — mesmo
 * padrão das credenciais do banco). SQL sempre PARAMETRIZADO (mysql2
 * placeholders) — nunca concatenação de entrada.
 *
 * Rotas:
 * - GET  /health    (sem auth) — liveness para o compose/monitoring;
 * - GET  /chamados  — lista os chamados com o cadastro INEP (JOIN);
 * - POST /chamados  — upsert por numero_chamado_vivo (INSERT IGNORE no
 *   cadastro inep quando completo; ON DUPLICATE KEY UPDATE nos chamados).
 *
 * Validação: entrada validada manualmente (tipos/comprimentos) + domínio
 * de status lido da PRÓPRIA tabela `status_chamado` (fonte única).
 */
import express from 'express';
import mysql from 'mysql2/promise';

const PORT = Number(process.env.API_PORT ?? 3000);
if (!Number.isFinite(PORT)) {
  console.error('[api] API_PORT inválida:', process.env.API_PORT);
  process.exit(1);
}
const TOKEN = process.env.API_TOKEN ?? '';
const TOKEN_HASH = crypto.createHash('sha256').update(TOKEN).digest();
const MYSQL_HOST = process.env.MYSQL_HOST ?? 'db';
const MYSQL_USER = process.env.MYSQL_USER ?? 'projeto_fust';
const MYSQL_PASSWORD = process.env.MYSQL_PASSWORD ?? '';
const MYSQL_DATABASE = process.env.MYSQL_DATABASE ?? 'projeto_fust';

if (!TOKEN) {
  console.error('[api] API_TOKEN ausente no ambiente — recuse todas as requisições.');
}

const pool = mysql.createPool({
  host: MYSQL_HOST,
  user: MYSQL_USER,
  password: MYSQL_PASSWORD,
  database: MYSQL_DATABASE,
  waitForConnections: true,
  connectionLimit: 8,
  charset: 'utf8mb4',
  // MySQL 8 (caching_sha2_password) exige a chave RSA do servidor em conexão
  // sem TLS. A comunicação fica DENTRO da rede interna do compose (container
  // ↔ container) — sem tráfego externo; sem esta opção toda query falha.
  allowPublicKeyRetrieval: true,
});

const app = express();
app.use(express.json({ limit: '1mb' }));

function autenticado(req) {
  return Boolean(TOKEN) && req.get('x-api-token') === TOKEN;
}

function texto(valor, max = 2_000_000) {
  if (valor === null || valor === undefined) return null;
  if (typeof valor !== 'string') return null;
  const limpo = valor.trim();
  return limpo ? limpo.slice(0, max) : null;
}

/** Status válido = os códigos DA TABELA status_chamado (fonte única). */
async function statusValido(codigo) {
  const [linhas] = await pool.query('SELECT codigo FROM status_chamado');
  const codigos = new Set(linhas.map((linha) => linha.codigo));
  return codigos.has(codigo) ? codigo : null;
}

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/chamados', limitar(60), async (req, res) => {
  if (!autenticado(req)) return res.status(401).json({ error: 'Token inválido ou ausente.' });
  try {
    const [linhas] = await pool.query(
      `SELECT
         c.numero_chamado_vivo   AS numeroChamadoVivo,
         c.data_vivo             AS dataVivo,
         c.status_codigo         AS statusCodigo,
         c.descricao_problema    AS descricaoProblema,
         c.observacao            AS observacao,
         i.inep                  AS inep,
         i.nome_escola           AS nomeEscola,
         i.uf                    AS uf,
         i.municipio             AS municipio,
         c.created_at            AS createdAt,
         c.updated_at            AS updatedAt
       FROM chamados c
       LEFT JOIN inep i ON i.id = c.id_inep
       ORDER BY c.created_at DESC, c.id DESC`,
    );
    return res.json({ chamados: linhas });
  } catch (error) {
    console.error('[api] GET /chamados:', error.message);
    return res.status(503).json({ error: 'Banco indisponível.' });
  }
});

app.post('/chamados', limitar(10), async (req, res) => {
  if (!autenticado(req)) return res.status(401).json({ error: 'Token inválido ou ausente.' });
  const corpo = req.body ?? {};
  const numero = texto(corpo.numeroChamadoVivo, 50);
  if (!numero) return res.status(400).json({ error: 'numeroChamadoVivo é obrigatório.' });

  const inep = texto(corpo.inep, 8);
  const escola = texto(corpo.escola, 255);
  const uf = texto(corpo.uf, 2);
  const municipio = texto(corpo.municipio, 150);
  const dataVivo = texto(corpo.dataVivo, 10);
  if (dataVivo !== null && !/^\d{4}-\d{2}-\d{2}$/.test(dataVivo)) {
    return res.status(400).json({ error: 'dataVivo deve ser yyyy-mm-dd.' });
  }
  const descricao = texto(corpo.descricaoProblema);

  try {
    let statusCodigo = texto(corpo.statusCodigo, 40) ?? 'PENDENTE AGENDAMENTO';
    const validado = await statusValido(statusCodigo);
    if (!validado) return res.status(400).json({ error: `statusCodigo inválido: ${statusCodigo}` });
    statusCodigo = validado;

    if (inep && escola && uf && municipio) {
      // Cadastro oficial: INSERT IGNORE — um INEP existente NUNCA é alterado.
      await pool.query(
        `INSERT IGNORE INTO inep (inep, nome_escola, uf, municipio, endereco)
         VALUES (?, ?, ?, ?, '')`,
        [inep, escola, uf, municipio],
      );
    }
    if (!inep) {
      return res.status(400).json({ error: 'inep é obrigatório (FK id_inep NOT NULL).' });
    }

    await pool.query(
      `INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
       VALUES ((SELECT id FROM inep WHERE inep = ?), ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         data_vivo = VALUES(data_vivo),
         status_codigo = VALUES(status_codigo),
         descricao_problema = VALUES(descricao_problema)`,
      [inep, numero, dataVivo, statusCodigo, descricao],
    );
    return res.json({ ok: true, numero, statusCodigo });
  } catch (error) {
    console.error('[api] POST /chamados:', error.message);
    // INEP fora do cadastro (FK) ou dados inválidos: recusa só ESTA gravação.
    return res.status(409).json({ error: `Gravação recusada: ${error.message}` });
  }
});

app.use((_req, res) => res.status(404).json({ error: 'Rota inexistente.' }));

app.listen(PORT, () => {
  console.log(`[api] projeto_fust API na porta ${PORT} (GET/POST /chamados, token obrigatório).`);
});
