import { startConsent } from './consent.js?v=069105e8';
import { startDemo } from './demo.js?v=069105e8';
import { startWaitlist } from './waitlist.js?v=069105e8';

document.querySelectorAll('[data-demo]').forEach(startDemo);
document.querySelectorAll('[data-waitlist]').forEach((form) => startWaitlist(form));
startConsent(document);
