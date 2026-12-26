import { startConsent } from './consent.js?v=0ecb71f6';
import { startDemo } from './demo.js?v=0ecb71f6';
import { startView } from './view.js?v=0ecb71f6';
import { startWaitlist } from './waitlist.js?v=0ecb71f6';

startView(document);
document.querySelectorAll('[data-demo]').forEach(startDemo);
document.querySelectorAll('[data-waitlist]').forEach((form) => startWaitlist(form));
startConsent(document);
