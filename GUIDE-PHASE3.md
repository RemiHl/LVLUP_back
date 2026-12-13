# Phase 3 — sécurité

## Local (Node 22 recommandé)
Utiliser une base MongoDB de test distincte, avec une copie des articles si souhaité. Ne pas tester les suppressions sur la production.
1. Backend : copier `.env.example` vers `.env`, renseigner MONGO_URI de test, RAWG_API_KEY et une nouvelle ADMIN_KEY aléatoire (32 caractères minimum). Générer avec `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Ne jamais partager la valeur. `npm install`, puis `npm start`.
2. Front : ne pas recopier les anciennes clés VITE_. `npm install`, `npm run dev`. Ouvrir http://localhost:5173 (pas 127.0.0.1). Le proxy Vite transmet les routes au port 5000.
3. Vérifier recherche RAWG, détails, captures, sorties, articles, connexion avec la nouvelle clé, création/suppression d'un article de test, déconnexion. Sans connexion, GET /api/admin/session doit renvoyer 401 ; POST /api/articles doit être refusé. Vérifier que le cookie est HttpOnly et SameSite=Strict. Vérifier `npm run build`.
4. RSS et sitemap restent disponibles ; les fonctions SEO de phase 1 utilisent encore la production, donc le sitemap local ne reflète pas la base de test.

## Production (après validation)
Renouveler les anciennes clés exposées, examiner les articles existants et l'historique Git. Configurer Render : MONGO_URI existant, ADMIN_KEY nouvelle, RAWG_API_KEY nouvelle, NODE_ENV=production, FRONTEND_ORIGINS=https://lvlup-eight.vercel.app. Déployer le backend puis le front Vercel ; l'ancien admin sera temporairement indisponible. Supprimer VITE_ADMIN_KEY et VITE_RAWG_API_KEY de Vercel. Vérifier que le proxy externe Vercel transmet Origin et Set-Cookie ; sinon ne pas considérer la connexion comme validée. Ne jamais revenir à l'ancien backend avec une clé exposée.

## Choix et limites
Sessions MongoDB de quatre heures, jetons aléatoires hachés, déconnexion révoquée côté serveur. Limites globales par processus (10 connexions et 120 appels RAWG par minute) : protection élémentaire, pas distribuée ; un abus peut temporairement bloquer les autres visiteurs. Le proxy RAWG reste public et ne garantit pas la protection du quota. Le rendu HTML React conserve les balises simples sans attributs ; le pré-rendu SEO affiche du texte échappé. Les liens intégrés et styles HTML non pris en charge peuvent perdre leur mise en forme. Pas de migration des articles. Tests réels MongoDB, RAWG, compilation et Vercel à réaliser. Le sitemap et le shell SEO restent liés à la production. Les sessions ne sont pas un audit complet de sécurité.
