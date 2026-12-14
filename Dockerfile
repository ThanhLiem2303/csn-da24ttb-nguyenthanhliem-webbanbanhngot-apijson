FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY server.js database.js notifications.js customRequestWorkflow.js db.json prod-ca-2021.crt ./
COPY src/shopOffers.js src/orderFlow.js src/reviewData.js src/inventory.js src/retiredCakes.js src/notificationCampaign.js src/customRequestFlow.js ./src/

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

USER node

CMD ["node", "server.js"]
