# Abandonar o web e guardar os dados só no aparelho

O FinTrack passa a ser um app Expo/React Native instalado por APK, e o web (Vite + Express) é abandonado. Os dados ficam apenas no celular, sem backend nem sincronização, porque o uso é pessoal e um servidor só para um usuário não se paga.

## Considered Options

- **Capacitor sobre o web atual**: reaproveitaria ~100% do código, mas não é React Native e mantém a UI web dentro de uma WebView.
- **Manter o Express e sincronizar**: preservaria o acesso pelo PC, ao custo de hospedar e proteger um servidor.

## Consequences

- Perder ou trocar o aparelho apaga os dados; por isso o backup é uma exportação manual de JSON em Configurações.
- O `fintrack.json` real entra por importação única; depois disso não há mais fonte compartilhada.
