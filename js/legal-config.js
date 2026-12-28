// Wer hinter der Seite steht: für Impressum und Datenschutzerklärung. BITTE AUSFÜLLEN.
// Ein Impressum nach § 5 DDG braucht den vollständigen Namen, eine ladungsfähige Anschrift (kein Postfach)
// und eine E-Mail-Adresse. Achtung: Alles hier steht danach öffentlich im Netz.
export const LEGAL = {
  name: '',
  street: '',
  city: '',
  country: 'Deutschland',
  email: 'info@cantoro.de',
  phone: '',      // freiwillig
  authority: '',  // Datenschutz-Aufsichtsbehörde des Bundeslandes, freiwillig
  updated: '28.12.2026',
};
export const legalReady = () => !!(LEGAL.name && LEGAL.street && LEGAL.city && LEGAL.email);
