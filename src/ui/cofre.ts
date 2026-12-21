/* global BufferSource, CryptoKey, IDBDatabase, IDBObjectStore, IDBRequest, IDBTransactionMode, IDBValidKey */
// Cofre local (ESP-13/LGPD): cifra em repouso do estado salvo no
// navegador, no mesmo padrão provado em agenda-simples e
// simples-hibrido. AES-GCM 256 com chave gerada no aparelho, não
// extraível, guardada no IndexedDB; o localStorage guarda só o texto
// cifrado. Protege contra leitura casual do perfil ou de backup; não
// substitui a segurança do aparelho desbloqueado (quem roda código na
// página lê o estado em memória). Sem WebCrypto ou IndexedDB, nada é
// gravado em claro: a sessão segue só em memória (fail-closed).
const codificador = new globalThis.TextEncoder();
const decodificador = new globalThis.TextDecoder();

function paraB64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return globalThis.btoa(s);
}

function deB64(s: string): Uint8Array<ArrayBuffer> {
  const bin = globalThis.atob(s);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export function ehCifrado(bruto: string): boolean {
  try {
    const o = JSON.parse(bruto);
    return Boolean(o) && o.__cofre === 1 && typeof o.iv === 'string' && typeof o.ct === 'string';
  } catch { return false; }
}

export async function cifrarComChave(chave: CryptoKey, texto: string): Promise<string> {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const ct = await globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chave, codificador.encode(texto));
  return JSON.stringify({ __cofre: 1, iv: paraB64(iv), ct: paraB64(ct) });
}

export async function decifrarComChave(chave: CryptoKey, bruto: string): Promise<string> {
  const o = JSON.parse(bruto);
  const claro = await globalThis.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: deB64(o.iv) as BufferSource }, chave, deB64(o.ct));
  return decodificador.decode(claro);
}

function abrirBanco(dbNome: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = globalThis.indexedDB.open(dbNome, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('chaves');
    req.onerror = () => reject(req.error ?? new Error('IndexedDB falhou'));
    req.onsuccess = () => resolve(req.result);
  });
}

function operacaoChave(
  db: IDBDatabase, modo: IDBTransactionMode,
  acao: (store: IDBObjectStore) => IDBRequest,
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('chaves', modo);
    const pedido = acao(tx.objectStore('chaves'));
    tx.oncomplete = () => resolve(pedido?.result ?? null);
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB falhou'));
  });
}

async function chaveDoAparelho(dbNome: string): Promise<CryptoKey> {
  if (typeof globalThis.indexedDB === 'undefined' || !globalThis.crypto?.subtle) {
    throw new Error('WebCrypto/IndexedDB indisponível');
  }
  const db = await abrirBanco(dbNome);
  const existente = await operacaoChave(db, 'readonly', (store) => store.get('principal'));
  if (existente) return existente as CryptoKey;
  // Gerar a chave fora de transação aberta: aguardar o WebCrypto com a
  // transação aberta a deixava inativa e o put reprovava de forma
  // intermitente (regressão provada em simples-hibrido, 19/12/2026).
  const chave = await globalThis.crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  await operacaoChave(db, 'readwrite', (store) => store.put(chave as unknown as IDBValidKey, 'principal'));
  return chave;
}

export async function cifrarTexto(texto: string, dbNome: string): Promise<string | null> {
  try {
    return await cifrarComChave(await chaveDoAparelho(dbNome), texto);
  } catch { return null; }
}

export async function decifrarTexto(bruto: string, dbNome: string): Promise<string | null> {
  if (!ehCifrado(bruto)) return null;
  try {
    return await decifrarComChave(await chaveDoAparelho(dbNome), bruto);
  } catch { return null; }
}

// Grava só cifrado. Retorna false sem gravar nada quando o cofre está
// indisponível: estado em claro nunca volta ao localStorage.
export async function gravarTextoPersistido(
  chaveLocal: string, dbNome: string, texto: string,
): Promise<boolean> {
  const cifrado = await cifrarTexto(texto, dbNome);
  if (!cifrado) return false;
  try {
    localStorage.setItem(chaveLocal, cifrado);
    return true;
  } catch { return false; }
}

// Lê o estado persistido. Dado legado em claro volta com legado=true
// para o chamador migrar regravando cifrado na mesma carga.
export async function lerTextoPersistido(
  chaveLocal: string, dbNome: string,
): Promise<{ texto: string; legado: boolean } | null> {
  let bruto = null;
  try {
    bruto = localStorage.getItem(chaveLocal);
  } catch { return null; }
  if (!bruto) return null;
  if (!ehCifrado(bruto)) return { texto: bruto, legado: true };
  const texto = await decifrarTexto(bruto, dbNome);
  return texto === null ? null : { texto, legado: false };
}

// Apagar de verdade: remove o texto cifrado e a chave do aparelho, de
// modo que cópia antiga do cifrado não decifra mais.
export async function apagarEstadoPersistido(chaveLocal: string, dbNome: string): Promise<boolean> {
  try {
    localStorage.removeItem(chaveLocal);
  } catch { /* segue para apagar a chave */ }
  try {
    if (typeof globalThis.indexedDB === 'undefined') return false;
    const db = await abrirBanco(dbNome);
    await operacaoChave(db, 'readwrite', (store) => store.delete('principal'));
    return true;
  } catch { return false; }
}
