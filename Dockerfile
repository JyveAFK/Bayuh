FROM node:22-slim
WORKDIR /app
COPY server/package.json server/package-lock.json server/
RUN cd server && npm ci --omit=dev
COPY server/src server/src
COPY server/seed server/seed
COPY web web
RUN mkdir /data && chown node /data
ENV HOST=0.0.0.0 PORT=8080 TAPESTRY_DATA=/data NODE_ENV=production
USER node
VOLUME /data
CMD ["node", "server/src/main.mjs"]
