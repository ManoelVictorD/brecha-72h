import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  apagarEstadoPersistido, cifrarComChave, cifrarTexto, decifrarComChave,
  decifrarTexto, ehCifrado, gravarTextoPersistido, lerTextoPersistido,
} from '../src/ui/cofre';
import {
  clearRecords, exportRecords, loadRecords, persistRecords,
} from '../src/ui/records';

// IndexedDB falso mínimo: guarda a CryptoKey por referência, como o
// navegador guarda o objeto não extraível. Sem dependência nova.
function instalarIndexedDBFalso(opcoes: { erroAbrir?: boolean; erroTransacao?: boolean } = {}) {
  const bancos = new Map<string, { dados: Map<string, unknown> }>();
  function transacao(banco: { dados: Map<string, unknown> }) {
    const tx: {
      error: Error | null; oncomplete: (() => void) | null;
      onerror: (() => void) | null; objectStore?: () => unknown;
    } = { error: null, oncomplete: null, onerror: null };
    const concluir = () => setTimeout(() => tx.oncomplete?.(), 0);
    tx.objectStore = () => ({
      get(chave: string) {
        const pedido = { result: banco.dados.get(chave) ?? null };
        concluir();
        return pedido;
      },
      put(valor: unknown, chave: string) {
        const pedido = { result: undefined };
        if (opcoes.erroTransacao) {
          setTimeout(() => { tx.error = new Error('transação falhou'); tx.onerror?.(); }, 0);
        } else {
          banco.dados.set(chave, valor);
          concluir();
        }
        return pedido;
      },
      delete(chave: string) {
        const pedido = { result: undefined };
        banco.dados.delete(chave);
        concluir();
        return pedido;
      },
    });
    return tx;
  }
  const falso = {
    open(nome: string) {
      const req: {
        result: unknown; error: Error | null; onsuccess: (() => void) | null;
        onerror: (() => void) | null; onupgradeneeded: (() => void) | null;
      } = { result: null, error: null, onsuccess: null, onerror: null, onupgradeneeded: null };
      setTimeout(() => {
        if (opcoes.erroAbrir) {
          req.error = new Error('abrir falhou');
          req.onerror?.();
          return;
        }
        let banco = bancos.get(nome);
        const novo = !banco;
        if (novo) {
          banco = { dados: new Map(), createObjectStore() {}, transaction() { return transacao(banco!); } } as typeof banco;
          bancos.set(nome, banco);
        }
        req.result = banco;
        if (novo) req.onupgradeneeded?.();
        req.onsuccess?.();
      }, 0);
      return req;
    },
  };
  vi.stubGlobal('indexedDB', falso);
  return bancos;
}

function instalarLocalStorageFalso(inicial: Record<string, string> = {}) {
  const store = new Map(Object.entries(inicial));
  vi.stubGlobal('localStorage', {
    getItem: (chave: string) => store.get(chave) ?? null,
    setItem: (chave: string, valor: string) => store.set(chave, valor),
    removeItem: (chave: string) => store.delete(chave),
  });
  return store;
}

const CHAVE = 'estado-teste-v1';
const BANCO = 'cofre-teste';
const SEGREDO = '{"nome":"Empresa Secreta de Teste"}';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('cofre local ESP-13 (AES-GCM, chave no IndexedDB)', () => {
  it('cifra e decifra com chave; texto claro não vaza no salvo', async () => {
    const chave = await crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const salvo = await cifrarComChave(chave, SEGREDO);
    expect(ehCifrado(salvo)).toBe(true);
    expect(salvo).not.toContain('Empresa Secreta');
    expect(await decifrarComChave(chave, salvo)).toBe(SEGREDO);
    // Texto longo exercita a conversão em blocos.
    const longo = 'x'.repeat(40_000);
    expect(await decifrarComChave(chave, await cifrarComChave(chave, longo))).toBe(longo);
  });

  it('ehCifrado recusa claro, JSON inválido e formas erradas', () => {
    expect(ehCifrado(SEGREDO)).toBe(false);
    expect(ehCifrado('não é json')).toBe(false);
    expect(ehCifrado('null')).toBe(false);
    expect(ehCifrado('{"__cofre":2,"iv":"a","ct":"b"}')).toBe(false);
    expect(ehCifrado('{"__cofre":1,"iv":1,"ct":"b"}')).toBe(false);
    expect(ehCifrado('{"__cofre":1,"iv":"a"}')).toBe(false);
  });

  it('grava só cifrado, relê igual e reusa a chave do aparelho', async () => {
    instalarIndexedDBFalso();
    const store = instalarLocalStorageFalso();
    expect(await gravarTextoPersistido(CHAVE, BANCO, SEGREDO)).toBe(true);
    const salvo = store.get(CHAVE)!;
    expect(ehCifrado(salvo)).toBe(true);
    expect(salvo).not.toContain('Empresa Secreta');
    expect(await lerTextoPersistido(CHAVE, BANCO)).toEqual({ texto: SEGREDO, legado: false });
    expect(await gravarTextoPersistido(CHAVE, BANCO, '{"nome":"Outra"}')).toBe(true);
    expect(await lerTextoPersistido(CHAVE, BANCO)).toEqual({ texto: '{"nome":"Outra"}', legado: false });
    expect(await decifrarTexto(SEGREDO, BANCO)).toBeNull();
  });

  it('migra o legado em claro: lê como legado e regrava cifrado', async () => {
    instalarIndexedDBFalso();
    const store = instalarLocalStorageFalso({ [CHAVE]: SEGREDO });
    const lido = await lerTextoPersistido(CHAVE, BANCO);
    expect(lido).toEqual({ texto: SEGREDO, legado: true });
    expect(await gravarTextoPersistido(CHAVE, BANCO, lido!.texto)).toBe(true);
    expect(store.get(CHAVE)).not.toContain('Empresa Secreta');
    expect(ehCifrado(store.get(CHAVE)!)).toBe(true);
    expect(await lerTextoPersistido(CHAVE, BANCO)).toEqual({ texto: SEGREDO, legado: false });
  });

  it('sem IndexedDB não grava em claro (fail-closed) e não lê cifrado', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const store = instalarLocalStorageFalso();
    expect(await cifrarTexto(SEGREDO, BANCO)).toBeNull();
    expect(await gravarTextoPersistido(CHAVE, BANCO, SEGREDO)).toBe(false);
    expect(store.has(CHAVE)).toBe(false);
    const cifrado = JSON.stringify({ __cofre: 1, iv: 'AAAAAAAAAAAAAAAA', ct: 'AAAA' });
    expect(await decifrarTexto(cifrado, BANCO)).toBeNull();
    store.set(CHAVE, cifrado);
    expect(await lerTextoPersistido(CHAVE, BANCO)).toBeNull();
    expect(await apagarEstadoPersistido(CHAVE, BANCO)).toBe(false);
    expect(store.has(CHAVE)).toBe(false);
  });

  it('erro ao abrir o IndexedDB e erro de transação não gravam em claro', async () => {
    instalarIndexedDBFalso({ erroAbrir: true });
    const store = instalarLocalStorageFalso();
    expect(await gravarTextoPersistido(CHAVE, BANCO, SEGREDO)).toBe(false);
    expect(store.has(CHAVE)).toBe(false);
    instalarIndexedDBFalso({ erroTransacao: true });
    expect(await gravarTextoPersistido(CHAVE, 'cofre-tx-erro', SEGREDO)).toBe(false);
    expect(store.has(CHAVE)).toBe(false);
  });

  it('apagar remove o cifrado e a chave: cópia antiga não decifra mais', async () => {
    instalarIndexedDBFalso();
    const store = instalarLocalStorageFalso();
    expect(await gravarTextoPersistido(CHAVE, BANCO, SEGREDO)).toBe(true);
    const copiaCifrada = store.get(CHAVE)!;
    expect(await apagarEstadoPersistido(CHAVE, BANCO)).toBe(true);
    expect(store.has(CHAVE)).toBe(false);
    expect(await lerTextoPersistido(CHAVE, BANCO)).toBeNull();
    expect(await decifrarTexto(copiaCifrada, BANCO)).toBeNull();
  });

  it('localStorage indisponível não quebra ler, gravar nem apagar', async () => {
    instalarIndexedDBFalso();
    vi.stubGlobal('localStorage', {
      getItem() { throw new Error('indisponível'); },
      setItem() { throw new Error('indisponível'); },
      removeItem() { throw new Error('indisponível'); },
    });
    expect(await lerTextoPersistido(CHAVE, BANCO)).toBeNull();
    expect(await gravarTextoPersistido(CHAVE, BANCO, SEGREDO)).toBe(false);
    expect(await apagarEstadoPersistido(CHAVE, BANCO)).toBe(true);
  });

  it('sem item salvo, ler devolve null', async () => {
    instalarIndexedDBFalso();
    instalarLocalStorageFalso();
    expect(await lerTextoPersistido(CHAVE, BANCO)).toBeNull();
  });

  it('recordes: persiste cifrado, migra legado, exporta e apaga', async () => {
    instalarIndexedDBFalso();
    const store = instalarLocalStorageFalso({
      'brecha72h:records': JSON.stringify({ ransomware: { bestScore: 800, wins: 2, plays: 3 } }),
    });
    const migrados = await loadRecords();
    expect(migrados['ransomware']).toEqual({ bestScore: 800, wins: 2, plays: 3 });
    expect(ehCifrado(store.get('brecha72h:records')!)).toBe(true);
    expect(store.get('brecha72h:records')).not.toContain('bestScore');
    expect(await loadRecords()).toEqual(migrados);
    expect(await persistRecords({ bucket: { bestScore: 10, wins: 0, plays: 1 } })).toBe(true);
    expect(store.get('brecha72h:records')).not.toContain('bestScore');
    const exp = JSON.parse(exportRecords(migrados)) as { recordes: Record<string, unknown> };
    expect(exp.recordes['ransomware']).toEqual({ bestScore: 800, wins: 2, plays: 3 });
    const copiaCifrada = store.get('brecha72h:records')!;
    expect(await clearRecords()).toBe(true);
    expect(store.has('brecha72h:records')).toBe(false);
    expect(await loadRecords()).toEqual({});
    expect(await decifrarTexto(copiaCifrada, 'cofre-brecha-72h')).toBeNull();
  });
});
