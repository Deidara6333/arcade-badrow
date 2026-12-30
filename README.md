# TRON — Light Cycle Duo

Uma adaptação para navegador do jogo original em Python/Pygame. Quem joga só precisa de um navegador moderno; Python e Pygame não são necessários.

A página inicial (`index.html`) é a galeria. Os jogos ficam em `games/tron.html`, `games/cobra.html` e `games/numero-magico.html`.

## Executar localmente

Abra um terminal nesta pasta e rode:

```bash
python -m http.server 8000
```

Depois, abra `http://localhost:8000` no navegador. Servir a pasta por HTTP é necessário para carregar os arquivos de áudio e os recursos do jogo corretamente.

## Controles

- **Jogador azul:** setas do teclado.
- **Jogador laranja:** W, A, S e D.
- **Menu:** `1` para dois jogadores, `2` para jogar contra o computador.
- **Fim da partida:** `R` para repetir, `M` para voltar ao menu.
- **Escape:** voltar ao menu durante uma partida.
- Use **Tela cheia** acima da arena para expandir o jogo; `Esc` sai da tela cheia.
- Há botões direcionais na tela para jogar por toque.
- **Cobra:** use as setas ou os controles direcionais; `R` reinicia e `Q` volta à galeria.
- **Número Mágico:** tente um palpite inteiro de 1 a 100; use **Novo Número** para começar outra rodada. A trilha eletrônica e os efeitos de palpite podem ser silenciados pelo botão **Som**.
- **Cobra:** a música original e os efeitos podem ser silenciados pelo botão **Som**.

Os recordes contra o computador ficam salvos no armazenamento local do navegador.

## Publicar para outras pessoas

Este é um site estático e pode ser hospedado no GitHub Pages. A conta GitHub é necessária para quem administra e publica o site, mas visitantes podem abrir e jogar pelo link público sem criar conta. Para manter o site privado, não ative a publicação pública no Pages.
