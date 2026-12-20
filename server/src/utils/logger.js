const formatMeta = (meta) => {
  if (!meta || Object.keys(meta).length === 0) return '';
  try {
    return ` ${JSON.stringify(meta)}`;
  } catch {
    return '';
  }
};

export const logger = {
  info(msg, meta) {
    console.log(`[${new Date().toISOString()}] [INFO] ${msg}${formatMeta(meta)}`);
  },
  warn(msg, meta) {
    console.warn(`[${new Date().toISOString()}] [WARN] ${msg}${formatMeta(meta)}`);
  },
  error(msg, meta) {
    console.error(`[${new Date().toISOString()}] [ERROR] ${msg}${formatMeta(meta)}`);
  },
};
