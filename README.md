# A Princesa Gigi e os Quatro Reinos

Aventura e plataforma 3D (câmera lateral 2.5D) para navegador, computador e celular.
React 18, TypeScript, Vite, Three.js, React Three Fiber, Drei e Tailwind.

## Jogar

https://jonathanbrunosb.github.io/princessa-gigi/

Cada envio para `main` recompila e atualiza esse link (`.github/workflows/publicar.yml`).

## Rodar

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # regras + robô que vence as 5 fases (cerca de 90 s)
npm run build    # gera dist/
npm run preview
```

## Publicar

`dist/` é um site estático com caminhos relativos: serve em Vercel, Netlify, GitHub Pages ou qualquer hospedagem.
Na Vercel ou Netlify: comando `npm run build`, pasta `dist`.

## Controles

| Ação | Teclado | Celular |
|---|---|---|
| Andar | Setas ou A/D | Direcional |
| Pular | Espaço, W ou seta para cima | Pular |
| Correr | Shift | Correr (liga e desliga) |
| Interagir | E | Botão dourado, perto de baús e pedestais |
| Pausar | Esc ou P | Pausa |

## Organização

```
src/
  components/        Canvas, cenas (abertura, mapa, fase)
  interface/         HUD, toque, menus, ícones
  hooks/useGame.ts   estado global, desbloqueios e recompensas
  services/          progresso (LocalStorage, contrato pronto para Supabase)
  game/
    physics/Sim.ts   simulação determinística a 120 Hz, sem Three.js
    levels/          as 5 fases em uma pequena linguagem de dados
    engine/          Runner (partida), qualidade gráfica, utilitários 3D
    characters/      Princess.ts (camadas, malha deformável) e art.ts (texturas)
    animations/      as 10 animações, em poses por função
    enemies/ entities/ environments/ camera/ controls/ audio/ progression/
  assets/princess/   camadas recortadas das ilustrações + rig.json
tests/               testes, robô e estúdio de revisão (tests/studio.html)
tools/               scripts Python: recorte, normalização e separação em camadas
```

## Decisões técnicas

- **Física própria em vez de Rapier.** Plataforma precisa de tolerância de borda, memória de botão e pulo variável. Um controlador cinemático dedicado dá isso, evita baixar um módulo WebAssembly e permite testar cada fase sem navegador.
- **Princesa ilustrada.** É a própria ilustração, recortada em camadas (corpo, braço, dois pés, rostos) e animada em 2D dentro do cenário 3D. A malha do corpo deforma cabeça, cabelo e saia no shader. Parada, ela troca para a ilustração de frente. A arte fica sempre voltada para a câmera, então não existe visão de costas.
- **Desempenho.** Vegetação instanciada por trechos, três níveis gráficos, resolução que cai sozinha se o FPS baixar, limite de 30 ou 60 FPS e descarte de recursos ao trocar de cena.
- **Áudio.** Sete temas e todos os efeitos são sintetizados com Web Audio. Não há arquivos de terceiros.

## Regras

| Item | Pontos |
|---|---|
| Cristal | 100 |
| Cristal especial | 500 |
| Segredo | 300 |
| Fase concluída | 1.000 |
| Sem perder vidas | 1.000 |
| Criatura (extra) | 50 |
| Guardião (extra) | 500 |

Estrelas: 1 ao concluir, 2 com 70% dos achados, 3 com 92%.

## Trocar ou acrescentar desenhos

Cada vestido tem 7 arquivos em `assets/princess/` (`body`, `arm`, `footback`, `footfront`, `face`, `pose`, `facef`) e as articulações em `rig.json`. `tools/` gera tudo a partir das ilustrações (requer OpenCV, Pillow, onnxruntime e o modelo isnet-general-use; ajuste os caminhos no início dos scripts).

## Salvar na nuvem com Supabase

Implemente `ProgressRepository` (`services/progress.ts`) e troque a constante `repository`. O estado inicial é lido de forma síncrona do aparelho; com Supabase, carregue após o login e aplique com `useGame.setState({ save })`.
Como o público é infantil, defina login e consentimento do responsável (LGPD, art. 14) antes de guardar dados fora do aparelho.
