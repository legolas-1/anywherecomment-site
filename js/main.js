import { startConsent } from './consent.js?v=bf009a4b';
import { startDemo } from './demo.js?v=bf009a4b';
import { startView } from './view.js?v=bf009a4b';
import { startWaitlist } from './waitlist.js?v=bf009a4b';

startView(document);
document.querySelectorAll('[data-demo]').forEach(startDemo);
document.querySelectorAll('[data-waitlist]').forEach((form) => startWaitlist(form));
startConsent(document);
