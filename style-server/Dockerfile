FROM node:22-alpine

WORKDIR /app
COPY --chown=node:node server.mjs ./
RUN mkdir -p /data && chown node:node /data

ENV PORT=4400
ENV HOST=0.0.0.0
ENV DATA_DIR=/data

USER node
VOLUME ["/data"]
EXPOSE 4400

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:4400/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"

CMD ["node", "server.mjs"]
