// =====================================================================
// Temps de l'année chrétienne et verset du jour (Louis Segond 1910, domaine public)
// =====================================================================
// Le temps est calculé d'après la date de Pâques (calcul grégorien) :
//  - Avent : du 4e dimanche avant Noël au 24 décembre
//  - Noël : du 25 décembre au 13 janvier (Épiphanie et Baptême du Seigneur compris)
//  - Carême : du mercredi des Cendres (Pâques − 46 j) au samedi avant les Rameaux
//  - Semaine sainte : des Rameaux (Pâques − 7 j) au samedi saint
//  - Pâques : de Pâques au samedi avant la Pentecôte (Pâques + 48 j)
//  - Pentecôte : la semaine de la Pentecôte (Pâques + 49 à + 55 j)
//  - Temps ordinaire : le reste de l'année
(function (root) {
  'use strict';
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, month - 1, day, 12);
  }
  const DAY = 864e5;
  const at = (y, m, d) => new Date(y, m, d, 12);
  function seasonOf(date) {
    const t = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12), y = t.getFullYear();
    const xmas = at(y, 11, 25), adv = new Date(xmas - ((xmas.getDay() || 7) + 21) * DAY); // 4e dimanche avant Noël
    if (t >= adv && t < xmas) return 'avent';
    if (t >= xmas || t <= at(y, 0, 13)) return 'noel';
    const e = easter(y), diff = Math.round((t - e) / DAY);
    if (diff >= -46 && diff < -7) return 'careme';
    if (diff >= -7 && diff < 0) return 'semaine';
    if (diff >= 0 && diff < 49) return 'paques';
    if (diff >= 49 && diff < 56) return 'pentecote';
    return 'ordinaire';
  }
  const NAMES = { avent: ['Temps de l\'Avent', '🕯'], noel: ['Temps de Noël', '⭐'], careme: ['Temps du Carême', '✝'], semaine: ['Semaine sainte', '🌿'], paques: ['Temps de Pâques', '🌅'], pentecote: ['Pentecôte', '🔥'], ordinaire: ['Temps ordinaire', '🌾'] };

  // [texte, référence] — Louis Segond 1910
  const V = {
    avent: [
      ['Car un enfant nous est né, un fils nous est donné, et la domination reposera sur son épaule ; on l\'appellera Admirable, Conseiller, Dieu puissant, Père éternel, Prince de la paix.', 'Ésaïe 9.5'],
      ['Une voix crie : Préparez au désert le chemin de l\'Éternel, aplanissez dans les lieux arides une route pour notre Dieu.', 'Ésaïe 40.3'],
      ['C\'est pourquoi le Seigneur lui-même vous donnera un signe, voici, la jeune fille deviendra enceinte, elle enfantera un fils, et elle lui donnera le nom d\'Emmanuel.', 'Ésaïe 7.14'],
      ['Lève-toi, sois éclairée, car ta lumière arrive, et la gloire de l\'Éternel se lève sur toi.', 'Ésaïe 60.1'],
      ['Conduis-moi dans ta vérité, et instruis-moi ; car tu es le Dieu de mon salut, tu es toujours mon espérance.', 'Psaume 25.5'],
      ['J\'espère en l\'Éternel, mon âme espère, et j\'attends sa promesse.', 'Psaume 130.5'],
      ['La nuit est avancée, le jour approche. Dépouillons-nous donc des œuvres des ténèbres, et revêtons les armes de la lumière.', 'Romains 13.12'],
      ['Marie dit : Je suis la servante du Seigneur ; qu\'il me soit fait selon ta parole !', 'Luc 1.38'],
      ['Cette lumière était la véritable lumière, qui, en venant dans le monde, éclaire tout homme.', 'Jean 1.9'],
      ['Celui qui atteste ces choses dit : Oui, je viens bientôt. Amen ! Viens, Seigneur Jésus !', 'Apocalypse 22.20']
    ],
    noel: [
      ['Ne craignez point ; car je vous annonce une bonne nouvelle, qui sera pour tout le peuple le sujet d\'une grande joie : c\'est qu\'aujourd\'hui, dans la ville de David, il vous est né un Sauveur, qui est le Christ, le Seigneur.', 'Luc 2.10-11'],
      ['Gloire à Dieu dans les lieux très hauts, et paix sur la terre parmi les hommes qu\'il agrée !', 'Luc 2.14'],
      ['Et la parole a été faite chair, et elle a habité parmi nous, pleine de grâce et de vérité ; et nous avons contemplé sa gloire.', 'Jean 1.14'],
      ['Car Dieu a tant aimé le monde qu\'il a donné son Fils unique, afin que quiconque croit en lui ne périsse point, mais qu\'il ait la vie éternelle.', 'Jean 3.16'],
      ['Voici, la vierge sera enceinte, elle enfantera un fils, et on lui donnera le nom d\'Emmanuel, ce qui signifie Dieu avec nous.', 'Matthieu 1.23'],
      ['Quand ils aperçurent l\'étoile, ils furent saisis d\'une très grande joie.', 'Matthieu 2.10'],
      ['Car la grâce de Dieu, source de salut pour tous les hommes, a été manifestée.', 'Tite 2.11'],
      ['Mais, lorsque les temps ont été accomplis, Dieu a envoyé son Fils, né d\'une femme, né sous la loi.', 'Galates 4.4'],
      ['Marie gardait toutes ces choses, et les repassait dans son cœur.', 'Luc 2.19'],
      ['Grâces soient rendues à Dieu pour son don ineffable !', '2 Corinthiens 9.15']
    ],
    careme: [
      ['Déchirez vos cœurs et non vos vêtements, et revenez à l\'Éternel, votre Dieu ; car il est compatissant et miséricordieux, lent à la colère et riche en bonté.', 'Joël 2.13'],
      ['Ô Dieu ! crée en moi un cœur pur, renouvelle en moi un esprit bien disposé.', 'Psaume 51.12'],
      ['L\'homme ne vivra pas de pain seulement, mais de toute parole qui sort de la bouche de Dieu.', 'Matthieu 4.4'],
      ['Mais quand tu pries, entre dans ta chambre, ferme ta porte, et prie ton Père qui est là dans le lieu secret ; et ton Père, qui voit dans le secret, te le rendra.', 'Matthieu 6.6'],
      ['Si nous confessons nos péchés, il est fidèle et juste pour nous les pardonner, et pour nous purifier de toute iniquité.', '1 Jean 1.9'],
      ['Cherchez l\'Éternel pendant qu\'il se trouve ; invoquez-le, tandis qu\'il est près.', 'Ésaïe 55.6'],
      ['Approchez-vous de Dieu, et il s\'approchera de vous.', 'Jacques 4.8'],
      ['Sonde-moi, ô Dieu, et connais mon cœur ! Éprouve-moi, et connais mes pensées !', 'Psaume 139.23'],
      ['Si quelqu\'un veut venir après moi, qu\'il renonce à lui-même, qu\'il se charge de sa croix, et qu\'il me suive.', 'Matthieu 16.24'],
      ['Les bontés de l\'Éternel ne sont pas épuisées, ses compassions ne sont pas à leur terme ; elles se renouvellent chaque matin. Oh ! que ta fidélité est grande !', 'Lamentations 3.22-23']
    ],
    semaine: [
      ['Mais il était blessé pour nos péchés, brisé pour nos iniquités ; le châtiment qui nous donne la paix est tombé sur lui, et c\'est par ses meurtrissures que nous sommes guéris.', 'Ésaïe 53.5'],
      ['Il s\'est humilié lui-même, se rendant obéissant jusqu\'à la mort, même jusqu\'à la mort de la croix.', 'Philippiens 2.8'],
      ['Il n\'y a pas de plus grand amour que de donner sa vie pour ses amis.', 'Jean 15.13'],
      ['Mais Dieu prouve son amour envers nous, en ce que, lorsque nous étions encore des pécheurs, Christ est mort pour nous.', 'Romains 5.8'],
      ['Hosanna au Fils de David ! Béni soit celui qui vient au nom du Seigneur ! Hosanna dans les lieux très hauts !', 'Matthieu 21.9'],
      ['Père, je remets mon esprit entre tes mains.', 'Luc 23.46']
    ],
    paques: [
      ['Il n\'est point ici ; il est ressuscité, comme il l\'avait dit. Venez, voyez le lieu où il était couché.', 'Matthieu 28.6'],
      ['Je suis la résurrection et la vie. Celui qui croit en moi vivra, quand même il serait mort.', 'Jean 11.25'],
      ['Ô mort, où est ta victoire ? Ô mort, où est ton aiguillon ?', '1 Corinthiens 15.55'],
      ['Mais grâces soient rendues à Dieu, qui nous donne la victoire par notre Seigneur Jésus Christ !', '1 Corinthiens 15.57'],
      ['Le Seigneur est réellement ressuscité, et il est apparu à Simon.', 'Luc 24.34'],
      ['Béni soit Dieu, le Père de notre Seigneur Jésus Christ, qui, selon sa grande miséricorde, nous a régénérés, pour une espérance vivante, par la résurrection de Jésus Christ d\'entre les morts.', '1 Pierre 1.3'],
      ['C\'est ici la journée que l\'Éternel a faite : qu\'elle soit pour nous un sujet d\'allégresse et de joie !', 'Psaume 118.24'],
      ['J\'étais mort ; et voici, je suis vivant aux siècles des siècles.', 'Apocalypse 1.18'],
      ['Heureux ceux qui n\'ont pas vu, et qui ont cru !', 'Jean 20.29'],
      ['Et voici, je suis avec vous tous les jours, jusqu\'à la fin du monde.', 'Matthieu 28.20']
    ],
    pentecote: [
      ['Et ils furent tous remplis du Saint Esprit, et se mirent à parler en d\'autres langues, selon que l\'Esprit leur donnait de s\'exprimer.', 'Actes 2.4'],
      ['Mais vous recevrez une puissance, le Saint Esprit survenant sur vous, et vous serez mes témoins.', 'Actes 1.8'],
      ['Après cela, je répandrai mon esprit sur toute chair ; vos fils et vos filles prophétiseront.', 'Joël 2.28'],
      ['Mais le fruit de l\'Esprit, c\'est l\'amour, la joie, la paix, la patience, la bonté, la bénignité, la fidélité, la douceur, la tempérance.', 'Galates 5.22'],
      ['Ce n\'est ni par la puissance ni par la force, mais c\'est par mon esprit, dit l\'Éternel des armées.', 'Zacharie 4.6'],
      ['Or, le Seigneur c\'est l\'Esprit ; et là où est l\'Esprit du Seigneur, là est la liberté.', '2 Corinthiens 3.17'],
      ['Mais le consolateur, l\'Esprit Saint, que le Père enverra en mon nom, vous enseignera toutes choses.', 'Jean 14.26']
    ],
    ordinaire: [
      ['Que tout ce qui respire loue l\'Éternel ! Louez l\'Éternel !', 'Psaume 150.6'],
      ['Servez l\'Éternel avec joie, venez avec allégresse en sa présence !', 'Psaume 100.2'],
      ['Venez, chantons avec allégresse à l\'Éternel ! Poussons des cris de joie vers le rocher de notre salut.', 'Psaume 95.1'],
      ['Chantez à l\'Éternel un cantique nouveau ! Chantez à l\'Éternel, vous tous, habitants de la terre !', 'Psaume 96.1'],
      ['Je bénirai l\'Éternel en tout temps ; sa louange sera toujours dans ma bouche.', 'Psaume 34.2'],
      ['L\'Éternel est mon berger : je ne manquerai de rien.', 'Psaume 23.1'],
      ['Dieu est pour nous un refuge et un appui, un secours qui ne manque jamais dans la détresse.', 'Psaume 46.2'],
      ['Mon âme, bénis l\'Éternel ! Que tout ce qui est en moi bénisse son saint nom !', 'Psaume 103.1'],
      ['Le secours me vient de l\'Éternel, qui a fait les cieux et la terre.', 'Psaume 121.2'],
      ['L\'Éternel est ma lumière et mon salut : de qui aurais-je crainte ?', 'Psaume 27.1'],
      ['Car ta bonté vaut mieux que la vie : mes lèvres célèbrent tes louanges.', 'Psaume 63.4'],
      ['Il a mis dans ma bouche un cantique nouveau, une louange à notre Dieu.', 'Psaume 40.4'],
      ['Louez l\'Éternel, car il est bon, car sa miséricorde dure à toujours !', 'Psaume 118.1'],
      ['Recommande ton sort à l\'Éternel, mets en lui ta confiance, et il agira.', 'Psaume 37.5'],
      ['Ta parole est une lampe à mes pieds, et une lumière sur mon sentier.', 'Psaume 119.105'],
      ['Il y a d\'abondantes joies devant ta face, des délices éternelles à ta droite.', 'Psaume 16.11'],
      ['Mais ceux qui se confient en l\'Éternel renouvellent leur force. Ils prennent le vol comme les aigles.', 'Ésaïe 40.31'],
      ['Ne crains rien, car je suis avec toi ; ne promène pas des regards inquiets, car je suis ton Dieu.', 'Ésaïe 41.10'],
      ['Car je connais les projets que j\'ai formés sur vous, dit l\'Éternel, projets de paix et non de malheur, afin de vous donner un avenir et de l\'espérance.', 'Jérémie 29.11'],
      ['Ne t\'ai-je pas donné cet ordre : Fortifie-toi et prends courage ? Ne t\'effraie point et ne t\'épouvante point, car l\'Éternel, ton Dieu, est avec toi dans tout ce que tu entreprendras.', 'Josué 1.9'],
      ['Confie-toi en l\'Éternel de tout ton cœur, et ne t\'appuie pas sur ta sagesse.', 'Proverbes 3.5'],
      ['Car la joie de l\'Éternel sera votre force.', 'Néhémie 8.10'],
      ['Venez à moi, vous tous qui êtes fatigués et chargés, et je vous donnerai du repos.', 'Matthieu 11.28'],
      ['Cherchez premièrement le royaume et la justice de Dieu ; et toutes ces choses vous seront données par-dessus.', 'Matthieu 6.33'],
      ['Car là où deux ou trois sont assemblés en mon nom, je suis au milieu d\'eux.', 'Matthieu 18.20'],
      ['Dieu est Esprit, et il faut que ceux qui l\'adorent l\'adorent en esprit et en vérité.', 'Jean 4.24'],
      ['Je suis la lumière du monde ; celui qui me suit ne marchera pas dans les ténèbres, mais il aura la lumière de la vie.', 'Jean 8.12'],
      ['Je suis le chemin, la vérité, et la vie. Nul ne vient au Père que par moi.', 'Jean 14.6'],
      ['Je vous laisse la paix, je vous donne ma paix. Que votre cœur ne se trouble point, et ne s\'alarme point.', 'Jean 14.27'],
      ['Nous savons, du reste, que toutes choses concourent au bien de ceux qui aiment Dieu.', 'Romains 8.28'],
      ['Que le Dieu de l\'espérance vous remplisse de toute joie et de toute paix dans la foi.', 'Romains 15.13'],
      ['Maintenant donc ces trois choses demeurent : la foi, l\'espérance, la charité ; mais la plus grande de ces choses, c\'est la charité.', '1 Corinthiens 13.13'],
      ['Ma grâce te suffit, car ma puissance s\'accomplit dans la faiblesse.', '2 Corinthiens 12.9'],
      ['Réjouissez-vous toujours dans le Seigneur ; je le répète, réjouissez-vous.', 'Philippiens 4.4'],
      ['Je puis tout par celui qui me fortifie.', 'Philippiens 4.13'],
      ['Que la parole de Christ habite parmi vous abondamment ; chantant à Dieu dans vos cœurs sous l\'inspiration de la grâce.', 'Colossiens 3.16'],
      ['Tout ce que vous faites, faites-le de bon cœur, comme pour le Seigneur et non pour des hommes.', 'Colossiens 3.23'],
      ['Soyez toujours joyeux. Priez sans cesse. Rendez grâces en toutes choses.', '1 Thessaloniciens 5.16-18'],
      ['Par lui, offrons sans cesse à Dieu un sacrifice de louange, c\'est-à-dire le fruit de lèvres qui confessent son nom.', 'Hébreux 13.15'],
      ['Jésus Christ est le même hier, aujourd\'hui, et éternellement.', 'Hébreux 13.8'],
      ['Déchargez-vous sur lui de tous vos soucis, car lui-même prend soin de vous.', '1 Pierre 5.7'],
      ['Dieu est amour.', '1 Jean 4.8'],
      ['Tu es digne, notre Seigneur et notre Dieu, de recevoir la gloire et l\'honneur et la puissance.', 'Apocalypse 4.11'],
      ['L\'Éternel, ton Dieu, est au milieu de toi, comme un héros qui sauve ; il fera de toi sa plus grande joie.', 'Sophonie 3.17'],
      ['Arrêtez, et sachez que je suis Dieu.', 'Psaume 46.11'],
      ['Ce que l\'Éternel demande de toi, c\'est que tu pratiques la justice, que tu aimes la miséricorde, et que tu marches humblement avec ton Dieu.', 'Michée 6.8']
    ]
  };
  // Verset du jour : change chaque jour, choisi dans le temps de l'année en cours
  function verseOf(date, season) {
    const list = V[season] || V.ordinaire, start = new Date(date.getFullYear(), 0, 0);
    const n = Math.floor((new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12) - start) / DAY) + date.getFullYear() * 7;
    return list[n % list.length];
  }
  root.SEASONS = { seasonOf, verseOf, easter, NAMES, KEYS: Object.keys(NAMES) };
  if (typeof module !== 'undefined') module.exports = root.SEASONS;
})(typeof window !== 'undefined' ? window : globalThis);
