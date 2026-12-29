import { startConsent } from './consent.js?v=dca8c9e2';
import { startCopy } from './copy.js?v=dca8c9e2';
import { startDemo } from './demo.js?v=dca8c9e2';
import { startView } from './view.js?v=dca8c9e2';
import { startWaitlist } from './waitlist.js?v=dca8c9e2';

startView(document);
document.querySelectorAll('[data-demo]').forEach(startDemo);
document.querySelectorAll('[data-waitlist]').forEach((form) => startWaitlist(form));
document.querySelectorAll('[data-copy]').forEach((box) => startCopy(box));
startConsent(document);
