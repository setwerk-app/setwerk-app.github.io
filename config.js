// Setwerk – optionale Dienste. Solange hier null steht, sendet Setwerk keinerlei Daten.
//
// Anonyme Nutzungsstatistik (cookie-frei), z. B. GoatCounter:
//   window.SETWERK_ANALYTICS = { goatcounter: 'https://DEINNAME.goatcounter.com/count', dashboard: 'https://DEINNAME.goatcounter.com' };
window.SETWERK_ANALYTICS = null;

// Newsletter-Anmeldung über Brevo (Double-Opt-in ist im Brevo-Formular eingestellt):
//   window.SETWERK_NEWSLETTER = { action: 'https://XXXX.sibforms.com/serve/XXXX', field: 'EMAIL', extra: { email_address_check: '', locale: 'de' } };
window.SETWERK_NEWSLETTER = { action: 'https://b0e368df.sibforms.com/serve/MUIFABO_9a5I5FMsvcI90fH4MM6FQqkH9m40WmetY7H_O7SPWa_WoSBait_AuSm4zPMr2GGYTdaawnq_z6ITfl6cOfB1pSg2sZ3McM_OT4PVTPlDtk_Z-EZDLWJ8qRyulofqRxbLzI4MtulS-39rwHJ4lCWdb-7G5FwLFI04_wD7nhUw5gXXMjUgdAiDYySZE4PKGOVJSSb1Qy5SzA==', field: 'EMAIL', extra: { email_address_check: '', locale: 'de' } };

// Optionales Konto (Login per E-Mail-Code) über Supabase – nur Fortschritt & Einstellungen, nie Dateien:
//   window.SETWERK_SUPABASE = { url: 'https://XXXX.supabase.co', anonKey: 'eyJ…' };
window.SETWERK_SUPABASE = { url: 'https://hyxwzicmvqbxhokkbkbm.supabase.co', anonKey: 'sb_publishable_bfSfRCao50Zq_FlHi9TIig_l09DXPi4', codeInEmail: true }; // öffentlicher Schlüssel, Zugriff ist per Row Level Security geschützt
