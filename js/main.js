import { startConsent } from './consent.js?v=72738c19';
import { startCopy } from './copy.js?v=72738c19';
import { startTry } from './try.js?v=72738c19';
import { startView } from './view.js?v=72738c19';
import { startWaitlist } from './waitlist.js?v=72738c19';

startView(document);
document.querySelectorAll('[data-try]').forEach((overlay) => startTry(overlay));
document.querySelectorAll('[data-waitlist]').forEach((form) => startWaitlist(form));
document.querySelectorAll('[data-copy]').forEach((box) => startCopy(box));
startConsent(document);
