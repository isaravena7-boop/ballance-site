# Fontes auto-hospedadas

Montserrat (variável, pesos 300–600) e Playfair Display 700 regular e itálico, subconjunto
latino, baixados do Google Fonts em 21/12/2026. Ambas sob SIL Open Font License 1.1, que
permite incorporar e redistribuir junto com o site.

Por que aqui e não no Google: elimina duas conexões de terceiros (fonts.googleapis.com e
fonts.gstatic.com) do caminho crítico da primeira pintura e deixa de enviar ao Google um
pedido a cada visita.

A fonte de título da marca é **Bogue Bold** (Manual da Marca). Ela é comercial e não está
licenciada; o design system oficial define Playfair Display 700 como substituta até a
licença ser comprada. Quando o arquivo licenciado existir, ele entra nesta pasta e o
`@font-face` de títulos em `ballance.css` passa a apontar para ele.
