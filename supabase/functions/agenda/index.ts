// Fonction « agenda » : plus utilisée (l'app propose seulement Google Agenda pour l'instant).
// Gardée désactivée : elle répond « 410 » sans rien lire ni enregistrer. On peut la supprimer
// dans Supabase › Edge Functions.
Deno.serve(() => new Response('Ce lien d\'agenda n\'est plus disponible. Utilise le lien Google Agenda.', {
  status: 410, headers: { 'content-type': 'text/plain; charset=utf-8', 'access-control-allow-origin': '*' }
}));
