FROM node:22-alpine
WORKDIR /app
COPY server.mjs ./
ENV PORT=4400
ENV DATA_DIR=/data
VOLUME ["/data"]
EXPOSE 4400
CMD ["node", "server.mjs"]
