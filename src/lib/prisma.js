import { PrismaClient } from '@prisma/client';

const globalForPrisma = global;

function getFallbackValue(modelProp, args) {
  if (modelProp === 'findMany') return [];
  if (modelProp === 'findUnique' || modelProp === 'findFirst') return null;
  if (modelProp === 'count') return 0;
  if (modelProp === 'create') return args?.[0]?.data ?? {};
  if (modelProp === 'update') return args?.[0]?.data ?? {};
  if (modelProp === 'upsert') return args?.[0]?.create ?? args?.[0]?.update ?? {};
  return {};
}

const noOp = {
  findMany: async () => [],
  findFirst: async () => null,
  findUnique: async () => null,
  create: async (d) => d?.data ?? {},
  update: async (d) => d?.data ?? {},
  upsert: async (d) => d?.create ?? d?.update ?? {},
  delete: async () => ({}),
  count: async () => 0,
};

function createMockPrisma() {
  return new Proxy(
    {},
    {
      get: (_, prop) => {
        if (prop === '$connect' || prop === '$disconnect') return async () => {};
        return noOp;
      },
    }
  );
}

function isConnectionError(err) {
  const msg = String(err?.message || err || '');
  const code = String(err?.code || '');
  return (
    code === 'P1000' ||
    code === 'P1001' ||
    code === 'P1002' ||
    code === 'P1003' ||
    /ENOTFOUND|ECONNREFUSED|ETIMEDOUT|tenant\/user|Can't reach database server|Authentication failed|Environment variable not found/i.test(
      msg
    )
  );
}

const hasDatabaseUrl = Boolean(process.env.DATABASE_URL?.trim());

let basePrisma;
if (!hasDatabaseUrl || globalForPrisma.__dbUnavailable) {
  basePrisma = createMockPrisma();
} else {
  try {
    basePrisma =
      globalForPrisma.prisma ||
      new PrismaClient({
        log: [],
      });
  } catch {
    globalForPrisma.__dbUnavailable = true;
    basePrisma = createMockPrisma();
  }
}

// Wrap in proxy to gracefully fall back to demo/mock data when the database is offline or unavailable
export const prisma = new Proxy(basePrisma, {
  get(target, prop, receiver) {
    if (prop === '$connect' || prop === '$disconnect') {
      return async () => {};
    }

    if (globalForPrisma.__dbUnavailable || !hasDatabaseUrl) {
      return noOp;
    }

    const orig = Reflect.get(target, prop, receiver);
    if (!orig || typeof orig !== 'object') {
      return orig ?? noOp;
    }

    return new Proxy(orig, {
      get(modelTarget, modelProp) {
        const method = modelTarget[modelProp];
        if (typeof method === 'function') {
          return async (...args) => {
            if (globalForPrisma.__dbUnavailable) {
              return getFallbackValue(modelProp, args);
            }
            try {
              return await method.apply(modelTarget, args);
            } catch (err) {
              if (isConnectionError(err)) {
                globalForPrisma.__dbUnavailable = true;
                if (!globalForPrisma.__dbOfflineLogged) {
                  globalForPrisma.__dbOfflineLogged = true;
                  console.info(
                    'Database unreachable; serving fallback demo data until a valid DATABASE_URL is configured.'
                  );
                }
              }
              return getFallbackValue(modelProp, args);
            }
          };
        }
        return noOp[modelProp] ?? method;
      },
    });
  },
});

if (process.env.NODE_ENV !== 'production' && hasDatabaseUrl && !globalForPrisma.__dbUnavailable) {
  globalForPrisma.prisma = basePrisma;
}

export default prisma;
