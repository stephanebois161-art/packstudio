// Page d'une catégorie : liste ses variantes, chacune ouvre l'éditeur.
import { CATEGORIES } from './catalog.js';

const id = new URLSearchParams(location.search).get('cat');
const cat = CATEGORIES.find((c) => c.id === id);

if (!cat) {
  // Catégorie inconnue : retour à la liste de l'accueil.
  location.replace('./#emballages');
} else {
  document.title = `${cat.title} — PackStudio`;
  document.getElementById('cat-crumb').textContent = cat.title;
  document.getElementById('cat-title').textContent = cat.title;
  document.getElementById('cat-intro').textContent = cat.intro;
  document.getElementById('cat-count').textContent =
    cat.variants.length > 1 ? `${cat.variants.length} modèles` : '1 modèle';

  const list = document.getElementById('cat-variants');
  for (const v of cat.variants) {
    const a = document.createElement('a');
    a.className = 'card';
    a.href = `editor.html?type=${v.type}`;
    a.innerHTML = `
      <div class="card-visual">${v.icon}</div>
      <div class="card-body">
        <h3></h3>
        <p></p>
        <span class="card-link">Concevoir en 3D →</span>
      </div>`;
    a.querySelector('h3').textContent = v.title;
    a.querySelector('p').textContent = v.text;
    list.append(a);
  }
}
