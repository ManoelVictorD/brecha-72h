# Modelo de ameaças — brecha-72h

O modelo de ameaças completo vive em [`docs/THREAT-MODEL.md`](docs/THREAT-MODEL.md)
(fonte única; este arquivo existe para a conferência explícita da baseline
A49/A56 na raiz do repositório).

## Canary token (A49)

Tripwire de detecção do tipo URL plantado em 11/12/2026 — URL: https://canarytokens.com/feedback/stuff/94ob3nqdeps9tfo84ry7iyqn9/contact.php

Nunca acessar a URL do canário para testar; nunca canary do tipo credencial
(tripularia o A1/Gitleaks).
