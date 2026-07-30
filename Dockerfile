# CoWeb — minimal static image for the single-file app.
# The app is a static site; this image just serves it with the
# cross-origin isolation headers WebContainers needs.
FROM node:22-alpine

WORKDIR /app
COPY server.mjs ./
COPY index.html ./

ENV PORT=4321
ENV NO_OPEN=1
EXPOSE 4321

CMD ["node", "server.mjs"]
