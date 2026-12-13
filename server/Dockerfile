FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY prisma ./prisma
RUN npx prisma generate
RUN npx prisma db push
RUN node prisma/seed.js

COPY . .

EXPOSE 5000

CMD ["npm", "start"]
