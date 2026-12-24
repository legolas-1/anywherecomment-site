import { startConsent } from './consent.js?v=ab059bf3';
import { startDemo } from './demo.js?v=ab059bf3';
import { startWaitlist } from './waitlist.js?v=ab059bf3';

document.querySelectorAll('[data-demo]').forEach(startDemo);
document.querySelectorAll('[data-waitlist]').forEach((form) => startWaitlist(form));
startConsent(document);
