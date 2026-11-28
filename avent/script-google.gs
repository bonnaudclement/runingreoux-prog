/**
 * Calendrier de l'Avent du Coureur — "serveur" gratuit sur Google Sheets
 * --------------------------------------------------------------------
 * - inscription : enregistre prénom + mail, crée un CODE UNIQUE et l'envoie par mail
 * - verifier    : vérifie un code saisi dans l'appli
 * - progres     : enregistre jours faits / km de chaque participant
 * - rappelQuotidien : mail "Ta montagne du jour t'attend" chaque matin (1er au 24 déc.)
 *
 * Installation : voir avent/LISEZMOI.md
 */

const CONFIG = {
  URL_APPLI: 'https://bonnaudclement.github.io/runingreoux-prog/avent/', // à adapter si besoin
  NOM_EXPEDITEUR: 'Clément Bonnaud Coaching',
  FEUILLE: 'Participants'
};

const COLS = ['Inscription', 'Prénom', 'Email', 'Code', 'Rappel mail', 'Infos coaching', 'Jours faits', 'Km', 'Dernière activité'];

function feuille_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(CONFIG.FEUILLE);
  if (!sh) {
    sh = ss.insertSheet(CONFIG.FEUILLE);
    sh.appendRow(COLS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, COLS.length).setFontWeight('bold');
  }
  return sh;
}

function reponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return reponse_({ ok: true, info: 'API Calendrier de l\'Avent du Coureur' });
}

function doPost(e) {
  let r;
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.action === 'inscription') r = inscrire_(d);
    else if (d.action === 'verifier') r = verifier_(d.code);
    else if (d.action === 'progres') r = progres_(d);
    else r = { ok: false, erreur: 'Action inconnue' };
  } catch (err) {
    r = { ok: false, erreur: 'Erreur serveur' };
    console.error(err);
  }
  return reponse_(r);
}

function lignes_() {
  const sh = feuille_();
  const n = sh.getLastRow();
  return n < 2 ? [] : sh.getRange(2, 1, n - 1, COLS.length).getValues();
}

function nouveauCode_(existants) {
  const mots = ['NEIGE', 'SOMMET', 'SAPIN', 'TRAIL', 'ETOILE', 'CIME', 'FLOCON', 'LUTIN', 'GIVRE', 'RENNE'];
  for (let i = 0; i < 200; i++) {
    const c = mots[Math.floor(Math.random() * mots.length)] + '-' + (1000 + Math.floor(Math.random() * 9000));
    if (!existants.has(c)) return c;
  }
  throw new Error('Impossible de générer un code');
}

function inscrire_(d) {
  const prenom = String(d.prenom || '').trim().slice(0, 40);
  const email = String(d.email || '').trim().toLowerCase().slice(0, 120);
  if (!prenom) return { ok: false, erreur: 'Indique ton prénom' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, erreur: 'Adresse mail invalide' };

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const rows = lignes_();
    const deja = rows.find(r => String(r[2]).toLowerCase() === email);
    let code;
    if (deja) {
      code = deja[3]; // même mail = même code (renvoi)
    } else {
      code = nouveauCode_(new Set(rows.map(r => r[3])));
      feuille_().appendRow([new Date(), prenom, email, code, d.rappel ? 'oui' : 'non', d.infos ? 'oui' : 'non', 0, 0, '']);
    }
    envoyerCode_(prenom, email, code);
    return { ok: true, renvoi: !!deja };
  } finally {
    lock.releaseLock();
  }
}

function envoyerCode_(prenom, email, code) {
  const html =
    '<div style="font-family:Arial,sans-serif;max-width:480px">' +
    '<h2 style="color:#0f2a44">🏔️ Bienvenue ' + echap_(prenom) + ' !</h2>' +
    '<p>Voici ton code personnel pour le <b>Calendrier de l\'Avent du Coureur</b> :</p>' +
    '<p style="font-size:28px;font-weight:bold;letter-spacing:2px;background:#fff3d6;padding:12px;text-align:center;border-radius:10px">' + code + '</p>' +
    '<p>Ouvre l\'appli, tape ton code, et chaque matin du 1er au 24 décembre une montagne s\'ouvre avec ta distance du jour.</p>' +
    '<p><a href="' + CONFIG.URL_APPLI + '" style="background:#2f7d5b;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none;display:inline-block">Ouvrir le calendrier</a></p>' +
    '<p style="color:#667;font-size:13px">Clément Bonnaud — Coach sportif, Gréoux-les-Bains</p></div>';
  MailApp.sendEmail({ to: email, subject: '🏔️ Ton code : ' + code + ' — Calendrier de l\'Avent du Coureur', htmlBody: html, name: CONFIG.NOM_EXPEDITEUR });
}

function verifier_(code) {
  const c = String(code || '').trim().toUpperCase();
  const r = lignes_().find(x => String(x[3]).toUpperCase() === c);
  return r ? { ok: true, prenom: r[1] } : { ok: false, erreur: 'Code inconnu' };
}

function progres_(d) {
  const c = String(d.code || '').trim().toUpperCase();
  const rows = lignes_();
  const i = rows.findIndex(x => String(x[3]).toUpperCase() === c);
  if (i < 0) return { ok: false };
  feuille_().getRange(i + 2, 7, 1, 3).setValues([[Number(d.faits) || 0, Number(d.km) || 0, new Date()]]);
  return { ok: true };
}

function echap_(s) {
  return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

/** Mail du matin — lancé chaque jour par le déclencheur installé avec installerRappel() */
function rappelQuotidien() {
  const now = new Date();
  const jour = Number(Utilities.formatDate(now, 'Europe/Paris', 'd'));
  const mois = Number(Utilities.formatDate(now, 'Europe/Paris', 'M'));
  if (mois !== 12 || jour > 24) return;
  const rows = lignes_().filter(r => r[4] === 'oui');
  rows.forEach(r => {
    if (MailApp.getRemainingDailyQuota() < 1) return;
    MailApp.sendEmail({
      to: r[2],
      subject: '🏔️ Jour ' + jour + ' : ta montagne t\'attend !',
      name: CONFIG.NOM_EXPEDITEUR,
      htmlBody: '<div style="font-family:Arial,sans-serif">Bonjour ' + echap_(r[1]) + ',<br><br>La case du <b>' + jour +
        ' décembre</b> est prête. Découvre ta distance du jour 👉 <a href="' + CONFIG.URL_APPLI + '">ouvrir le calendrier</a><br><br>' +
        'Bonne sortie !<br>Clément</div>'
    });
  });
}

/** À lancer UNE fois à la main pour programmer le mail de 7h */
function installerRappel() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'rappelQuotidien').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('rappelQuotidien').timeBased().atHour(7).everyDays(1).inTimezone('Europe/Paris').create();
}
