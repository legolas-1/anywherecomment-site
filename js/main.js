import { startConsent } from './consent.js?v=4c490b52';
import { startDemo } from './demo.js?v=4c490b52';
import { startView } from './view.js?v=4c490b52';
import { startWaitlist } from './waitlist.js?v=4c490b52';

startView(document);
document.querySelectorAll('[data-demo]').forEach(startDemo);
document.querySelectorAll('[data-waitlist]').forEach((form) => startWaitlist(form));
startConsent(document);
