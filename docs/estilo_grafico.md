# Estilo gráfico: texturas e serrilhado

Este documento registra como o visual retrô do Chaos Democracy foi feito. O serrilhado e os pixels aparentes são parte intencional da identidade visual. Ao reutilizar este estilo em outro jogo, preserve a combinação dos elementos abaixo e compare o resultado em movimento, não apenas em imagens paradas.

## Visão geral

O visual resulta da combinação de:

1. Cena 3D em Three.js, com resolução interna reduzida.
2. Antialiasing desligado no renderizador principal.
3. Ampliação do canvas com aparência pixelada.
4. Texturas pequenas, geradas proceduralmente, com detalhes e granulação.
5. Geometria simples, iluminação por faces e cores sóbrias.

O jogo não usa um filtro de pós-processamento para simular PS1. O efeito vem principalmente da renderização em resolução menor, das texturas e dos próprios modelos.

## Resolução e serrilhado

Em `src/game.js`, o renderizador principal é criado com:

```js
const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: 'high-performance',
});
renderer.shadowMap.enabled = false;
```

`antialias: false` desativa o antialiasing do renderizador: as bordas da geometria mantêm degraus visíveis. Não há pós-processamento pesado no renderizador principal. A prévia de personalização usa um renderizador separado com `antialias: true`; ela não é a referência para o visual da partida.

Os níveis em `src/config.js` definem a escala de renderização:

| Qualidade | Escala | Aparência |
|---|---:|---|
| Baixa — padrão | `0.65` | Mais pixelada, referência deste documento |
| Média | `1.0` | Mais nítida |
| Alta | `1.5` | Mais nítida em telas com densidade suficiente |

Em `_applySettings`, em `src/game.js`, a qualidade baixa usa `renderer.setPixelRatio(0.65)` e depois `renderer.setSize(window.innerWidth, window.innerHeight)`. Assim, o canvas é exibido no tamanho da janela, mas seu buffer interno usa aproximadamente 65% das dimensões em pixels CSS. Por exemplo, uma janela de 1920 × 1080 pixels CSS produz aproximadamente **1248 × 702** pixels internos na qualidade baixa.

**Isso não é 480p fixo.** O resultado varia com o tamanho da janela. Para um novo jogo em 480p real, seria necessário definir explicitamente a altura interna em 480 pixels e calcular a largura conforme a proporção da tela. Essa é uma possível adaptação futura, não o que esta build faz.

O CSS em `style.css` ajuda a manter os pixels visíveis na ampliação:

```css
#canvas-container canvas {
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}
```

O navegador usa a última declaração que reconhecer; o aspecto exato pode variar conforme o navegador e a escala. A interface HTML é renderizada separadamente do canvas e pode permanecer mais nítida do que a cena 3D.

As configurações do jogador são salvas localmente: mudar o padrão para baixa não substitui uma qualidade que já tenha sido escolhida e salva.

## Texturas do cenário

As texturas são geradas no navegador em `src/textures.js`, sem precisar de arquivos de imagem externos. A maioria das texturas do cenário usa um `canvas` de **128 × 128 pixels**. As funções desenham formas com Canvas 2D: blocos, juntas, manchas, riscos, rebites e variações de cor. Exemplos incluem concreto, piso, metal enferrujado, madeira, grama, areia, neve e gelo.

O ruído usa o gerador `mulberry32` com sementes fixas e a função `addGrain`. Isso adiciona variações aos pixels sem mudar aleatoriamente a textura a cada carregamento. Depois, `createArenaTextureSet()` transforma os canvases em texturas do Three.js.

A configuração importante em `configureRetroTexture` é:

```js
const tex = new THREE.CanvasTexture(canvas);
tex.magFilter = THREE.NearestFilter;
tex.minFilter = THREE.LinearMipmapLinearFilter;
tex.generateMipmaps = true;
tex.wrapS = THREE.RepeatWrapping;
tex.wrapT = THREE.RepeatWrapping;
tex.repeat.set(repeatX, repeatY);
tex.colorSpace = THREE.SRGBColorSpace;
```

- **`NearestFilter` na ampliação:** preserva texels visíveis quando a textura é vista de perto.
- **Mipmaps com `LinearMipmapLinearFilter` na redução:** suavizam texturas distantes e reduzem cintilação. O jogo não usa filtragem nearest em todas as distâncias; trocar isso altera o visual.
- **`RepeatWrapping` e `repeat`:** repetem as texturas em superfícies extensas. Em `src/world.js`, a repetição do chão e das paredes é ajustada conforme o tamanho do mapa.
- **`SRGBColorSpace`:** informa o espaço de cor das texturas coloridas.

As texturas procedurais de fumaça e fogo são uma exceção: são canvases de **64 × 64**, desenhados com gradientes suaves e criados separadamente das texturas retrô do cenário. Sua suavidade também faz parte da aparência atual.

## Modelos, cores e iluminação

`src/world.js` monta boa parte dos cenários com caixas e rampas simples. Os materiais do ambiente usam `MeshLambertMaterial` com `flatShading: true`. Os personagens em `src/player.js` também são construídos principalmente com caixas e materiais de faces planas.

A iluminação do mapa combina uma luz hemisférica e duas direcionais. Além disso, `_bakeVertexLighting` em `src/world.js` grava cores nos vértices para criar um escurecimento próximo ao chão, um gradiente vertical e variação conforme a direção das faces. As sombras dinâmicas ficam desativadas. Uma névoa dependente do tamanho do mapa e um céu com gradiente completam a cena.

Essas escolhas dão volume sem depender de sombras realistas, materiais complexos ou modelos de alta resolução. Cores, iluminação e névoa podem variar por mapa.

## Armas em pixel art com volume

As armas são desenhadas em pixel art de **64 × 36 pixels** por `drawWeaponPixelArt64`, em `src/textures.js`, com `imageSmoothingEnabled = false`. As silhuetas especiais ficam em `src/odd_weapon_art.js`.

`createExtrudedWeaponGeometry` lê os pixels opacos e gera uma `BufferGeometry` 3D: cada pixel contribui com faces coloridas; as bordas em contato com transparência recebem faces laterais. A malha resultante tem espessura real e usa cores por vértice. `src/player.js` aplica um material Lambert com sombreamento plano. A mesma arte também pode gerar os ícones de armas.

## Referência para recriar o visual

Para reproduzir esta build em um protótipo:

1. Use o Three.js com o renderizador principal sem antialiasing e sem sombras dinâmicas.
2. Renderize com escala `0.65` em relação à janela e amplie o canvas com o CSS acima.
3. Gere ou desenhe texturas pequenas; use `NearestFilter` na ampliação e mipmaps lineares na redução.
4. Use modelos de baixa complexidade, materiais Lambert e `flatShading`.
5. Combine luz hemisférica, luzes direcionais, cores pré-calculadas nos vértices e névoa.
6. Para as armas, desenhe pixel art pequena e converta sua silhueta em geometria com espessura.

Valide a aparência em diferentes janelas e navegadores: uma escala relativa de `0.65` não produz a mesma resolução interna em todas as telas. Se o objetivo do novo projeto for **480p fixo**, decida isso separadamente e compare com esta referência antes de substituir o comportamento atual.

## Arquivos de referência

- `src/game.js`: criação do renderizador, escala e configurações gráficas.
- `src/config.js`: escalas dos presets e cores dos mapas.
- `src/textures.js`: geração de texturas, pixel art e geometria das armas.
- `src/odd_weapon_art.js`: pixel art das armas especiais.
- `src/world.js`: materiais, repetição de texturas, iluminação, geometria e névoa.
- `src/player.js`: materiais e modelos dos jogadores e armas.
- `style.css`: ampliação pixelada do canvas e estilos da interface.
