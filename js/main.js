import { startConsent } from './consent.js?v=ec989196';
import { startDemo } from './demo.js?v=ec989196';
import { startWaitlist } from './waitlist.js?v=ec989196';

document.querySelectorAll('[data-demo]').forEach(startDemo);
document.querySelectorAll('[data-waitlist]').forEach((form) => startWaitlist(form));
startConsent(document);
