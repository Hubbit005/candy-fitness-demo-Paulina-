import { initNav, initReveal, initJoin } from './ui';
import { initSchedule } from './schedule';
import { initPayment } from './payment';
import { initPersonal } from './personal';

const safe = (name: string, fn: () => void) => {
  try { fn(); } catch (err) { console.error(`[candy] ${name}`, err); }
};

safe('nav', initNav);
safe('schedule', initSchedule);
safe('payment', initPayment);
safe('personal', initPersonal);
safe('join', initJoin);
safe('reveal', initReveal);
