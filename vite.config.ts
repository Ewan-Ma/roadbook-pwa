import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' : chemins relatifs, fonctionne sur n'importe quel repo GitHub Pages
// (https://compte.github.io/nom-du-repo/) sans rien configurer. Pas de routeur : l'app est une page unique.
export default defineConfig({ base: './', plugins: [react()] });
