# Privacidade — Brecha 72h

- **Telemetria de terceiros: nenhuma.** Sem analytics, pixel ou fonte
  externa rastreável na demonstração.
- **Dado local fica local e cifrado.** O estado que a interface
  guarda no navegador vai cifrado pelo cofre local (AES-GCM 256,
  chave gerada no aparelho, não extraível, guardada no IndexedDB; o
  localStorage guarda só o texto cifrado, e dado legado em claro é
  migrado na primeira carga). Sem WebCrypto ou IndexedDB, nada é
  gravado em claro. Há exportar legível por ação da pessoa e apagar
  na própria interface; apagar remove o texto cifrado e a chave.
- **Minimização:** só o campo necessário à tarefa; nada de CPF, senha
  ou dado sensível em log, URL ou armazenamento em claro.
- **Base legal e finalidade:** execução da tarefa pedida pelo usuário;
  nenhum compartilhamento com terceiros além do serviço que o próprio
  usuário configurar explicitamente.
- **Direitos:** apagar os dados locais do navegador encerra o
  tratamento local; dúvidas pelo canal do SECURITY.md.
