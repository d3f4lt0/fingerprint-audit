import { auditEnvironment } from './modules/environment.js';
import { auditGraphics }    from './modules/graphics.js';
import { auditBehavioral }  from './modules/behavioral.js';

export async function runAudit() {
  const [env, graphics, behavioral] = await Promise.all([
    auditEnvironment(),
    Promise.resolve(auditGraphics()),
    Promise.resolve(auditBehavioral())
  ]);

  return { environment: env, graphics, behavioral };
}
