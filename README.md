# Finara — Controle Financeiro Pessoal (PWA)

> Aplicativo de finanças pessoais com metas de poupança, lançamentos e relatórios. Funciona offline como PWA.

## 🚀 Deploy no GitHub Pages

### 1. Crie um repositório no GitHub
```
https://github.com/new
```
Nome sugerido: `finara`

### 2. Suba os arquivos
```bash
git init
git add .
git commit -m "feat: Finara PWA inicial"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/finara.git
git push -u origin main
```

### 3. Ative o GitHub Pages
- Vá em **Settings → Pages**
- Source: **Deploy from a branch**
- Branch: `main` / `/ (root)`
- Clique em **Save**

Seu app estará disponível em:
```
https://SEU_USUARIO.github.io/finara/
```

### 4. Instale como PWA
No celular/computador, acesse a URL e toque em **"Adicionar à tela inicial"** (ou o ícone de instalar no navegador).

---

## 📁 Estrutura de arquivos

```
finara/
├── index.html       ← HTML principal
├── style.css        ← Estilos
├── script.js        ← Lógica do app
├── manifest.json    ← Configuração PWA
├── sw.js            ← Service Worker (offline)
├── icons/
│   ├── icon-192.png
│   └── icon-512.png
└── README.md
```

## ✨ Funcionalidades

- Dashboard com KPIs, gráficos e insight automático
- Lançamentos de receitas e despesas
- **Metas financeiras com aporte mensal** ← novo!
- Relatórios mensais e histórico
- Tema claro/escuro
- Backup e restauração em JSON
- **Funciona offline (PWA)**
