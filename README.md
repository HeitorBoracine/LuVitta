# 🩺 LuVitta

> Aplicativo Android de pastas de pacientes de fisioterapia: fichas, evoluções, modelos de documento e exportação em PDF, Word, Excel e TXT.

| | |
|---|---|
| **Plataforma** | Android (APK) |
| **Tecnologias** | Capacitor 8 · React 18 · TypeScript · Vite · Tailwind CSS |
| **Versão** | 1.0.0 |
| **Dados** | 100% locais no aparelho (IndexedDB) — nada vai para a internet |
| **Status** | Projeto pessoal, em uso |

---

## 📖 Sobre

O **LuVitta** organiza o dia a dia de um(a) fisioterapeuta no celular: cada paciente tem uma **pasta** com seus dados e seus registros (anamnese, avaliações, sessões, relatórios etc.). O visual foi inspirado no app **Forja** e há **4 temas**: branco/rosa (padrão), preto/rosa, branco/turquesa e preto/turquesa.

Todos os dados ficam **somente no aparelho**, guardados em IndexedDB. Há backup e restauração em JSON na tela de Ajustes.

## ✨ Funcionalidades

- **Pastas de pacientes** com cadastro, status (ativo/inativo) e histórico de registros.
- **Registros por modelo**, com formulários prontos e campos de vários tipos (texto, escolhas em "chips", escala de dor EVA 0–10, sim/não):
  - nota livre, anamnese, avaliação, avaliação funcional, conduta, evolução de sessão, relatório, termo, declaração e texto livre;
  - avaliação fisioterapêutica completa (dor, SVI, inspeção, palpação, marcha, equilíbrio, testes).
- **Busca e filtros** em pacientes e registros.
- **Exportação** de qualquer registro para **PDF, Word (.docx), Excel (.xlsx) e TXT**, abrindo o menu **Compartilhar** do Android.
- **Dados do profissional** (nome, registro etc.) preenchidos automaticamente nos documentos.
- **Backup e restauração** em JSON, em *Ajustes*.
- **4 temas** de cores (claro/escuro × rosa/turquesa).

## 🛠️ Tecnologias

- **Interface:** React 18 + TypeScript + Tailwind CSS, empacotados com Vite.
- **Android:** Capacitor 8 (plugins App, Filesystem, Share, SplashScreen e StatusBar).
- **Armazenamento:** IndexedDB via `idb-keyval`.
- **Exportação de documentos:** `jspdf` (PDF), `docx` (Word) e `write-excel-file` (Excel).
- **Marca/ícones:** `sharp`, usado no script `scripts/brand.mjs`.

## 📁 Estrutura do projeto

```
src/
  data/templates.ts     # modelos de documento (para criar um novo, basta adicionar um objeto aqui)
  lib/docmodel.ts       # monta o documento a partir de um registro
  lib/exporter.ts       # exporta PDF / Word / Excel / TXT e abre o Compartilhar
  lib/db.ts             # armazenamento local (IndexedDB)
  screens/              # telas: Pastas, Registros, Modelos, Ajustes, editor etc.
  components/           # peças reutilizáveis (abas, cartões, logo, exportação)
  index.css             # as 4 paletas de cores (variáveis CSS)
android/                # projeto Android gerado pelo Capacitor
assets/brand/           # artes originais da marca (fonte-1.jpg rosa, fonte-2.jpg turquesa)
scripts/brand.mjs       # regenera logos, ícones e splash
build-apk.bat           # gera o APK de teste (debug)
build-release.bat       # gera o APK de release, assinado
```

## 🚀 Como executar em desenvolvimento

Pré-requisito: [Node.js](https://nodejs.org/) (LTS).

```bash
npm install
npm run dev        # desenvolvimento no navegador
```

## 📦 Como gerar o APK

Pré-requisito: **Android Studio** instalado (o app usa o Java/JBR e o SDK dele). O PC precisa ter `JAVA_HOME` apontando para o JBR do Android Studio e `ANDROID_HOME` para o SDK; os `.bat` já tentam configurar isso sozinhos.

- **APK de teste (debug):** dê dois cliques em `build-apk.bat` ou rode `npm run apk`. O APK sai em `LuVitta.apk`, na raiz do projeto.
- **APK de release (assinado):** dê dois cliques em `build-release.bat`. O APK sai em `LuVitta-release.apk`.
- **Manualmente:**
  ```bash
  npm run cap:sync     # build web + sincroniza com o Android
  cd android
  JAVA_HOME="C:/Program Files/Android/Android Studio/jbr" ./gradlew.bat assembleDebug
  # saída: android/app/build/outputs/apk/debug/app-debug.apk
  ```

## ⚙️ Configuração

O build de release é assinado com uma chave própria, que **não está neste repositório** (por segurança). Para gerar o release você precisa de:

- `keystore/luvitta-release.jks` — o arquivo da chave de assinatura;
- `android/keystore.properties` — com `storeFile`, `storePassword`, `keyAlias` e `keyPassword`.

Esses arquivos ficam fora do Git (veja o `.gitignore`). **Guarde um backup deles:** sem a mesma chave, o Android não deixa atualizar o app por cima de uma versão já instalada.

## 🎨 Marca

As artes originais ficam em `assets/brand` (`fonte-1.jpg` rosa e `fonte-2.jpg` turquesa). Para regenerar logos do app, ícones e splash:

```bash
node scripts/brand.mjs
```

## 📜 Licença e créditos

Projeto pessoal. Nenhuma licença foi definida: todos os direitos reservados ao autor. O visual foi inspirado no app [Forja](https://github.com/HeitorBoracine/Forja).

## 👤 Autor

**Heitor Boracine** — [@HeitorBoracine](https://github.com/HeitorBoracine)
