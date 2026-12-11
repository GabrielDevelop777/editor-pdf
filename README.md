# Editart — Editor de PDF online

Editor de PDF que funciona no navegador, com React, TypeScript, Vite, PDF.js e pdf-lib. Os arquivos não são enviados a um servidor pelo aplicativo.

## Executar localmente

```bash
npm ci
npm run dev
```

Abra o endereço informado pelo Vite (porta 3000). Para validar TypeScript e gerar a versão de produção:

```bash
npm run build
npm run preview
```

## Arquitetura

```text
src/
  main.tsx
  app/App.tsx
  components/ui/             # Componentes compartilhados
  lib/utils.ts              # Utilitários compartilhados
  styles/globals.css        # Tema e estilos globais
  features/pdf-editor/
    index.ts                # Entrada pública da funcionalidade
    types.ts                # Tipos de domínio
    constants.ts            # Fontes disponíveis
    components/             # Interface, ferramentas, canvas e anotações
    hooks/                  # Estado do editor e ciclo de renderização
    services/               # Abertura, renderização, extração e exportação
public/                     # Recursos estáticos
```

O fluxo começa em App, que monta PdfEditor. O hook usePdfEditor coordena as ações; usePdfPage acompanha o documento, página e zoom. Os serviços encapsulam a integração com as bibliotecas PDF. A interface recebe propriedades e callbacks tipados. Novos recursos de domínio devem ficar em features; itens reutilizáveis entre funcionalidades podem ficar em components/ui ou lib.

## Verificação funcional

- Abrir um PDF pelo seletor e por arrastar/soltar.
- Navegar entre páginas e alterar zoom, inclusive rapidamente.
- Adicionar texto com fonte, tamanho e alinhamento; destacar e remover anotações.
- Selecionar texto existente, verificar restrições de glifos e aplicar substituição.
- Exportar o PDF, abrir o resultado e conferir todas as páginas; fechar e abrir outro arquivo.
- Testar arquivo inválido/protegido e tela estreita.

A substituição de texto existente é uma sobreposição visual: o conteúdo original continua no PDF. Não serve como redação segura de informações confidenciais.

## Convenções

Use o alias `@/` para módulos de `src/` e imports relativos dentro de uma mesma funcionalidade. Evite adicionar regras de PDF diretamente aos componentes de interface. Mantenha as configurações e arquivos de lock na raiz.
