import { startConsent } from './consent.js?v=12f4d7f7';
import { startDemo } from './demo.js?v=12f4d7f7';
import { startView } from './view.js?v=12f4d7f7';
import { startWaitlist } from './waitlist.js?v=12f4d7f7';

startView(document);
document.querySelectorAll('[data-demo]').forEach(startDemo);
document.querySelectorAll('[data-waitlist]').forEach((form) => startWaitlist(form));
startConsent(document);
