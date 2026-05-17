// Minimal structured logger — no extra deps
const ts = () => new Date().toISOString()

const logger = {
  info:  (msg, ...a) => console.log( `\x1b[36m[${ts()}] INFO\x1b[0m  ${msg}`, ...a),
  error: (msg, ...a) => console.error(`\x1b[31m[${ts()}] ERROR\x1b[0m ${msg}`, ...a),
  warn:  (msg, ...a) => console.warn( `\x1b[33m[${ts()}] WARN\x1b[0m  ${msg}`, ...a),
  debug: (msg, ...a) => {
    if (process.env.NODE_ENV === 'development')
      console.debug(`\x1b[35m[${ts()}] DEBUG\x1b[0m ${msg}`, ...a)
  },
}

export default logger
