import { startConsent } from './consent.js?v=f779a03c';
import { startCopy } from './copy.js?v=f779a03c';
import { startTry } from './try.js?v=f779a03c';
import { startView } from './view.js?v=f779a03c';
import { startWaitlist } from './waitlist.js?v=f779a03c';

startView(document);
document.querySelectorAll('[data-try]').forEach((overlay) => startTry(overlay));
document.querySelectorAll('[data-waitlist]').forEach((form) => startWaitlist(form));
document.querySelectorAll('[data-copy]').forEach((box) => startCopy(box));
startConsent(document);
