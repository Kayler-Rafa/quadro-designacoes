/**
 * conflitos.js
 * Verificador de designações: dado o nome de alguém numa designação mecânica
 * (indicador, volante, áudio), descobre se essa pessoa já tem outra designação
 * na mesma data — na RVM, na RFS (presidente/orador) ou na Leitura de A Sentinela.
 *
 * Só serve à visão de admin (aba Designações); o quadro público não usa isso.
 */

// ── Comparação de nomes ──────────────────────────────────────────────────────
// Os nomes vêm de planilhas diferentes e raramente batem letra por letra
// ("Magno" × "Magno Miranda", "Kleyton" × "Kleiton Felix Silva", "Allisson" ×
// "Alisson Pinho"), então comparamos por tokens normalizados.

function tokens(nome) {
  return String(nome || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')   // tira acentos
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')                         // "(pai)"
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map(t => t
      .replace(/y/g, 'i')
      .replace(/z/g, 's')
      .replace(/ph/g, 'f')
      .replace(/(.)\1+/g, '$1'));                     // consoantes/vogais dobradas
}

// Todos os tokens do nome mais curto precisam aparecer no mais longo.
function mesmaPessoa(a, b) {
  const ta = tokens(a), tb = tokens(b);
  if (!ta.length || !tb.length) return false;
  const [curto, longo] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
  return curto.every(t => longo.includes(t));
}

// ── Designações de uma data em cada fonte ────────────────────────────────────

function limparTitulo(t) {
  return String(t || '').replace(/\(.*?\)/g, '').replace(/^\d+\.\s*/, '').replace(/\s+/g, ' ').trim();
}

function partesRVM(semana) {
  if (!semana) return [];
  const out = [];
  const add = (nome, papel) => { if (nome && nome.trim()) out.push({ nome: nome.trim(), fonte: 'RVM', papel }); };

  add(semana.presidente,    'Presidente');
  add(semana.ajudante,      'Ajudante');
  add(semana.oracaoInicial, 'Oração inicial');
  add(semana.oracaoFinal,   'Oração final');

  for (const bloco of [...(semana.tesouros || []), ...(semana.escola || [])]) {
    for (const sala of [bloco.salaA, bloco.salaB]) {
      String(sala || '').split(/\s*\/\s*/).forEach(n => add(n, limparTitulo(bloco.titulo)));
    }
  }
  for (const v of semana.vida || []) {
    if (v.tipo === 'ebc') {
      add(v.dirigente, 'Dirigente do EBC');
      add(v.leitor,    'Leitor do EBC');
    } else if (v.tipo === 'regular') {
      add(v.pessoa, limparTitulo(v.titulo));
    }
  }
  return out;
}

function partesRFS(reuniao) {
  if (!reuniao) return [];
  const out = [];
  if (reuniao.presidente) out.push({ nome: reuniao.presidente, fonte: 'RFS', papel: 'Presidente' });
  // Orador de fora da congregação não conta: só quem é de Candeias.
  if (reuniao.orador && /candeias/i.test(reuniao.congregacao || '')) {
    out.push({ nome: reuniao.orador, fonte: 'RFS', papel: 'Orador' });
  }
  return out;
}

function partesLeitura(entrada) {
  if (!entrada || !entrada.leitura) return [];
  return [{ nome: entrada.leitura, fonte: 'Leitura', papel: 'Leitor de A Sentinela' }];
}

/**
 * Monta o índice { data → [{nome, fonte, papel}] } a partir das fontes.
 */
function indexarPorData(datas, { rvm = [], rfs = [], leitura = [] }) {
  const idx = {};
  for (const date of datas) {
    idx[date] = [
      ...partesRVM(rvm.find(s => s.date === date)),
      ...partesRFS(rfs.find(r => r.date === date)),
      ...partesLeitura(leitura.find(l => l.date === date)),
    ];
  }
  return idx;
}

// Designações de `nome` em `date` segundo o índice → ["RVM — Presidente", ...]
function conflitosDe(nome, date, idx) {
  if (!nome) return [];
  return (idx[date] || [])
    .filter(p => mesmaPessoa(nome, p.nome))
    .map(p => `${p.fonte} — ${p.papel}`);
}

const ROLES = ['indicador_externo', 'indicador_interno', 'volante1', 'volante2', 'audio'];

/**
 * Para cada designação mecânica, os conflitos de cada função:
 * { '2026-12-20': { volante1: ['Leitura — Leitor de A Sentinela'] } }
 */
function conflitosDoMes(assignments, fontes) {
  const idx = indexarPorData(assignments.map(a => a.date), fontes);
  const out = {};
  for (const a of assignments) {
    for (const role of ROLES) {
      const c = conflitosDe(a[role], a.date, idx);
      if (c.length) (out[a.date] ||= {})[role] = c;
    }
  }
  return out;
}

module.exports = { mesmaPessoa, indexarPorData, conflitosDe, conflitosDoMes };
