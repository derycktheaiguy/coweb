# Optional container image for the CoWeb control plane and browser UI.
#
# Project Docker runtimes are intentionally unavailable in this mode because this
# image does not receive the host Docker socket. Mounting that socket would grant
# effectively root-equivalent host control. Run `npm start` on the host for the
# full static, PHP, and Node runtime experience.
FROM node:22-alpine

WORKDIR /app

COPY package.json server.mjs index.html app.js mcp.js skills.js style.js runtime-bridge.js ./
COPY src ./src
COPY docs ./docs

RUN mkdir -p /data/projects && chown -R node:node /app /data

ENV PORT=4321
ENV HOST=0.0.0.0
ENV NO_OPEN=1
ENV COWEB_PROJECTS_DIR=/data/projects

USER node
EXPOSE 4321

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:4321/api/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"

CMD ["node", "server.mjs"]
