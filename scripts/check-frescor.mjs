// check-frescor.mjs — onda 6: cenario legal vencido falha aqui mesmo
// sem push. atualizado_em >180 dias = re-revisar LGPD/dosimetria.
import { readFileSync } from 'node:fs';
let falhas = 0;
for (const nome of ['bucket', 'ex-funcionario', 'ransomware']) {
  const dados = JSON.parse(readFileSync(`src/data/scenarios/${nome}.json`, 'utf8'));
  const idade = Math.floor((Date.now() - Date.parse(dados.atualizado_em)) / 86400000);
  console.log(`${nome}: atualizado_em=${dados.atualizado_em} idade=${idade}d (limite 180d)`);
  if (!(idade >= 0 && idade <= 180)) falhas += 1;
}
if (falhas) { console.error('FRESCOR VENCIDO: re-revisar cenarios.'); process.exit(1); }
console.log('OK: cenarios dentro da validade de revisao.');
